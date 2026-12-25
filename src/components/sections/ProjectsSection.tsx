import { useId } from 'react';
import { callClaude } from '../../lib/ai';
import { useKeys } from '../../context';
import { AiButton, Field, Section } from '../fields';
import type { Project } from '../../types';
import type { SectionProps } from './types';

interface CardProps {
  p: Project;
  i: number;
  last: boolean;
  onChange: (patch: Partial<Project>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}

function ProjectCard({ p, i, last, onChange, onRemove, onMove }: CardProps) {
  const keys = useKeys();
  const descId = useId();
  const n = i + 1;

  async function improve() {
    if (!p.title.trim()) throw new Error('Add a title first.');
    const prompt = `Write a polished 1-2 sentence resume bullet for this project. Plain, specific, confident — no buzzwords. Project: "${p.title.trim()}". Tech: ${p.tech.trim()}. Current notes: """${p.description.trim()}"""`;
    onChange({ description: await callClaude(prompt, keys.anthropic) });
  }

  return (
    <div className="card">
      <div className="card-head">
        <span>Project {n}{p.stars ? ` · ★ ${p.stars}` : ''}</span>
        <span>
          <label className="inline-check"><input type="checkbox" checked={p.show !== false} onChange={e => onChange({ show: e.target.checked })} /> Show</label>
          <button type="button" className="remove-btn" style={{ color: 'var(--muted)' }} title="Move up" aria-label={`Move up: Project ${n}`} disabled={i === 0} onClick={() => onMove(-1)}>↑</button>
          <button type="button" className="remove-btn" style={{ color: 'var(--muted)' }} title="Move down" aria-label={`Move down: Project ${n}`} disabled={last} onClick={() => onMove(1)}>↓</button>
          <button type="button" className="remove-btn" title="Delete" aria-label={`Remove: Project ${n}`} onClick={onRemove}>✕</button>
        </span>
      </div>
      <Field label="Title" placeholder="e.g. Inventory Dashboard" value={p.title} onChange={title => onChange({ title })} />
      <div className="label-row" style={{ marginTop: 12 }}>
        <label htmlFor={descId}>Description</label>
        <AiButton onRun={improve}>Improve</AiButton>
      </div>
      <textarea id={descId} placeholder="What it does, your role, the impact." value={p.description} onChange={e => onChange({ description: e.target.value })} />
      <div className="row2">
        <div><Field label="Tech" value={p.tech} onChange={tech => onChange({ tech })} /></div>
        <div><Field label="Link" type="url" value={p.link} onChange={link => onChange({ link })} /></div>
      </div>
    </div>
  );
}

export function ProjectsSection({ resume, update, summary }: SectionProps) {
  const list = resume.projects;
  const set = (next: Project[]) => update({ projects: next });
  return (
    <Section title="Projects" summary={summary} defaultOpen>
      <div className="section-sub">Filled from your top GitHub repos. Hide, reorder, edit, or add your own.</div>
      {list.map((p, i) => (
        <ProjectCard
          key={i}
          p={p}
          i={i}
          last={i === list.length - 1}
          onChange={patch => set(list.map((x, j) => (j === i ? { ...x, ...patch } : x)))}
          onRemove={() => set(list.filter((_, j) => j !== i))}
          onMove={dir => {
            const k = i + dir;
            if (k < 0 || k >= list.length) return;
            const next = list.slice();
            [next[i], next[k]] = [next[k], next[i]];
            set(next);
          }}
        />
      ))}
      <button type="button" className="add-btn" onClick={() => set([...list, { title: '', description: '', tech: '', link: '', stars: 0, show: true }])}>+ Add project</button>
    </Section>
  );
}
