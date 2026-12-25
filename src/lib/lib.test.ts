import { describe, expect, it, vi, afterEach } from 'vitest';
import { readmeBlurb, bestDescription } from './readme';
import { normalizeUsername, safeImg, safeUrl } from './urls';
import { buildGithub, enrichReadmes, fetchGithub } from './github';
import { buildResumeHTML } from './resume';
import { buildPortfolioHTML } from './portfolio';
import { runChecks, sectionSummaries } from './checks';
import { applyTailor, planTailor, reorderProjects, reorderStrings, buildTailorPrompt } from './tailor';
import { buildDraftPrompt, fallbackDraft } from './draft';
import { initialState, loadSaved, mergeSnapshot, saveSaved } from './storage';
import { extractJson } from './ai';
import { githubFetch, octoRepos, octoUser, README1, sampleState } from '../test/fixtures';

afterEach(() => vi.unstubAllGlobals());

describe('readme', () => {
  it('skips badges, headings, tables and setext titles', () => {
    expect(readmeBlurb(README1)).toBe('Repo1 is a command line tool that syncs your dotfiles across machines. It supports Git.');
    expect(readmeBlurb('Beta\n====\n\nBeta converts CSV files into tidy JSON documents quickly, with streaming support.\n'))
      .toBe('Beta converts CSV files into tidy JSON documents quickly, with streaming support.');
    expect(readmeBlurb('# T\n\n| a | b |\n|---|---|\n\n<p align="center"><img src="x.png"></p>\n')).toBe('');
    expect(readmeBlurb('')).toBe('');
  });
  it('prefers a substantial repo description, otherwise the README intro', () => {
    expect(bestDescription({ description: 'A well described project that does things', blurb: 'x', language: 'Go' })).toMatch(/well described/);
    expect(bestDescription({ description: 'Short', blurb: 'Readme intro text', language: 'Go' })).toBe('Readme intro text');
    expect(bestDescription({ description: '', language: 'Go' })).toBe('Go project.');
  });
});

describe('urls', () => {
  it('safeUrl allows only http, https, mailto and plain domains', () => {
    expect(safeUrl('https://a.b')).toBe('https://a.b');
    expect(safeUrl('mailto:a@b.c')).toBe('mailto:a@b.c');
    expect(safeUrl('example.com/x')).toBe('https://example.com/x');
    for (const bad of ['javascript:alert(1)', 'JAVASCRIPT:x', 'data:text/html,x', 'foo', '']) expect(safeUrl(bad)).toBe('');
  });
  it('safeImg allows image data URLs and https only', () => {
    expect(safeImg('data:image/jpeg;base64,AAAA')).toBeTruthy();
    expect(safeImg('https://x/y.png')).toBeTruthy();
    expect(safeImg('javascript:alert(1)')).toBe('');
    expect(safeImg('http://insecure/x.png')).toBe('');
  });
  it('normalizeUsername accepts @names and profile URLs', () => {
    for (const raw of ['octo', '@octo', 'https://github.com/octo', 'https://github.com/octo/', 'github.com/octo?tab=repos'])
      expect(normalizeUsername(raw)).toBe('octo');
  });
});

describe('github', () => {
  it('builds language stats and ranks repos by stars', () => {
    const gh = buildGithub(octoUser, octoRepos);
    expect(gh.topRepos[0].name).toBe('repo1');
    expect(gh.languageStats).toEqual([{ name: 'Go', pct: 50 }, { name: 'Python', pct: 50 }]);
    expect(gh.totalRepos).toBe(6);
  });
  it('fetches, then reuses the cache for a second lookup', async () => {
    const f = vi.fn(githubFetch());
    vi.stubGlobal('fetch', f);
    await fetchGithub('octo');
    const first = f.mock.calls.length;
    await fetchGithub('octo');
    expect(f.mock.calls.length).toBe(first);
  });
  it('explains the rate limit with a reset time', async () => {
    vi.stubGlobal('fetch', githubFetch('limit'));
    await expect(fetchGithub('octo')).rejects.toThrow(/resets around/);
  });
  it('falls back to GitHub directly when the proxy is rate limited', async () => {
    const f = vi.fn(githubFetch('proxy403'));
    vi.stubGlobal('fetch', f);
    const gh = await fetchGithub('octo', { proxy: 'https://proxy.test' });
    expect(gh.profile.login).toBe('octo');
    const urls = f.mock.calls.map(c => String(c[0]));
    expect(urls.some(u => u.startsWith('https://proxy.test'))).toBe(true);
    expect(urls.some(u => u.startsWith('https://api.github.com/users/octo'))).toBe(true);
  });
  it('sends the token only to GitHub', async () => {
    const f = vi.fn(githubFetch());
    vi.stubGlobal('fetch', f);
    await fetchGithub('octo', { token: 'tok' });
    const init = f.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });
  it('rejects invalid usernames without any request', async () => {
    const f = vi.fn(githubFetch());
    vi.stubGlobal('fetch', f);
    await expect(fetchGithub('bad name!')).rejects.toThrow(/valid GitHub username/);
    expect(f).not.toHaveBeenCalled();
  });
  it('adds README excerpts to the top repos', async () => {
    vi.stubGlobal('fetch', githubFetch());
    const gh = buildGithub(octoUser, octoRepos);
    await enrichReadmes(gh, 'octo');
    expect(gh.topRepos.find(r => r.name === 'repo1')!.blurb).toMatch(/command line tool/);
  });
});

