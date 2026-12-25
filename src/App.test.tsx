import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { saveSaved } from './lib/storage';
import { githubFetch, mockResponse, sampleState } from './test/fixtures';
import type { ResumeState } from './types';
import * as files from './lib/files';

vi.mock('./lib/files', async importOriginal => ({ ...(await importOriginal<typeof files>()), downloadFile: vi.fn() }));

beforeEach(() => { vi.stubGlobal('fetch', vi.fn(githubFetch())); });
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

const previewHtml = () => document.querySelector('iframe')!.getAttribute('srcdoc') ?? '';
const cleanupAndUnmount = () => cleanup();
const titles = () => screen.queryAllByLabelText('Title').map(e => (e as HTMLInputElement).value);

async function buildFromGithub(user = 'octo') {
  const u = userEvent.setup();
  render(<App />);
  await u.type(screen.getByLabelText('GitHub username'), user);
  await u.click(screen.getByRole('button', { name: 'Build my resume' }));
  await screen.findByText(/Imported from GitHub/);
  return u;
}

function renderSaved(extra: Partial<ResumeState>) {
  saveSaved(sampleState(extra), '');
  const u = userEvent.setup();
  render(<App />);
  return u;
}

describe('landing', () => {
  it('shows the landing screen first, and start from scratch opens the editor', async () => {
    const u = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /Your GitHub, as a resume/ })).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'start from scratch' }));
    expect(screen.getByRole('button', { name: 'Print / Save as PDF' })).toBeVisible();
    await u.click(screen.getByRole('button', { name: 'Import from GitHub' }));
    expect(screen.getByRole('button', { name: 'start from scratch' })).toBeInTheDocument();
  });

  it('builds a draft from a profile URL, with the top 4 projects shown and README text used', async () => {
    await buildFromGithub('https://github.com/octo/');
    expect(screen.getByLabelText('Full name')).toHaveValue('Octo Cat');
    expect(screen.getByText('4 of 6 shown')).toBeInTheDocument();
    const descriptions = screen.getAllByLabelText('Description').map(e => (e as HTMLTextAreaElement).value);
    expect(descriptions.some(d => /command line tool that syncs your dotfiles/.test(d))).toBe(true);
    expect(screen.getByRole('link', { name: 'Skip to the editor' })).toBeInTheDocument();
  });

  it('"Try it with octocat" starts the import straight away', async () => {
    const u = userEvent.setup();
    render(<App />);
    await u.click(screen.getByRole('button', { name: 'Try it with octocat' }));
    await screen.findByText(/Imported from GitHub/);
  });

  it('reuses cached profiles for a second import', async () => {
    const u = await buildFromGithub();
    await u.click(screen.getByRole('button', { name: 'Import from GitHub' }));
    const f = fetch as unknown as ReturnType<typeof vi.fn>;
    f.mockClear();
    await u.click(await screen.findByRole('button', { name: 'Build my resume' }, { timeout: 3000 }));
    await screen.findByText(/Imported from GitHub/);
    expect(f.mock.calls.filter(c => String(c[0]).startsWith('https://api.github.com'))).toHaveLength(0);
  });

  it('shows the rate limit message and stays on the landing screen', async () => {
    vi.stubGlobal('fetch', vi.fn(githubFetch('limit')));
    const u = userEvent.setup();
    render(<App />);
    await u.type(screen.getByLabelText('GitHub username'), 'octo');
    await u.click(screen.getByRole('button', { name: 'Build my resume' }));
    expect(await screen.findByText(/resets around/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /Your GitHub/ })).toBeVisible();
  });

  it('rejects an invalid username without calling GitHub', async () => {
    const u = userEvent.setup();
    render(<App />);
    await u.type(screen.getByLabelText('GitHub username'), 'bad name!');
    await u.click(screen.getByRole('button', { name: 'Build my resume' }));
    expect(await screen.findByText(/valid GitHub username/)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('app theme', () => {
  it('is dark by default, switches to light, and remembers the choice', async () => {
    const u = userEvent.setup();
    const { unmount } = render(<App />);
    expect(document.documentElement).toHaveClass('dark');
    const toggles = screen.getAllByRole('button', { name: 'Dark theme' });
    expect(toggles.length).toBeGreaterThanOrEqual(2); // landing and editor header
    await waitFor(() => expect(toggles[0]).toHaveAttribute('aria-pressed', 'true'));
    await u.click(toggles[0]);
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem('commitcv-theme')).toBe('light');
    await waitFor(() => expect(toggles[0]).toHaveAttribute('aria-pressed', 'false'));
    unmount();
    render(<App />);
    expect(document.documentElement).not.toHaveClass('dark');
  });
});

describe('editor', () => {
  it('autosaves, and a reload goes straight back to the editor with the data', async () => {
    const u = userEvent.setup();
    const first = render(<App />);
    await u.click(screen.getByRole('button', { name: 'start from scratch' }));
    await u.type(screen.getByLabelText('Full name'), 'Priya');
    await waitFor(() => expect(localStorage.getItem('github-resume-builder-v1')).toContain('Priya'));
    first.unmount();
    render(<App />);
    expect(screen.getByLabelText('Full name')).toHaveValue('Priya');
  });

  it('labels every form control and every icon button', async () => {
    renderSaved({ projects: [{ title: 'one', description: 'd', tech: '', link: '', show: true }, { title: 'two', description: 'd', tech: '', link: '', show: true }] });
    const controls = [...document.querySelectorAll<HTMLInputElement>('#form-panel input:not([type=checkbox]):not([type=file]), #form-panel textarea, #form-panel select')];
    const unlabeled = controls.filter(c => !(c.labels && c.labels.length) && !c.getAttribute('aria-label'));
    expect(unlabeled).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Move down: Project 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove: Project 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modern' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('theme thumbnails change the resume, and the banner option appears only for Banner', async () => {
    const u = renderSaved({});
    expect(screen.queryByLabelText(/Colored header band/)).not.toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Banner' }));
    expect(screen.getByLabelText(/Colored header band/)).toBeChecked();
    await waitFor(() => expect(previewHtml()).toContain('.head{background:var(--accent)'));
    await u.click(screen.getByLabelText(/Colored header band/));
    await waitFor(() => expect(previewHtml()).not.toContain('.head{background:var(--accent)'));
    await u.click(screen.getByRole('button', { name: 'Classic' }));
    expect(screen.queryByLabelText(/Colored header band/)).not.toBeInTheDocument();
    expect(screen.getByText('Classic · Letter')).toBeInTheDocument();
  });

  it('reorders and hides projects, and the preview follows', async () => {
    const u = renderSaved({ projects: [1, 2, 3].map(i => ({ title: 'p' + i, description: 'd', tech: '', link: '', show: true })) });
    expect(titles()).toEqual(['p1', 'p2', 'p3']);
    await u.click(screen.getByRole('button', { name: 'Move up: Project 2' }));
    expect(titles()).toEqual(['p2', 'p1', 'p3']);
    await u.click(within(document.querySelectorAll<HTMLElement>('#form-panel .card')[0]).getByLabelText('Show'));
    await waitFor(() => expect(previewHtml()).not.toContain('>p2<'));
    expect(previewHtml()).toContain('>p1<');
    expect(screen.getByText('2 of 3 shown')).toBeInTheDocument();
  });

  it('adds and removes experience entries', async () => {
    const u = renderSaved({});
    await u.click(screen.getByText('Experience'));
    await u.click(screen.getByRole('button', { name: '+ Add role' }));
    expect(screen.getAllByLabelText('Role')).toHaveLength(2);
    await u.click(screen.getByRole('button', { name: 'Remove: Role 2' }));
    expect(screen.getAllByLabelText('Role')).toHaveLength(1);
  });

  it('flags problems in the checks panel', async () => {
    const u = renderSaved({ links: [{ label: 'x', url: 'javascript:alert(1)' }] });
    expect(screen.getByRole('region', { name: 'Resume checks' })).toHaveTextContent(/not a valid web address/);
    await u.clear(screen.getByLabelText('Full name'));
    expect(screen.getByRole('region', { name: 'Resume checks' })).toHaveTextContent('Add your name.');
  });

  it('downloads the resume and the portfolio page', async () => {
    const u = renderSaved({});
    await u.click(screen.getByRole('button', { name: 'Download resume (.html)' }));
    await u.click(screen.getByRole('button', { name: 'Portfolio page (.html)' }));
    const calls = (files.downloadFile as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0][1]).toBe('priya-sharma-resume.html');
    expect(calls[0][0]).toContain('Priya Sharma');
    expect(calls[1][1]).toBe('priya-sharma-portfolio.html');
    expect(calls[1][0]).toContain('prefers-color-scheme: dark');
  });

  it('hold to reset clears everything, and a short press does nothing', async () => {
    const u = renderSaved({});
    await u.click(screen.getByText('Your data'));
    const hold = screen.getByRole('button', { name: /Hold to reset all/ });
    await u.click(hold); // a plain click must not reset
    expect(screen.getByLabelText('Full name')).toHaveValue('Priya Sharma');
    hold.focus();
    await u.keyboard('[Space>]');
    await waitFor(() => expect(screen.getByLabelText('Full name')).toHaveValue(''), { timeout: 4000 });
    await u.keyboard('[/Space]');
    const left = localStorage.getItem('github-resume-builder-v1');
    expect(left === null || !left.includes('Priya')).toBe(true); // the old resume is gone
  }, 10000);
});

describe('kokonut ui components', () => {
  it('the build button shows a success state before the editor opens', async () => {
    const u = userEvent.setup();
    render(<App />);
    await u.type(screen.getByLabelText('GitHub username'), 'octo');
    await u.click(screen.getByRole('button', { name: 'Build my resume' }));
    await waitFor(() => expect(document.querySelector('[data-status="success"]')).toBeInTheDocument());
    await waitFor(() => expect(document.querySelector('[data-status="idle"]')).toBeInTheDocument(), { timeout: 3000 });
  });

  it('the autosave pill goes from Editing to Saved as you type', async () => {
    const u = renderSaved({});
    await u.type(screen.getByLabelText('Target title'), ' II');
    expect(await screen.findByText('Editing')).toBeInTheDocument();
    expect(await screen.findByText(/^Saved$/, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(localStorage.getItem('github-resume-builder-v1')).toContain('Backend Engineer II');
  }, 8000);

  it('keeps the latest edit even if the page closes before the pause ends', async () => {
    const u = renderSaved({});
    const { unmount } = { unmount: () => cleanupAndUnmount() };
    await u.type(screen.getByLabelText('Target title'), ' III');
    unmount();
    expect(localStorage.getItem('github-resume-builder-v1')).toContain('Backend Engineer III');
  });
});

describe('tailor to a job', () => {
  function stubAi(reply: unknown) {
    const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes('api.anthropic.com')) {
        void init;
        return mockResponse(200, { content: [{ type: 'text', text: JSON.stringify(reply) }] });
      }
      return mockResponse(404, {});
    });
    vi.stubGlobal('fetch', f);
    return f;
  }
  const tailorState: Partial<ResumeState> = {
    skills: 'Go, Python, React, SQL',
    projects: [
      { title: 'alpha', description: 'Go CLI', tech: 'Go', link: '', show: true },
      { title: 'beta', description: 'React app', tech: 'React', link: '', show: true },
      { title: 'gamma', description: 'old', tech: '', link: '', show: false },
    ],
  };

  it('needs an API key first', async () => {
    const u = renderSaved(tailorState);
    await u.click(screen.getByText('Tailor to a job'));
    await u.type(screen.getByLabelText('Job description'), 'We need a backend engineer who knows Go. '.repeat(4));
    await u.click(screen.getByRole('button', { name: 'Tailor my resume' }));
    expect(screen.getByText(/Add your Anthropic API key/)).toBeInTheDocument();
  });

  it('ignores invented skills and projects, applies, and undoes', async () => {
    const f = stubAi({
      summary: 'Backend developer focused on Go services.', skills: ['go', 'SQL', 'Kubernetes', 'Python'],
      projects: ['beta', 'alpha', 'nonexistent'], showProjects: ['beta', 'alpha', 'ghost'], gaps: ['Kubernetes'], notes: 'Moved Go first.',
    });
    const u = renderSaved(tailorState);
    await u.click(screen.getByText('Tailor to a job'));
    await u.type(screen.getByLabelText('Anthropic API key', { selector: '#tailor-key' }), 'sk-test');
    await u.type(screen.getByLabelText('Job description'), 'We need a backend engineer who knows Go and Kubernetes. '.repeat(3));
    await u.click(screen.getByRole('button', { name: 'Tailor my resume' }));
    await u.click(await screen.findByRole('button', { name: 'Apply changes' }));
    expect(screen.getByLabelText('Skills, comma separated')).toHaveValue('Go, SQL, Python, React');
    expect(titles()).toEqual(['beta', 'alpha', 'gamma']);
    expect(screen.getByLabelText('Summary')).toHaveValue('Backend developer focused on Go services.');
    const body = JSON.parse((f.mock.calls[0][1] as RequestInit).body as string);
    expect(body.messages[0].content).toMatch(/untrusted/);
    await u.click(screen.getByRole('button', { name: 'Undo last change' }));
    expect(screen.getByLabelText('Skills, comma separated')).toHaveValue('Go, Python, React, SQL');
    expect(titles()).toEqual(['alpha', 'beta', 'gamma']);
    expect(screen.getByLabelText('Summary')).toHaveValue('Backend developer.');
  });
});
