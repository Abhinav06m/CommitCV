import { useRef, useState } from 'react';
import { resizeToDataUrl } from '../../lib/photo';
import { safeImg } from '../../lib/urls';
import { Section } from '../fields';
import type { SectionProps } from './types';

export function PhotoSection({ resume, update, summary }: SectionProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function useGithubPhoto() {
    if (!resume.ghAvatar) return;
    setBusy(true);
    setError('');
    let photo = resume.ghAvatar; // fall back to linking the image directly
    try {
      const res = await fetch(resume.ghAvatar + (resume.ghAvatar.includes('?') ? '&' : '?') + 's=400');
      if (!res.ok) throw new Error('bad status');
      photo = await resizeToDataUrl(await res.blob());
    } catch { /* keep the direct link */ }
    update({ photo, photoOn: true });
    setBusy(false);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError('');
    try { update({ photo: await resizeToDataUrl(file), photoOn: true }); } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
  }

  const thumb = safeImg(resume.photo);
  return (
    <Section title="Photo" summary={summary}>
      <div className="section-sub">Off by default. Many employers, especially in the US and UK, prefer resumes without a photo. It is common in India and parts of Europe.</div>
      <label className="checkbox-label">
        <input type="checkbox" checked={resume.photoOn && !!resume.photo} onChange={e => update({ photoOn: e.target.checked && !!resume.photo })} /> Show photo on resume
      </label>
      <div className="photo-row">
        {thumb && <img className="photo-thumb" src={thumb} alt="Your photo" />}
        <button type="button" className="ghost" disabled={!resume.ghAvatar || busy} onClick={useGithubPhoto}>{busy ? 'Loading…' : 'Use GitHub photo'}</button>
        <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>Upload photo</button>
        <button type="button" className="ghost" onClick={() => update({ photo: '', photoOn: false })}>Remove</button>
        <input ref={fileRef} type="file" accept="image/*" hidden aria-label="Upload a photo" onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {error && <p className="ai-error" role="alert" style={{ textAlign: 'left' }}>{error}</p>}
    </Section>
  );
}
