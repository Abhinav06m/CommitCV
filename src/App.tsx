import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Editor } from './components/Editor';
import { Header } from './components/Header';
import { Landing } from './components/Landing';
import { Preview } from './components/Preview';
import type { ParticleButtonStatus } from '@/components/kokonutui/particle-button';
import type { SaveState } from '@/components/kokonutui/save-pill';
import { KeysContext } from './context';
import { runChecks } from './lib/checks';
import { downloadFile, fileSlug } from './lib/files';
import { applyImport, importFromGithub } from './lib/importProfile';
import { buildPortfolioHTML } from './lib/portfolio';
import { buildResumeHTML } from './lib/resume';
import { APP_THEME_KEY, STORE_KEY, initialState, loadSaved, mergeSnapshot, saveSaved, snapshot } from './lib/storage';
import { normalizeUsername } from './lib/urls';
import type { AppTheme, ResumeState } from './types';

type View = 'landing' | 'editor';

/** Pause after the last edit before the resume is written to this browser, in ms. */
const SAVE_IDLE_MS = 500;
const sleep = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

function readAppTheme(): AppTheme {
  try { return localStorage.getItem(APP_THEME_KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
}

export function App() {
  const [saved] = useState(loadSaved);
  const [resume, setResume] = useState<ResumeState>(saved.state);
  const [ghUser, setGhUser] = useState(saved.ghUser);
  const [view, setView] = useState<View>(saved.hasData ? 'editor' : 'landing');
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [appTheme, setAppTheme] = useState<AppTheme>(readAppTheme);
  const [githubKey, setGithubKey] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [status, setStatus] = useState('');
  const [buildStatus, setBuildStatus] = useState<ParticleButtonStatus>('idle');
  const [saveState, setSaveState] = useState<SaveState>(() => ({ kind: 'saved', at: Date.now(), fresh: false }));
  const [now, setNow] = useState(() => Date.now());
  const [importNote, setImportNote] = useState('Import your projects from GitHub, or fill in the sections below by hand.');
  const [pageNote, setPageNote] = useState('');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const update = (patch: Partial<ResumeState>) => setResume(r => ({ ...r, ...patch }));

  // light/dark choice, remembered in this browser (dark is the `dark` class on <html>)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', appTheme === 'dark');
    document.documentElement.style.colorScheme = appTheme;
    try { localStorage.setItem(APP_THEME_KEY, appTheme); } catch { /* storage may be unavailable */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', appTheme === 'light' ? '#F6F7F9' : '#0A0D13');
  }, [appTheme]);

  // Autosave: "Editing" while typing, written to this browser after a short pause, then "Saved".
  const latest = useRef({ resume, ghUser });
  latest.current = { resume, ghUser };
  const timers = useRef<number[]>([]);
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    const clear = () => { timers.current.forEach(window.clearTimeout); timers.current = []; };
    clear();
    setSaveState({ kind: 'editing' });
    timers.current.push(window.setTimeout(() => {
      saveSaved(latest.current.resume, latest.current.ghUser);
      setSaveState({ kind: 'saving' });
      timers.current.push(window.setTimeout(() => {
        const at = Date.now();
        setNow(at);
        setSaveState({ kind: 'saved', at, fresh: true });
        timers.current.push(window.setTimeout(() => setSaveState(s => (s.kind === 'saved' ? { ...s, fresh: false } : s)), 1600));
      }, 300));
    }, SAVE_IDLE_MS));
    return clear;
  }, [resume, ghUser]);

  // Never lose the last edits: write immediately when the tab is hidden, closed or this component goes away.
  useEffect(() => {
    const flush = () => saveSaved(latest.current.resume, latest.current.ghUser);
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHide);
    const tick = window.setInterval(() => setNow(Date.now()), 5000);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHide);
      window.clearInterval(tick);
      flush();
    };
  }, []);

  // the preview lags slightly behind typing so editing stays smooth
  const deferred = useDeferredValue(resume);
  const previewHtml = useMemo(() => buildResumeHTML(deferred), [deferred]);
  const issues = useMemo(() => runChecks(resume, pageNote), [resume, pageNote]);

  async function build(raw: string = ghUser) {
    if (buildStatus === 'pending') return;
    const username = normalizeUsername(raw);
    if (!username) { setStatus('Enter a GitHub username first.'); return; }
    setBuildStatus('pending');
    setStatus('Reading public repos…');
    try {
      const result = await importFromGithub(username, { token: githubKey, apiKey: anthropicKey, onStatus: setStatus });
      setResume(r => applyImport(r, result));
      setImportNote('Imported from GitHub. Review the draft, then add your experience and education.' + result.note);
      setStatus('');
      setBuildStatus('success');
      await sleep(900); // let the success animation play before the editor opens
      setView('editor');
      setTab('edit');
      setBuildStatus('idle');
    } catch (err) {
      setStatus('Analysis failed: ' + (err instanceof Error ? err.message : String(err)));
      setBuildStatus('error');
      await sleep(2500);
      setBuildStatus('idle');
    }
  }

  const hasContent = !!resume.name.trim() || resume.projects.length > 0 || !!resume.githubData;
  const showLanding = () => { setStatus(''); setView('landing'); };

  function saveData() {
    downloadFile(JSON.stringify(snapshot(resume, ghUser), null, 2), 'resume-data.json', 'application/json');
  }
  async function loadData(file: File) {
    try {
      const o: unknown = JSON.parse(await file.text());
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('bad');
      setResume(mergeSnapshot(o));
      const u = (o as { ghUser?: unknown }).ghUser;
      if (typeof u === 'string') setGhUser(u);
    } catch {
      window.alert("That doesn't look like a saved resume data file.");
    }
  }
  function reset() {
    try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
    setResume(initialState());
    setGhUser('');
    setImportNote('Import your projects from GitHub, or fill in the sections below by hand.');
    setView('landing');
  }

  const keys = { github: githubKey, anthropic: anthropicKey, setGithub: setGithubKey, setAnthropic: setAnthropicKey };
  const className = `app ${view === 'landing' ? 'view-landing' : 'view-editor'}${tab === 'preview' ? ' show-preview' : ''}`;

  return (
    <KeysContext.Provider value={keys}>
      <div className={className}>
        <a className="skip" href="#form-panel">Skip to the editor</a>
        <Landing
          username={ghUser}
          onUsername={setGhUser}
          status={status}
          buildStatus={buildStatus}
          onBuild={() => build()}
          onExample={() => { setGhUser('octocat'); build('octocat'); }}
          onSkip={() => setView('editor')}
          skipLabel={hasContent ? 'go back to your resume' : 'start from scratch'}
          theme={appTheme}
          onThemeChange={setAppTheme}
        />
        <Header
          theme={appTheme}
          onThemeChange={setAppTheme}
          saveState={saveState}
          now={now}
          onPrint={() => { iframeRef.current?.contentWindow?.focus(); iframeRef.current?.contentWindow?.print(); }}
          onPortfolio={() => downloadFile(buildPortfolioHTML(resume), fileSlug(resume.name) + '-portfolio.html')}
          onDownload={() => downloadFile(buildResumeHTML(resume), fileSlug(resume.name) + '-resume.html')}
        />
        <div className="tabs" role="tablist" aria-label="Editor view">
          <button type="button" role="tab" aria-selected={tab === 'edit'} className={tab === 'edit' ? 'on' : ''} onClick={() => setTab('edit')}>Edit</button>
          <button type="button" role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'on' : ''} onClick={() => setTab('preview')}>Preview</button>
        </div>
        <main>
          <Editor
            resume={resume}
            update={update}
            issues={issues}
            importNote={importNote}
            onReimport={showLanding}
            onSaveData={saveData}
            onLoadData={loadData}
            onReset={reset}
          />
          <Preview html={previewHtml} paper={resume.paper} iframeRef={iframeRef} visibleOnMobile={tab === 'preview' && view === 'editor'} onPageNote={setPageNote} />
        </main>
      </div>
    </KeysContext.Provider>
  );
}
