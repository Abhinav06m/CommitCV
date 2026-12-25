import type { ResumeState } from '../../types';

export interface SectionProps {
  resume: ResumeState;
  update: (patch: Partial<ResumeState>) => void;
  summary: string;
}
