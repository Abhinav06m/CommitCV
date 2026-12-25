const HTML: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

export function escHtml(s: string | null | undefined): string {
  return (s || '').replace(/[&<>]/g, c => HTML[c]);
}
export function escAttr(s: string | null | undefined): string {
  return (s || '').replace(/"/g, '&quot;');
}
