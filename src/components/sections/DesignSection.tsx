import type { CSSProperties, ReactElement } from 'react';
import { SelectField, Section } from '../fields';
import type { Paper, ThemeName } from '../../types';
import type { SectionProps } from './types';

const ACCENTS = [
  { n: 'Forest', c: '#2f5233' }, { n: 'Navy', c: '#1f3a5f' }, { n: 'Maroon', c: '#7a2430' },
  { n: 'Slate', c: '#44505e' }, { n: 'Black', c: '#111111' },
];

const THEMES: { id: ThemeName; label: string; mini: ReactElement }[] = [
  { id: 'modern', label: 'Modern', mini: (
    <div className="mini" aria-hidden="true"><i className="h" /><i style={{ width: '80%' }} /><i className="h" style={{ marginTop: 5, width: '30%' }} /><i /><i style={{ width: '70%' }} /></div>
  ) },
  { id: 'classic', label: 'Classic', mini: (
    <div className="mini classic" aria-hidden="true"><i className="h" /><i style={{ width: '80%', marginLeft: 'auto', marginRight: 'auto' }} /><i className="h" style={{ marginTop: 5, width: '30%', marginLeft: 0 }} /><i /><i style={{ width: '70%' }} /></div>
  ) },
  { id: 'compact', label: 'Compact', mini: (
    <div className="mini compact" aria-hidden="true"><i className="h" /><i style={{ width: '80%' }} /><i /><i className="h" style={{ width: '30%' }} /><i /><i style={{ width: '70%' }} /><i /><i style={{ width: '60%' }} /></div>
  ) },
  { id: 'banner', label: 'Banner', mini: (
    <div className="mini" aria-hidden="true"><i className="h" style={{ height: 16, width: '100%', marginBottom: 6 }} /><i /><i style={{ width: '80%' }} /><i className="h" style={{ height: 3, width: '30%', marginTop: 4 }} /><i /></div>
  ) },
];

export function DesignSection({ resume, update, summary }: SectionProps) {
  const locked = resume.theme === 'classic';
  return (
    <Section title="Design" summary={summary} defaultOpen>
      <div className="section-sub">All themes are single column with real text and standard headings, so applicant tracking systems read them correctly.</div>
      <div className="thumbs" role="group" aria-label="Theme">
        {THEMES.map(t => (
          <button key={t.id} type="button" className={'thumb' + (resume.theme === t.id ? ' on' : '')} aria-pressed={resume.theme === t.id} onClick={() => update({ theme: t.id })}>
            {t.mini}
            {t.label}
          </button>
        ))}
      </div>
      {resume.theme === 'banner' && (
        <label className="checkbox-label" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={resume.bannerFill} onChange={e => update({ bannerFill: e.target.checked })} /> Colored header band (turn off to save ink)
        </label>
      )}
      <div className="row2">
        <div>
          <SelectField label="Paper size" value={resume.paper} onChange={paper => update({ paper: paper as Paper })} options={[{ value: 'letter', label: 'US Letter' }, { value: 'a4', label: 'A4' }]} />
        </div>
        <div>
          <label id="accent-label">Accent color <span style={{ color: 'var(--muted)', fontWeight: 400 }}>{locked ? '(Classic is always black)' : ''}</span></label>
          <div className="swatches" role="group" aria-labelledby="accent-label">
            {ACCENTS.map(a => {
              const on = resume.accent === a.c;
              const style: CSSProperties = { background: a.c, border: '2px solid ' + (on ? 'var(--text)' : 'var(--line-strong)'), opacity: locked ? 0.35 : 1 };
              return <button key={a.c} type="button" title={a.n} aria-label={a.n + ' accent color'} aria-pressed={on} style={style} onClick={() => update({ accent: a.c })} />;
            })}
          </div>
        </div>
      </div>
    </Section>
  );
}
