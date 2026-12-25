import { callClaude } from '../../lib/ai';
import { useKeys } from '../../context';
import { AiButton, Section, TextAreaField } from '../fields';
import type { SectionProps } from './types';

export function SummarySection({ resume, update, summary }: SectionProps) {
  const keys = useKeys();

  async function regenerate() {
    const gh = resume.githubData;
    let prompt: string;
    if (gh) {
      prompt = `Write a polished 3-4 sentence resume summary in plain, confident language, no buzzwords. Base it only on this data — don't invent facts. Name: ${resume.name || '(unspecified)'}. Target title: ${resume.title || '(unspecified)'}. GitHub bio: ${gh.profile.bio || '(none)'}. Top languages: ${gh.topLanguages.join(', ')}. Current draft to improve on: """${resume.summary.trim()}"""`;
    } else {
      if (!resume.summary.trim()) throw new Error('Write a rough note first, then click Regenerate.');
      prompt = `Rewrite this into a polished 3-4 sentence resume summary. Plain, confident language, no buzzwords. Name: ${resume.name || '(unspecified)'}. Title: ${resume.title || '(unspecified)'}. Rough notes: """${resume.summary.trim()}"""`;
    }
    update({ summary: await callClaude(prompt, keys.anthropic) });
  }

  return (
    <Section title="Summary" summary={summary} defaultOpen>
      <div className="label-row">
        <span className="section-sub" style={{ margin: 0 }}>2 to 4 sentences. Edit freely.</span>
        <AiButton onRun={regenerate}>Regenerate with AI</AiButton>
      </div>
      <TextAreaField ariaLabel="Summary" placeholder="Import a GitHub profile, or write your own summary here." value={resume.summary} onChange={v => update({ summary: v })} />
    </Section>
  );
}
