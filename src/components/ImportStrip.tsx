import type { GithubData } from '../types';
import { safeImg } from '../lib/urls';

export function ImportStrip({ gh, note, onImport }: { gh: GithubData | null; note: string; onImport: () => void }) {
  const p = gh?.profile;
  return (
    <div className="import-strip">
      <div className="strip-row">
        {gh && p && (
          <div className="gh-profile">
            <img src={safeImg(p.avatar_url)} alt="" />
            <div className="gh-meta">
              <b>{p.name || p.login}</b>
              <br />
              {gh.totalRepos} public repos{p.followers != null ? ` · ${p.followers} followers` : ''}
            </div>
          </div>
        )}
        <span className="strip-note" aria-live="polite">{note}</span>
        <button type="button" className="ghost" onClick={onImport}>Import from GitHub</button>
      </div>
    </div>
  );
}
