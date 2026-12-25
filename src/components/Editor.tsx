import { sectionSummaries } from '../lib/checks';
import type { ResumeState } from '../types';
import { ChecksPanel } from './ChecksPanel';
import { ImportStrip } from './ImportStrip';
import { BasicsSection } from './sections/BasicsSection';
import { DataSection } from './sections/DataSection';
import { DesignSection } from './sections/DesignSection';
import { EducationSection, ExperienceSection, LinksSection } from './sections/ListSections';
import { PhotoSection } from './sections/PhotoSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { SkillsSection } from './sections/SkillsSection';
import { SummarySection } from './sections/SummarySection';
import { TailorSection } from './sections/TailorSection';

interface Props {
  resume: ResumeState;
  update: (patch: Partial<ResumeState>) => void;
  issues: string[];
  importNote: string;
  onReimport: () => void;
  onSaveData: () => void;
  onLoadData: (file: File) => void;
  onReset: () => void;
}

export function Editor({ resume, update, issues, importNote, onReimport, onSaveData, onLoadData, onReset }: Props) {
  const sums = sectionSummaries(resume);
  const common = { resume, update };
  return (
    <div id="form-panel" tabIndex={-1}>
      <ImportStrip gh={resume.githubData} note={importNote} onImport={onReimport} />
      <ChecksPanel issues={issues} />
      <BasicsSection {...common} summary={sums.basics} />
      <DesignSection {...common} summary={sums.design} />
      <SummarySection {...common} summary={sums.summary} />
      <SkillsSection {...common} summary={sums.skills} />
      <ProjectsSection {...common} summary={sums.projects} />
      <ExperienceSection {...common} summary={sums.experience} />
      <EducationSection {...common} summary={sums.education} />
      <LinksSection {...common} summary={sums.links} />
      <TailorSection {...common} summary="Optional" />
      <PhotoSection {...common} summary={sums.photo} />
      <DataSection onSave={onSaveData} onLoad={onLoadData} onReset={onReset} />
    </div>
  );
}
