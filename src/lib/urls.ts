/** Only http, https, mailto and plain domains are allowed. Anything else (javascript:, data:, ...) becomes ''. */
export function safeUrl(input: string | null | undefined): string {
  const u = (input || '').trim();
  if (!u) return '';
  if (/^(https?:\/\/|mailto:)/i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return '';
  if (/^[^\s/]+\.[^\s/]+/.test(u)) return 'https://' + u;
  return '';
}

export function safeImg(input: string | null | undefined): string {
  const u = (input || '').trim();
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u)) return u;
  return /^https:\/\//i.test(u) ? u : '';
}

export function normalizeUsername(raw: string | null | undefined): string {
  return (raw || '')
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0];
}
