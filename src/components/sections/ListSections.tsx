import { Field, Section, TextAreaField } from '../fields';
import type { Education, Experience, LinkItem } from '../../types';
import type { SectionProps } from './types';

/** Shared add / edit / remove behaviour for lists of cards. */
function useList<T>(items: T[], set: (next: T[]) => void) {
  return {
    change: (i: number, patch: Partial<T>) => set(items.map((x, j) => (j === i ? { ...x, ...patch } : x))),
    remove: (i: number) => set(items.filter((_, j) => j !== i)),
    add: (item: T) => set([...items, item]),
  };
}

function CardHead({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <div className="card-head">
      <span>{label}</span>
      <button type="button" className="remove-btn" aria-label={`Remove: ${label}`} onClick={onRemove}>✕</button>
    </div>
  );
}

export function ExperienceSection({ resume, update, summary }: SectionProps) {
  const list = useList<Experience>(resume.experience, experience => update({ experience }));
  return (
    <Section title="Experience" summary={summary}>
      <div className="section-sub">GitHub can't tell us this part. Add your work history.</div>
      {resume.experience.map((x, i) => (
        <div className="card" key={i}>
          <CardHead label={`Role ${i + 1}`} onRemove={() => list.remove(i)} />
          <div className="row2">
            <div><Field label="Role" placeholder="e.g. Software Engineer" value={x.role} onChange={role => list.change(i, { role })} /></div>
            <div><Field label="Company" placeholder="e.g. Acme Corp" value={x.company} onChange={company => list.change(i, { company })} /></div>
          </div>
          <div className="row2">
            <div><Field label="Start" placeholder="Jan 2023" value={x.start} onChange={start => list.change(i, { start })} /></div>
            <div><Field label="End" placeholder="Present" value={x.end} onChange={end => list.change(i, { end })} /></div>
          </div>
          <TextAreaField label="Highlights (one per line)" placeholder={'Led migration of...\nReduced latency by...'} value={x.bullets} onChange={bullets => list.change(i, { bullets })} />
        </div>
      ))}
      <button type="button" className="add-btn" onClick={() => list.add({ role: '', company: '', start: '', end: '', bullets: '' })}>+ Add role</button>
    </Section>
  );
}

export function EducationSection({ resume, update, summary }: SectionProps) {
  const list = useList<Education>(resume.education, education => update({ education }));
  return (
    <Section title="Education" summary={summary}>
      {resume.education.map((q, i) => (
        <div className="card" key={i}>
          <CardHead label={`Education ${i + 1}`} onRemove={() => list.remove(i)} />
          <Field label="Degree" placeholder="e.g. B.Tech in Computer Science" value={q.degree} onChange={degree => list.change(i, { degree })} />
          <div className="row2">
            <div><Field label="Institution" placeholder="e.g. IIT Kanpur" value={q.institution} onChange={institution => list.change(i, { institution })} /></div>
            <div><Field label="Year" placeholder="2024" value={q.year} onChange={year => list.change(i, { year })} /></div>
          </div>
        </div>
      ))}
      <button type="button" className="add-btn" onClick={() => list.add({ degree: '', institution: '', year: '' })}>+ Add education</button>
    </Section>
  );
}

export function LinksSection({ resume, update, summary }: SectionProps) {
  const list = useList<LinkItem>(resume.links, links => update({ links }));
  return (
    <Section title="Links" summary={summary}>
      {resume.links.map((l, i) => (
        <div className="card" key={i}>
          <CardHead label={`Link ${i + 1}`} onRemove={() => list.remove(i)} />
          <div className="row2">
            <div><Field label="Label" placeholder="LinkedIn" value={l.label} onChange={label => list.change(i, { label })} /></div>
            <div><Field label="URL" type="url" placeholder="https://..." value={l.url} onChange={url => list.change(i, { url })} /></div>
          </div>
        </div>
      ))}
      <button type="button" className="add-btn" onClick={() => list.add({ label: '', url: '' })}>+ Add link</button>
    </Section>
  );
}
