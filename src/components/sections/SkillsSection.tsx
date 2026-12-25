import { Section, TextAreaField } from '../fields';
import type { SectionProps } from './types';

export function SkillsSection({ resume, update, summary }: SectionProps) {
  return (
    <Section title="Skills" summary={summary}>
      <div className="section-sub">Comma-separated. Filled from your most-used languages after an import.</div>
      <TextAreaField ariaLabel="Skills, comma separated" placeholder="Python, React, PostgreSQL, AWS" value={resume.skills} onChange={skills => update({ skills })} />
    </Section>
  );
}
