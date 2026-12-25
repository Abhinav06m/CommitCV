import type { ResumeState } from '../types';

/** Same key as the earlier plain-JavaScript version, so people keep their saved resume. */
export const STORE_KEY = 'github-resume-builder-v1';
export const APP_THEME_KEY = 'commitcv-theme';

const SAVE_KEYS = ['theme', 'paper', 'accent', 'bannerFill', 'name', 'title', 'location', 'email', 'phone', 'summary', 'skills', 'githubData', 'photo', 'photoOn', 'ghAvatar', 'projects', 'experience', 'education', 'links'] as const;

export function initialState(): ResumeState {
  return {
    theme: 'modern', paper: 'letter', accent: '#2f5233', bannerFill: true,
    name: '', title: '', location: '', email: '', phone: '', summary: '', skills: '',
    githubData: null, photo: '', photoOn: false, ghAvatar: '',
    projects: [],
    experience: [{ role: '', company: '', start: '', end: '', bullets: '' }],
    education: [{ degree: '', institution: '', year: '' }],
    links: [{ label: 'GitHub', url: '' }],
  };
}

/** Merges a saved object into a fresh state, repairing anything missing or invalid. */
export function mergeSnapshot(o: unknown): ResumeState {
  const base = initialState();
  if (!o || typeof o !== 'object' || Array.isArray(o)) return base;
  const src = o as Record<string, unknown>;
  const out: Record<string, unknown> = { ...base };
  SAVE_KEYS.forEach(k => { if (k in src) out[k] = src[k]; });
  (['projects', 'experience', 'education', 'links'] as const).forEach(k => { if (!Array.isArray(out[k])) out[k] = []; });
  if (!['modern', 'classic', 'compact', 'banner'].includes(out.theme as string)) out.theme = 'modern';
  if (!['letter', 'a4'].includes(out.paper as string)) out.paper = 'letter';
  out.bannerFill = out.bannerFill !== false;
  return out as unknown as ResumeState;
}

export function snapshot(s: ResumeState, ghUser: string): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  SAVE_KEYS.forEach(k => { o[k] = s[k]; });
  o.ghUser = ghUser;
  return o;
}

export function loadSaved(): { state: ResumeState; ghUser: string; hasData: boolean } {
  let raw: unknown = null;
  try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { /* ignore corrupt data */ }
  const state = mergeSnapshot(raw);
  const ghUser = raw && typeof raw === 'object' && typeof (raw as { ghUser?: unknown }).ghUser === 'string' ? (raw as { ghUser: string }).ghUser : '';
  const hasData = !!raw && (!!state.name.trim() || !!state.githubData || state.projects.length > 0);
  return { state, ghUser, hasData };
}

export function saveSaved(s: ResumeState, ghUser: string): void {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(snapshot(s, ghUser))); } catch { /* storage may be unavailable */ }
}
