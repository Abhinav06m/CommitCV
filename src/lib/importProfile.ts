import type { Draft, GithubData, ResumeState } from '../types';
import { callClaude } from './ai';
import { buildDraftPrompt, fallbackDraft } from './draft';
import { enrichReadmes, fetchGithub } from './github';
import { bestDescription } from './readme';

export interface ImportResult { gh: GithubData; draft: Draft; note: string }

interface ImportOptions {
  token?: string;
  apiKey?: string;
  onStatus?: (message: string) => void;
}

/** Fetches a GitHub profile and drafts resume content from it, with AI when a key is given. */
export async function importFromGithub(username: string, { token = '', apiKey = '', onStatus }: ImportOptions = {}): Promise<ImportResult> {
  onStatus?.('Reading public repos…');
  const gh = await fetchGithub(username, { token });
  onStatus?.('Reading project READMEs…');
  await enrichReadmes(gh, gh.profile.login || username);
  const useAi = !!apiKey.trim();
  onStatus?.(useAi ? 'Drafting summary, skills, and project descriptions with AI…' : 'Drafting your resume…');

  let draft: Draft;
  let note = '';
  if (useAi) {
    try {
      draft = await callClaude(buildDraftPrompt(gh), apiKey, { jsonMode: true });
    } catch (err) {
      note = ' (AI step failed: ' + (err instanceof Error ? err.message : String(err)) + ' — used a basic automatic draft instead.)';
      draft = fallbackDraft(gh);
    }
  } else {
    note = ' Add an Anthropic API key under Advanced options if you want AI-written wording.';
    draft = fallbackDraft(gh);
  }
  return { gh, draft, note };
}

/** Merges an import into the current resume. Existing values are kept where the profile has nothing. */
export function applyImport(prev: ResumeState, { gh, draft }: ImportResult): ResumeState {
  const p = gh.profile;
  const links = [{ label: 'GitHub', url: p.html_url || '' }];
  if (p.blog) links.push({ label: 'Website', url: /^https?:\/\//.test(p.blog) ? p.blog : 'https://' + p.blog });

  const byName = new Map(gh.topRepos.map(r => [r.name, r]));
  const projects = Array.isArray(draft.projects) && draft.projects.length
    ? draft.projects.map((pr, idx) => {
        const match = byName.get(pr.name);
        return {
          title: pr.name,
          description: pr.description || (match ? bestDescription(match) : ''),
          tech: pr.tech || (match ? match.language : ''),
          link: match ? match.url : '',
          stars: match ? match.stars : 0,
          show: idx < 4,
        };
      })
    : prev.projects;

  return {
    ...prev,
    githubData: gh,
    ghAvatar: p.avatar_url || '',
    name: p.name || prev.name,
    location: p.location || prev.location,
    email: p.email || prev.email,
    links,
    title: draft.title || prev.title,
    summary: draft.summary || prev.summary,
    skills: draft.skills || prev.skills,
    projects,
  };
}