describe('drafts', () => {
  it('falls back to a plain draft from GitHub data', () => {
    const gh = buildGithub(octoUser, octoRepos);
    const d = fallbackDraft(gh);
    expect(d.title).toBe('Go Developer');
    expect(d.summary).toMatch(/I build things/);
    expect(d.projects).toHaveLength(6);
  });
  it('puts README excerpts into the AI prompt', async () => {
    vi.stubGlobal('fetch', githubFetch());
    const gh = buildGithub(octoUser, octoRepos);
    await enrichReadmes(gh, 'octo');
    expect(buildDraftPrompt(gh)).toMatch(/readme excerpt: Repo1 is a command line tool/);
  });
  it('extracts JSON even when wrapped in text or fences', () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Sure! {"a":2} hope that helps')).toEqual({ a: 2 });
    expect(() => extractJson('nope')).toThrow(/not valid JSON/);
  });
});

describe('resume output', () => {
  it('escapes untrusted text and drops unsafe links', () => {
    const out = buildResumeHTML(sampleState({ name: 'X <img src=x onerror=alert(1)>', links: [{ label: 'bad', url: 'javascript:alert(2)' }, { label: 'ok', url: 'github.com/p' }] }));
    expect(out).not.toContain('javascript:');
    expect(out).not.toContain('<img src=x');
    expect(out).toContain('&lt;img');
    expect(out).toContain('https://github.com/p');
  });
  it('applies paper size, accent and theme', () => {
    expect(buildResumeHTML(sampleState())).toMatch(/size:Letter/);
    const a4 = buildResumeHTML(sampleState({ paper: 'a4', accent: '#1f3a5f' }));
    expect(a4).toMatch(/size:A4/);
    expect(a4).toMatch(/--accent:\s*#1f3a5f/);
    const classic = buildResumeHTML(sampleState({ theme: 'classic' }));
    expect(classic).toMatch(/Georgia/);
    expect(classic).toMatch(/--accent:\s*#111111/);
  });
  it('banner has a filled band, or an ink-saving outline version', () => {
    const filled = buildResumeHTML(sampleState({ theme: 'banner' }));
    expect(filled).toContain('.head{background:var(--accent)');
    expect(filled).toContain('print-color-adjust:exact');
    const outline = buildResumeHTML(sampleState({ theme: 'banner', bannerFill: false }));
    expect(outline).not.toContain('.head{background:var(--accent)');
    expect(outline).toContain('border-bottom:3px solid var(--accent)');
  });
  it('respects hidden projects and the photo setting', () => {
    const base = sampleState({ photo: 'data:image/jpeg;base64,AAAA', photoOn: false, projects: [{ title: 'secret', description: 'x', tech: '', link: '', show: false }] });
    expect(buildResumeHTML(base)).not.toContain('secret');
    expect(buildResumeHTML(base)).not.toContain('class="photo"');
    expect(buildResumeHTML({ ...base, photoOn: true })).toContain('class="photo"');
    expect(buildResumeHTML({ ...base, photoOn: true, photo: 'javascript:alert(1)' })).not.toContain('class="photo"');
  });
  it('portfolio page escapes text, drops bad links, hides hidden projects, supports dark mode', () => {
    const out = buildPortfolioHTML(sampleState({
      name: 'P <b>x</b>', links: [{ label: 'bad', url: 'javascript:alert(1)' }],
      projects: [{ title: 'secret', description: 'x', tech: '', link: '', show: false }],
      githubData: { profile: { login: 'p', followers: 9 }, totalRepos: 12, topLanguages: [], topRepos: [], languageStats: [{ name: 'Go', pct: 60 }, { name: 'Python', pct: 40 }] },
    }));
    expect(out).not.toContain('<b>x</b>');
    expect(out).toContain('&lt;b&gt;');
    expect(out).not.toContain('javascript:');
    expect(out).not.toContain('secret');
    expect(out).toContain('Go 60%');
    expect(out).toContain('12 public repositories · 9 followers');
    expect(out).toContain('prefers-color-scheme: dark');
  });
});

describe('checks and summaries', () => {
  it('flags missing details, bad links and too many projects', () => {
    expect(runChecks(initialState())).toContain('Add your name.');
    const issues = runChecks(sampleState({
      links: [{ label: 'x', url: 'javascript:alert(1)' }],
      projects: [1, 2, 3, 4, 5, 6].map(i => ({ title: 'p' + i, description: '', tech: '', link: '', show: true })),
    })).join(' | ');
    expect(issues).toMatch(/not a valid web address/);
    expect(issues).toMatch(/showing 6 projects/);
    expect(issues).toMatch(/Project "p1" has no description/);
  });
  it('describes each section in one line', () => {
    const s = sectionSummaries(sampleState({ theme: 'banner' }));
    expect(s.design).toBe('Banner · Letter');
    expect(s.projects).toBe('1 of 1 shown');
    expect(s.skills).toBe('2 skills');
    expect(sectionSummaries(initialState()).basics).toBe('Not filled in');
  });
});

describe('tailor', () => {
  const state = sampleState({
    skills: 'Go, Python, React, SQL',
    projects: [
      { title: 'alpha', description: 'Go CLI', tech: 'Go', link: '', show: true },
      { title: 'beta', description: 'React app', tech: 'React', link: '', show: true },
      { title: 'gamma', description: 'old', tech: '', link: '', show: false },
    ],
  });
  it('reorders without adding anything new', () => {
    expect(reorderStrings(['Go', 'SQL', 'Python'], ['python', 'Kubernetes', 'go'])).toEqual(['Python', 'Go', 'SQL']);
    expect(reorderProjects(state.projects, ['gamma', 'nope']).map(p => p.title)).toEqual(['gamma', 'alpha', 'beta']);
  });
  it('ignores invented skills and projects, applies, and keeps the original untouched', () => {
    const plan = planTailor(state, {
      summary: 'Backend developer focused on Go services.', skills: ['go', 'SQL', 'Kubernetes', 'Python'],
      projects: ['beta', 'alpha', 'nonexistent'], showProjects: ['beta', 'alpha', 'ghost'], gaps: ['Kubernetes'], notes: 'Moved Go first.',
    });
    const next = applyTailor(state, plan);
    expect(next.skills).toBe('Go, SQL, Python, React');
    expect(next.projects.map(p => p.title + ':' + p.show)).toEqual(['beta:true', 'alpha:true', 'gamma:false']);
    expect(next.summary).toBe('Backend developer focused on Go services.');
    expect(state.skills).toBe('Go, Python, React, SQL');
    expect(state.projects.map(p => p.title)).toEqual(['alpha', 'beta', 'gamma']);
  });
  it('does not invent a summary when there was none, and marks the job post as untrusted', () => {
    expect(planTailor({ ...state, summary: '' }, { summary: 'made up' }).summary).toBe('');
    expect(buildTailorPrompt(state, ['Go'], state.projects, 'We need Go.')).toMatch(/untrusted/);
  });
});

describe('storage', () => {
  it('round-trips a saved resume and reports whether there is data', () => {
    expect(loadSaved().hasData).toBe(false);
    saveSaved(sampleState({ theme: 'classic' }), 'octo');
    const loaded = loadSaved();
    expect(loaded.hasData).toBe(true);
    expect(loaded.state.theme).toBe('classic');
    expect(loaded.ghUser).toBe('octo');
  });
  it('repairs invalid saved data', () => {
    const s = mergeSnapshot({ theme: 'nope', paper: 'huge', projects: 'x' });
    expect(s.theme).toBe('modern');
    expect(s.paper).toBe('letter');
    expect(s.projects).toEqual([]);
    expect(mergeSnapshot(null)).toEqual(initialState());
  });
});
