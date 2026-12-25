import { Field, Section } from '../fields';
import type { SectionProps } from './types';

export function BasicsSection({ resume, update, summary }: SectionProps) {
  return (
    <Section title="Basics" summary={summary} defaultOpen>
      <Field label="Full name" name="name" autoComplete="name" placeholder="e.g. Priya Sharma" value={resume.name} onChange={name => update({ name })} />
      <Field label="Target title" placeholder="e.g. Backend Engineer" value={resume.title} onChange={title => update({ title })} />
      <div className="row2">
        <div><Field label="Location" name="location" autoComplete="address-level2" placeholder="e.g. Lucknow, India" value={resume.location} onChange={location => update({ location })} /></div>
        <div><Field label="Phone" type="tel" name="tel" autoComplete="tel" placeholder="+91 ..." value={resume.phone} onChange={phone => update({ phone })} /></div>
      </div>
      <Field label="Email" type="email" name="email" autoComplete="email" placeholder="you@example.com" value={resume.email} onChange={email => update({ email })} />
    </Section>
  );
}
