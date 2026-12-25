import { Logo } from './Logo';
import SavePill, { type SaveState } from '@/components/kokonutui/save-pill';
import SwitchButton from '@/components/kokonutui/switch-button';
import type { AppTheme } from '../types';

interface Props {
  theme: AppTheme;
  onThemeChange: (t: AppTheme) => void;
  saveState: SaveState;
  now: number;
  onPrint: () => void;
  onPortfolio: () => void;
  onDownload: () => void;
}

export function Header({ theme, onThemeChange, saveState, now, onPrint, onPortfolio, onDownload }: Props) {
  return (
    <header>
      <h1 className="sr-only">CommitCV resume editor</h1>
      <div className="brand"><Logo />Commit<span>CV</span></div>
      <SavePill state={saveState} now={now} className="save-pill" />
      <div className="actions">
        <SwitchButton size="sm" showLabel={false} theme={theme} onThemeChange={onThemeChange} />
        <button type="button" className="ghost" onClick={onPrint}>Print / Save as PDF</button>
        <button type="button" className="ghost" onClick={onPortfolio}>Portfolio page (.html)</button>
        <button type="button" className="primary" onClick={onDownload}>Download resume (.html)</button>
      </div>
    </header>
  );
}
