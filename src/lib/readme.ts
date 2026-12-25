import type { GithubRepo } from '../types';

/** First real paragraph of a README, cleaned of badges, images, headings, tables and markdown. */
export function readmeBlurb(md: string | null | undefined): string {
  if (!md) return '';
  const t = md
    .replace(/\r/g, '')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^[=-]{3,}\s*$/gm, '');
  for (const para of t.split(/\n\s*\n/)) {
    let s = para.trim();
    if (!s || /^#/.test(s) || /^(\||[-*+] |\d+\. |>\s*\[!)/.test(s)) continue;
    s = s
      .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/^>\s?/gm, '')
      .replace(/[*_`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (s.length < 40 || /^https?:/i.test(s)) continue;
    const sentences = s.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [s];
    let out = '';
    for (const sen of sentences) {
      if (out && (out + sen).length > 240) break;
      out += sen;
    }
    return out.trim().slice(0, 260);
  }
  return '';
}

/** The repo's own description when it is substantial, otherwise the README intro. */
export function bestDescription(r: Pick<GithubRepo, 'description' | 'blurb' | 'language'>): string {
  const d = (r.description || '').trim();
  if (d.length >= 25) return d;
  return r.blurb || d || (r.language ? r.language + ' project.' : 'Open-source project.');
}
