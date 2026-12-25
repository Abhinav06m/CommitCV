import { initialState } from '../lib/storage';
import type { ResumeState } from '../types';

export function sampleState(extra: Partial<ResumeState> = {}): ResumeState {
  return {
    ...initialState(),
    name: 'Priya Sharma', title: 'Backend Engineer', email: 'p@x.com', summary: 'Backend developer.', skills: 'Go, Python',
    projects: [{ title: 'alpha', description: 'A Go CLI', tech: 'Go', link: 'https://github.com/p/alpha', show: true }],
    experience: [{ role: 'Engineer', company: 'Acme', start: '2023', end: 'Present', bullets: 'Built things\nShipped things' }],
    education: [{ degree: 'B.Tech', institution: 'Some University', year: '2025' }],
    links: [{ label: 'GitHub', url: 'github.com/p' }],
    ...extra,
  };
}

export function mockResponse(status: number, body: unknown, opts: { text?: string; headers?: Record<string, string> } = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (k: string) => opts.headers?.[k.toLowerCase()] ?? null },
    json: async () => body,
    text: async () => opts.text ?? '',
  } as unknown as Response;
}

export const octoUser = {
  login: 'octo', name: 'Octo Cat', bio: 'I build things', avatar_url: 'https://a/x.png',
  html_url: 'https://github.com/octo', followers: 5, public_repos: 6, blog: 'octo.dev', location: 'Earth',
};
export const octoRepos = [1, 2, 3, 4, 5, 6].map(i => ({
  name: 'repo' + i, description: i === 1 ? '' : 'A well described project number ' + i, language: i % 2 ? 'Go' : 'Python',
  stargazers_count: 10 - i, forks_count: 0, html_url: 'https://github.com/octo/repo' + i,
  topics: ['t' + i], fork: false, default_branch: 'main',
}));
export const README1 = '# Repo1\n\n[![Build](https://x/b.svg)](https://x)\n\nRepo1 is a **command line tool** that syncs your [dotfiles](https://d.io) across machines. It supports Git.\n\n## Install\n\nnpm i';

/** A fetch that serves the fake GitHub data above. */
export function githubFetch(mode: 'ok' | 'limit' | 'proxy403' = 'ok') {
  return async (input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
    const u = String(input);
    if (u.includes('raw.githubusercontent.com')) {
      return u.includes('/repo1/') && u.endsWith('README.md') ? mockResponse(200, null, { text: README1 }) : mockResponse(404, null);
    }
    if (mode === 'limit') return mockResponse(403, {}, { headers: { 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 600) } });
    if (mode === 'proxy403' && u.startsWith('https://proxy.test')) return mockResponse(403, {});
    if (u.includes('/repos?')) return mockResponse(200, octoRepos);
    return mockResponse(200, octoUser);
  };
}
