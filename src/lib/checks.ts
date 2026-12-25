import type { ResumeState } from '../types';
import { safeUrl } from './urls';

export function runChecks(s: ResumeState, pageNote = ''): string[] {
  const issues: string[] = [];
  if (!(s.name || '').trim()) issues.push('Add your name.');
  if (!(s.email || '').trim() && !(s.phone || '').trim()) issues.push('Add an email or phone number so recruiters can reach you.');
  if (!(s.summary || '').trim()) issues.push('Add a short summary.');
  else if ((s.summary.match(/[.!?](\s|$)/g) || []).length > 4) issues.push('Summary is longer than 4 sentences. Shorter reads better.');
  if (!(s.skills || '').trim()) issues.push('Add your skills.');
  const shown = s.projects.filter(p => p.title && p.title.trim() && p.show !== false);
  if (shown.length > 5) issues.push('You are showing ' + shown.length + ' projects. 3 to 5 is usually best.');
  shown.forEach(p => { if (!(p.description || '').trim()) issues.push('Project "' + p.title + '" has no description.'); });
  const xp = s.experience.filter(x => x.role && x.role.trim());
  if (!xp.length && !shown.length) issues.push('Add at least one project or work experience.');
  xp.forEach(x => {
    if (!(x.start || '').trim() && !(x.end || '').trim()) issues.push('Role "' + x.role + '" has no dates.');
    if (!(x.bullets || '').trim()) issues.push('Role "' + x.role + '" has no highlights.');
  });
  if (!s.education.some(q => q.degree && q.degree.trim())) issues.push('Add your education.');
  s.links.forEach(l => { if ((l.url || '').trim() && !safeUrl(l.url)) issues.push('The link "' + (l.label || l.url) + '" is not a valid web address, so it is left out.'); });
  s.projects.forEach(p => { if (p.show !== false && (p.link || '').trim() && !safeUrl(p.link)) issues.push('The link for "' + (p.title || 'a project') + '" is not a valid web address, so it is left out.'); });
  if (pageNote) issues.push(pageNote);
  return issues;
}

export type SummaryKey = 'basics' | 'design' | 'photo' | 'summary' | 'skills' | 'projects' | 'experience' | 'education' | 'links';

/** One-line description shown next to each collapsed editor section. */
export function sectionSummaries(s: ResumeState): Record<SummaryKey, string> {
  const count = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);
  const themeNames = { modern: 'Modern', classic: 'Classic', compact: 'Compact', banner: 'Banner' };
  const words = (s.summary || '').trim().split(/\s+/).filter(Boolean).length;
  const sk = (s.skills || '').split(',').map(x => x.trim()).filter(Boolean).length;
  const pAll = s.projects.filter(p => p.title && p.title.trim());
  const pShown = pAll.filter(p => p.show !== false);
  const xp = s.experience.filter(x => x.role && x.role.trim()).length;
  const ed = s.education.filter(q => q.degree && q.degree.trim()).length;
  const lk = s.links.filter(l => (l.url || '').trim()).length;
  return {
    basics: [s.name, s.title].filter(x => x && x.trim()).join(' · ') || 'Not filled in',
    design: (themeNames[s.theme] || 'Modern') + ' · ' + (s.paper === 'a4' ? 'A4' : 'Letter'),
    photo: s.photoOn && s.photo ? 'On' : 'Off',
    summary: words ? count(words, 'word', 'words') : 'Empty',
    skills: sk ? count(sk, 'skill', 'skills') : 'None yet',
    projects: pAll.length ? pShown.length + ' of ' + pAll.length + ' shown' : 'None yet',
    experience: xp ? count(xp, 'role', 'roles') : 'None yet',
    education: ed ? count(ed, 'entry', 'entries') : 'None yet',
    links: lk ? count(lk, 'link', 'links') : 'None yet',
  };
}
