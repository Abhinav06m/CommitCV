import { Logo } from './Logo';
import DotField from '@/components/kokonutui/dot-field';
import { Mark, MarkerText } from '@/components/kokonutui/marker-text';
import ParticleButton, { type ParticleButtonStatus } from '@/components/kokonutui/particle-button';
import SwitchButton from '@/components/kokonutui/switch-button';
import { useKeys } from '../context';
import type { AppTheme } from '../types';

interface Props {
  username: string;
  onUsername: (v: string) => void;
  status: string;
  buildStatus: ParticleButtonStatus;
  onBuild: () => void;
  onExample: () => void;
  onSkip: () => void;
  skipLabel: string;
  theme: AppTheme;
  onThemeChange: (t: AppTheme) => void;
}

const icon = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

// SVG fills can't read CSS variables, so the hand-drawn underline gets the accent as a plain color.
const ACCENT_HEX: Record<AppTheme, string> = { dark: '#7DD3C0', light: '#0F766E' };

export function Landing({ username, onUsername, status, buildStatus, onBuild, onExample, onSkip, skipLabel, theme, onThemeChange }: Props) {
  const keys = useKeys();
  return (
    <section id="landing">
      {/* Kokonut UI DotField: an interactive halftone background. Swipe to ripple it, click for a shockwave. */}
      <DotField className="min-h-full flex-1 items-start bg-transparent text-[color:var(--accent)] dark:bg-transparent dark:text-[color:var(--accent)]">
        <div className="land-wrap">
          <div className="land-top">
            <div className="land-brandbar"><Logo /><span>Commit<span>CV</span></span></div>
            <SwitchButton size="sm" showLabel={false} theme={theme} onThemeChange={onThemeChange} />
          </div>
          <div className="land-main">
            <div className="badge"><span className="dot" />Free and open source · Runs in your browser</div>
            <MarkerText as="h1" className="land-title">
              Your GitHub, <em><Mark type="underline" color={ACCENT_HEX[theme]} strokeWidth={4}>as a resume</Mark></em>
            </MarkerText>
            <p className="land-sub">Enter a GitHub username. You get a clean one-page resume drafted from your public projects, which you can edit and save as a PDF.</p>
            <form className="land-row" onSubmit={e => { e.preventDefault(); onBuild(); }}>
              <input
                type="text"
                aria-label="GitHub username"
                placeholder="GitHub username, e.g. octocat"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={username}
                onChange={e => onUsername(e.target.value)}
              />
              <ParticleButton
                type="submit"
                status={buildStatus}
                size="lg"
                className="h-12 rounded-xl px-6 text-[15px] font-semibold"
                pendingLabel="Fetching"
                successLabel="Resume ready"
                errorLabel="Try again"
              >
                Build my resume
              </ParticleButton>
            </form>
            <div className="land-status" role="status" aria-live="polite">{status}</div>
            <div className="land-links">
              No username handy? <button type="button" className="linkbtn" onClick={onExample}>Try it with octocat</button> or{' '}
              <button type="button" className="linkbtn" onClick={onSkip}>{skipLabel}</button>
            </div>

            <div className="features">
              <div className="feature"><div className="ico"><svg {...icon}><path d="M8 6l-6 6 6 6M16 6l6 6-6 6" /></svg></div><h3>Drafted from your repos</h3><p>Reads your top projects and their README intros, then writes the first version for you.</p></div>
              <div className="feature"><div className="ico"><svg {...icon}><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M3 9h18M9 21V9" /></svg></div><h3>Recruiter-safe layouts</h3><p>Four single-column themes with real text and standard headings that applicant tracking systems can read.</p></div>
              <div className="feature"><div className="ico"><svg {...icon}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></div><h3>Private by design</h3><p>Everything runs in your browser. Your resume stays on your device, with no account and no upload.</p></div>
            </div>

            <details className="adv">
              <summary>Advanced options</summary>
              <div style={{ paddingTop: 6 }}>
                <label htmlFor="gh-token">GitHub token (optional)</label>
                <input id="gh-token" type="password" autoComplete="off" placeholder="Raises GitHub's rate limit" value={keys.github} onChange={e => keys.setGithub(e.target.value)} />
                <label htmlFor="ai-key">Anthropic API key (optional)</label>
                <input id="ai-key" type="password" autoComplete="off" placeholder="For AI-written wording" value={keys.anthropic} onChange={e => keys.setAnthropic(e.target.value)} />
                <div className="section-sub" style={{ margin: '8px 0 0' }}>Both stay in this tab and are never saved. A GitHub token needs no permissions.</div>
              </div>
            </details>
            <p className="land-note">Everything runs in your browser, and your resume stays on your device. Not affiliated with GitHub.</p>
          </div>
        </div>
      </DotField>
    </section>
  );
}
