import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { Paper } from '../types';

interface Props {
  html: string;
  paper: Paper;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  visibleOnMobile: boolean;
  onPageNote: (note: string) => void;
}

const MOBILE = 900;
const dims = (paper: Paper) => ({ w: (paper === 'a4' ? 210 / 25.4 : 8.5) * 96, h: (paper === 'a4' ? 297 / 25.4 : 11) * 96 });

/** Live resume preview. On phones the page is scaled down to fit the screen. */
export function Preview({ html, paper, iframeRef, visibleOnMobile, onPageNote }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const fit = () => {
    const f = iframeRef.current, wrap = wrapRef.current, panel = panelRef.current;
    if (!f || !wrap || !panel) return;
    if (window.innerWidth > MOBILE) {
      f.style.transform = ''; f.style.transformOrigin = ''; f.style.height = '';
      f.style.width = paper === 'a4' ? '210mm' : '8.5in';
      f.style.minHeight = paper === 'a4' ? '297mm' : '11in';
      wrap.style.width = ''; wrap.style.height = '';
      return;
    }
    if (!panel.clientWidth) return; // preview tab is hidden
    const { w, h: pageH } = dims(paper);
    let h = pageH;
    try { h = Math.max(pageH, f.contentDocument?.documentElement.scrollHeight ?? pageH); } catch { /* cross-origin guard */ }
    const sc = Math.min(1, (panel.clientWidth - 16) / w);
    f.style.width = w + 'px'; f.style.minHeight = '0'; f.style.height = h + 'px';
    f.style.transformOrigin = '0 0'; f.style.transform = `scale(${sc})`;
    wrap.style.width = w * sc + 'px'; wrap.style.height = h * sc + 'px';
  };

  const handleLoad = () => {
    let note = '';
    try {
      const page = iframeRef.current?.contentDocument?.querySelector('.page');
      if (page && page.firstElementChild && page.lastElementChild) {
        const top = page.firstElementChild.getBoundingClientRect().top;
        const bottom = page.lastElementChild.getBoundingClientRect().bottom;
        const printable = (paper === 'a4' ? 297 / 25.4 : 11) * 96 - 0.6 * 2 * 96;
        const pages = Math.ceil((bottom - top) / printable);
        if (pages > 1) note = 'Resume runs about ' + pages + ' pages when printed. Hide some projects or try the Compact theme to fit one page.';
      }
    } catch { /* ignore */ }
    onPageNote(note);
    fit();
  };

  useLayoutEffect(fit);
  useEffect(() => {
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  });
  useEffect(() => { if (visibleOnMobile) fit(); }, [visibleOnMobile]);

  return (
    <div id="preview-panel" ref={panelRef}>
      <div id="preview-wrap" ref={wrapRef}>
        <iframe id="preview" title="Resume preview" ref={iframeRef} srcDoc={html} onLoad={handleLoad} />
      </div>
    </div>
  );
}
