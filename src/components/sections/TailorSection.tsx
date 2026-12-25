import { useState } from 'react';
import { callClaude } from '../../lib/ai';
import { useKeys } from '../../context';
import { applyTailor, buildTailorPrompt, planTailor, splitSkills, titledProjects, type TailorPlan } from '../../lib/tailor';
import type { Project } from '../../types';
import { Section, TextAreaField } from '../fields';
import type { SectionProps } from './types';

interface Backup { skills: string; projects: Project[]; summary: string }

export function TailorSection({ resume, update }: SectionProps) {
  const keys = useKeys();
  const [job, setJob] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<TailorPlan | null>(null);
  const [backup, setBackup] = useState<Backup | null>(null);

  async function run() {
    setPlan(null);
    if (!keys.anthropic.trim()) { setStatus('Add your Anthropic API key above first.'); return; }
    if (job.trim().length < 80) { setStatus('Paste the full job description (at least a few lines).'); return; }
    const skills = splitSkills(resume.skills);
    const projects = titledProjects(resume.projects);
    if (!skills.length && !projects.length) { setStatus('Add some skills or projects first, so there is something to tailor.'); return; }
    setBusy(true);
    setStatus('Matching your resume to the job…');
    try {
      const out = await callClaude(buildTailorPrompt(resume, skills, projects, job.trim()), keys.anthropic, { jsonMode: true });
      setPlan(planTailor(resume, out));
      setStatus('Review the suggested changes below.');
    } catch (err) {
      setStatus('Tailoring failed: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  }

  function apply() {
    if (!plan) return;
    setBackup({ skills: resume.skills, projects: resume.projects, summary: resume.summary });
    const next = applyTailor(resume, plan);
    update({ skills: next.skills, projects: next.projects, summary: next.summary });
    setPlan(null);
    setStatus('Applied. Use Undo last change if you want the old version back.');
  }

  function undo() {
    if (!backup) return;
    update(backup);
    setBackup(null);
    setStatus('Reverted to the version before tailoring.');
  }

  const list = (a: string[]) => (a.length ? a.join(', ') : 'none');

  return (
    <Section title="Tailor to a job" summary="Optional">
      <div className="section-sub">Paste a job post. Claude suggests a skills and project order, a reworked summary, and keywords your resume doesn't show. It only reuses what is already in your resume, and nothing changes until you apply it. Needs your own Anthropic API key.</div>
      <label htmlFor="tailor-key">Anthropic API key</label>
      <input id="tailor-key" type="password" autoComplete="off" placeholder="Stays in this tab, never saved" value={keys.anthropic} onChange={e => keys.setAnthropic(e.target.value)} />
      <TextAreaField label="Job description" placeholder="Paste the job post here" minHeight={110} value={job} onChange={setJob} />
      <div className="btn-row" style={{ marginTop: 10 }}>
        <button type="button" className="primary" disabled={busy} onClick={run}>{busy ? 'Tailoring…' : 'Tailor my resume'}</button>
        {backup && <button type="button" className="ghost" onClick={undo}>Undo last change</button>}
      </div>
      <div className="tailor-status" role="status" aria-live="polite">{status}</div>
      {plan && (
        <div className="card" style={{ paddingBottom: 12, marginTop: 12 }}>
          <b>Suggested changes</b>
          {plan.notes && <p className="section-sub" style={{ margin: '6px 0 8px' }}>{plan.notes}</p>}
          <p className="section-sub" style={{ margin: '0 0 6px' }}><b>Skills order:</b> {list(plan.skills.slice(0, 8))}{plan.skills.length > 8 ? ', …' : ''}</p>
          <p className="section-sub" style={{ margin: '0 0 6px' }}><b>Projects order:</b> {list(plan.projects.map(p => p.title))}</p>
          {plan.showNames.length > 0 && <p className="section-sub" style={{ margin: '0 0 6px' }}><b>Shown on resume:</b> {list(plan.showNames)}</p>}
          {plan.summary && <p className="section-sub" style={{ margin: '0 0 6px' }}><b>New summary:</b> {plan.summary}</p>}
          {plan.gaps.length > 0 && <p className="section-sub" style={{ margin: '0 0 10px' }}><b>In the job post but not in your resume:</b> {list(plan.gaps)}. Add these only if they are true for you.</p>}
          <div className="btn-row">
            <button type="button" className="primary" onClick={apply}>Apply changes</button>
            <button type="button" className="ghost" onClick={() => { setPlan(null); setStatus(''); }}>Dismiss</button>
          </div>
        </div>
      )}
    </Section>
  );
}
