import type { GithubData, GithubRepo } from '../types';
import { readmeBlurb } from './readme';

export const GH_DIRECT = 'https://api.github.com';
/** Minutes to reuse a fetched profile instead of calling GitHub again. */
export const GH_CACHE_MIN = 30;

export interface GithubOptions {
  /** Optional personal access token (sent only to GitHub). */
  token?: string;
  /** Optional caching proxy; GitHub is called directly if it fails. */
  proxy?: string;
}

interface RawUser {
  login: string;
  name?: string | null;
  bio?: string | null;
  company?: string | null;
  location?: string | null;
  blog?: string | null;
  email?: string | null;
  avatar_url?: string;
  html_url?: string;
  followers?: number | null;
  public_repos?: number;
}
interface RawRepo {
  name: string;
  description?: string | null;
  language?: string | null;
  stargazers_count: number;
  forks_count: number;
  html_url: string;
  topics?: string[];
  fork?: boolean;
  default_branch?: string;
}

const DEFAULT_PROXY: string = (import.meta.env?.VITE_GITHUB_PROXY as string | undefined) ?? '';

async function ghGet<T>(path: string, token: string, proxy: string): Promise<T> {
  const bases = proxy ? [proxy.replace(/\/$/, ''), GH_DIRECT] : [GH_DIRECT];
  let res: Response | null = null;
  for (const base of bases) {
    try {
      const direct = base === GH_DIRECT;
      const r = await fetch(base + path, direct && token ? { headers: { Authorization: 'Bearer ' + token } } : undefined);
      // if the proxy is rate limited or failing, fall through to a direct call
      if (!direct && (r.status === 403 || r.status === 429 || r.status >= 500)) continue;
      res = r;
      break;
    } catch {
      /* try the next base */
    }
  }
  if (!res) throw new Error("Couldn't reach GitHub. Check your internet connection (or turn off a blocking extension) and try again.");
  if (res.status === 404) throw new Error('No GitHub user found with that username.');
  if (res.status === 401) throw new Error('GitHub rejected that token. Check it, or clear the token box.');
  if (res.status === 403 || res.status === 429) {
    let when = '';
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    if (reset) when = ' It resets around ' + new Date(reset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.';
    throw new Error("GitHub's request limit for this network has been reached." + when + ' Adding a free GitHub token in the box above raises the limit a lot.');
  }
  if (!res.ok) throw new Error('GitHub API error (status ' + res.status + ').');
  return res.json() as Promise<T>;
}

function readCache<T>(key: string): T | null {
  try {
    const c = JSON.parse(localStorage.getItem(key) || 'null') as { t: number; v: T } | null;
    if (c && Date.now() - c.t < GH_CACHE_MIN * 60000) return c.v;
  } catch {
    /* ignore a corrupt cache entry */
  }
  return null;
}
function writeCache(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify({ t: Date.now(), v }));
  } catch {
    /* storage may be full or unavailable */
  }
}

export function buildGithub(user: RawUser, allRepos: unknown): GithubData {
  const repos = (Array.isArray(allRepos) ? (allRepos as RawRepo[]) : []).filter(r => !r.fork);

  const langWeight: Record<string, number> = {};
  repos.forEach(r => {
    if (r.language) langWeight[r.language] = (langWeight[r.language] || 0) + 1 + r.stargazers_count;
  });
  const topLanguages = Object.entries(langWeight).sort((a, b) => b[1] - a[1]).map(e => e[0]).slice(0, 10);

  const scored: GithubRepo[] = repos
    .map(r => ({
      name: r.name,
      description: r.description || '',
      language: r.language || '',
      stars: r.stargazers_count,
      forks: r.forks_count,
      url: r.html_url,
      topics: r.topics || [],
      branch: r.default_branch || '',
    }))
    .sort((a, b) => b.stars * 3 + b.forks - (a.stars * 3 + a.forks));

  const langCount: Record<string, number> = {};
  repos.forEach(r => {
    if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1;
  });
  const langTotal = Object.values(langCount).reduce((a, b) => a + b, 0) || 1;
  const languageStats = Object.entries(langCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(e => ({ name: e[0], pct: Math.round((e[1] / langTotal) * 100) }));

  return { profile: user, topLanguages, topRepos: scored.slice(0, 8), totalRepos: repos.length, languageStats };
}

/** Fetches a profile and its public repos (cached for 30 minutes). */
export async function fetchGithub(username: string, opts: GithubOptions = {}): Promise<GithubData> {
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(username)) throw new Error('That does not look like a valid GitHub username.');
  const cacheKey = 'commitcv-gh:' + username.toLowerCase();
  const cached = readCache<{ user: RawUser; repos: RawRepo[] }>(cacheKey);
  if (cached) return buildGithub(cached.user, cached.repos);

  const token = (opts.token || '').trim();
  const proxy = opts.proxy ?? DEFAULT_PROXY;
  const enc = encodeURIComponent(username);
  const user = await ghGet<RawUser>('/users/' + enc, token, proxy);
  const allRepos = await ghGet<RawRepo[]>('/users/' + enc + '/repos?per_page=100&sort=updated', token, proxy);
  writeCache(cacheKey, {
    user: {
      login: user.login, name: user.name, bio: user.bio, company: user.company, location: user.location, blog: user.blog,
      email: user.email, avatar_url: user.avatar_url, html_url: user.html_url, followers: user.followers, public_repos: user.public_repos,
    },
    repos: (Array.isArray(allRepos) ? allRepos : []).map(r => ({
      name: r.name, description: r.description, language: r.language, stargazers_count: r.stargazers_count,
      forks_count: r.forks_count, html_url: r.html_url, topics: r.topics, fork: r.fork, default_branch: r.default_branch,
    })),
  });
  return buildGithub(user, allRepos);
}

async function fetchReadmeBlurb(user: string, repo: string, branch: string): Promise<string> {
  const key = 'commitcv-rd:' + user.toLowerCase() + '/' + repo;
  const cached = readCache<string>(key);
  if (cached !== null) return cached;
  const ref = (branch || 'HEAD').split('/').map(encodeURIComponent).join('/');
  let v = '';
  for (const name of ['README.md', 'readme.md']) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(`https://raw.githubusercontent.com/${encodeURIComponent(user)}/${encodeURIComponent(repo)}/${ref}/${name}`, { signal: ctl.signal });
      clearTimeout(timer);
      if (r.ok) {
        v = readmeBlurb((await r.text()).slice(0, 20000));
        break;
      }
    } catch {
      /* try the next file name */
    }
  }
  writeCache(key, v);
  return v;
}

/** Adds a short README excerpt to each top repo. These reads don't count against GitHub's API limit. */
export async function enrichReadmes(gh: GithubData, username: string): Promise<void> {
  await Promise.all(gh.topRepos.map(async r => { r.blurb = await fetchReadmeBlurb(username, r.name, r.branch); }));
}
