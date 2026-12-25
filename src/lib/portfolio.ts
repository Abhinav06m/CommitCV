import type { ResumeState } from '../types';
import { escAttr, escHtml } from './escape';
import { safeImg, safeUrl } from './urls';

export function buildPortfolioHTML(s: ResumeState): string {
  const name = s.name || 'Your Name', title = s.title || '';
  const accent = s.theme === 'classic' ? '#111111' : s.accent;
  const ACCENT_DARK: Record<string, string> = {'#2f5233':'#8FC79A', '#1f3a5f':'#8DB4E8', '#7a2430':'#E59AA5', '#44505e':'#B5C0CC', '#111111':'#E6E9EE'};
  const accentDark = ACCENT_DARK[String(accent).toLowerCase()] || accent;
  const skills = (s.skills || '').split(',').map(x=>x.trim()).filter(Boolean);
  const projects = s.projects.filter(p=>p.title && p.title.trim() && p.show !== false);
  const xp = s.experience.filter(x=>x.role && x.role.trim());
  const ed = s.education.filter(q=>q.degree && q.degree.trim());
  const links = s.links.map(l=>({label:l.label, url:safeUrl(l.url)})).filter(l=>l.url);
  const gh = s.githubData;
  let langs = (gh && Array.isArray(gh.languageStats)) ? gh.languageStats : null;
  let langNote = 'Primary language of public repositories';
  if(!langs && gh && Array.isArray(gh.topRepos)){
    const c: Record<string, number> = {}; gh.topRepos.forEach(r=>{ if(r.language) c[r.language] = (c[r.language]||0) + 1; });
    const tot = Object.values(c).reduce((a,b)=>a+b, 0) || 1;
    langs = Object.entries(c).sort((a,b)=>b[1]-a[1]).map(e=>({name:e[0], pct:Math.round(e[1]/tot*100)}));
    langNote = 'Primary language of top projects';
  }
  const palette = ['#3B6AA8','#2F7D6B','#B5651D','#7A4EA8','#B33A5B','#5B6472','#8A7A1E','#2E8BA6'];
  const stats = [];
  if(gh && gh.profile){
    if(gh.totalRepos != null) stats.push(gh.totalRepos + ' public repositories');
    if(gh.profile.followers != null) stats.push(gh.profile.followers + ' followers');
  }
  if(s.location) stats.push(s.location);
  const photo = (s.photoOn && safeImg(s.photo)) ? `<img class="photo" src="${escAttr(safeImg(s.photo))}" alt="Photo of ${escAttr(name)}">` : '';
  const desc = (s.summary || title || name).replace(/\s+/g, ' ').slice(0, 155);

  const linkHtml = links.map(l=>`<a class="pill" href="${escAttr(l.url)}" target="_blank" rel="noopener noreferrer">${escHtml(l.label || l.url.replace(/^https?:\/\//, ''))}</a>`).join('')
    + (s.email ? `<a class="pill" href="mailto:${escAttr(s.email)}">${escHtml(s.email)}</a>` : '');
  const langHtml = (langs && langs.length) ? `<section aria-labelledby="h-lang"><h2 id="h-lang">Languages</h2>
    <div class="bar" role="img" aria-label="Language mix">${langs.map((l,i)=>`<span style="width:${Math.max(l.pct,2)}%;background:${palette[i%palette.length]}"></span>`).join('')}</div>
    <ul class="legend">${langs.map((l,i)=>`<li><i style="background:${palette[i%palette.length]}"></i>${escHtml(l.name)} ${l.pct}%</li>`).join('')}</ul>
    <p class="muted small">${escHtml(langNote)}</p></section>` : '';
  const skillHtml = skills.length ? `<section aria-labelledby="h-skills"><h2 id="h-skills">Skills</h2><ul class="chips">${skills.map(k=>`<li>${escHtml(k)}</li>`).join('')}</ul></section>` : '';
  const projHtml = projects.length ? `<section aria-labelledby="h-proj"><h2 id="h-proj">Projects</h2><div class="grid">${projects.map(p=>{
    const link = safeUrl(p.link);
    const tech = (p.tech || '').split(',').map(x=>x.trim()).filter(Boolean);
    return `<article class="card"><h3>${link ? `<a href="${escAttr(link)}" target="_blank" rel="noopener noreferrer">${escHtml(p.title)}</a>` : escHtml(p.title)}</h3>
      <p>${escHtml(p.description || '')}</p>
      ${tech.length ? `<ul class="chips small">${tech.map(t=>`<li>${escHtml(t)}</li>`).join('')}</ul>` : ''}
      ${p.stars ? `<p class="muted small">${p.stars} stars on GitHub</p>` : ''}</article>`;
  }).join('')}</div></section>` : '';
  const xpHtml = xp.length ? `<section aria-labelledby="h-xp"><h2 id="h-xp">Experience</h2>${xp.map(x=>{
    const bullets = (x.bullets || '').split('\n').map(b=>b.trim()).filter(Boolean);
    return `<article class="row"><div class="when">${escHtml(x.start || '')}${(x.start || x.end) ? ' – ' : ''}${escHtml(x.end || '')}</div><div><h3>${escHtml(x.role)}${x.company ? ' · ' + escHtml(x.company) : ''}</h3>${bullets.length ? `<ul>${bullets.map(b=>`<li>${escHtml(b)}</li>`).join('')}</ul>` : ''}</div></article>`;
  }).join('')}</section>` : '';
  const edHtml = ed.length ? `<section aria-labelledby="h-ed"><h2 id="h-ed">Education</h2>${ed.map(q=>`<article class="row"><div class="when">${escHtml(q.year || '')}</div><div><h3>${escHtml(q.degree)}</h3>${q.institution ? `<p class="muted">${escHtml(q.institution)}</p>` : ''}</div></article>`).join('')}</section>` : '';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escHtml(name)}${title ? ' — ' + escHtml(title) : ''}</title>
<meta name="description" content="${escAttr(desc)}">
<style>
:root{color-scheme:light dark;--bg:#F6F7F9;--surface:#fff;--text:#1A1F2B;--muted:#5B6472;--line:#E1E4E8;--accent:${accent};--chip:#EEF1F5;}
@media (prefers-color-scheme: dark){:root{--bg:#14181F;--surface:#1B2029;--text:#E6E9EE;--muted:#9AA4B2;--line:#2A313C;--accent:${accentDark};--chip:#242B36;}}
*{box-sizing:border-box;}
body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.6;}
.wrap{max-width:860px;margin:0 auto;padding:40px 22px 64px;}
a{color:var(--accent);}
a:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}
header{display:flex;gap:22px;align-items:center;margin-bottom:8px;}
.photo{width:96px;height:96px;border-radius:50%;object-fit:cover;flex-shrink:0;}
h1{font-size:34px;line-height:1.15;margin:0 0 4px;letter-spacing:-0.4px;}
.role{font-size:18px;color:var(--accent);margin:0 0 10px;font-weight:500;}
.summary{max-width:62ch;margin:14px 0 16px;}
.pills{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px;}
.pill{border:1px solid var(--line);background:var(--surface);border-radius:20px;padding:6px 14px;font-size:13.5px;text-decoration:none;color:var(--text);}
.pill:hover{border-color:var(--accent);color:var(--accent);}
.stats{color:var(--muted);font-size:13.5px;margin:10px 0 0;}
section{margin-top:38px;}
h2{font-size:20px;margin:0 0 14px;}
h3{font-size:16.5px;margin:0 0 4px;}
.chips{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0;}
.chips li{background:var(--chip);border-radius:6px;padding:4px 10px;font-size:13.5px;}
.chips.small li{font-size:12px;padding:2px 8px;}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:16px;}
.card p{margin:4px 0 10px;font-size:14.5px;}
.card h3 a{text-decoration:none;}
.card h3 a:hover{text-decoration:underline;}
.bar{display:flex;height:12px;border-radius:6px;overflow:hidden;background:var(--chip);}
.bar span{display:block;height:100%;}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;padding:0;margin:12px 0 4px;font-size:13.5px;}
.legend i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;}
.row{display:flex;gap:20px;padding:12px 0;border-bottom:1px solid var(--line);}
.row:last-child{border-bottom:none;}
.when{width:120px;flex-shrink:0;color:var(--muted);font-size:13.5px;}
.row ul{margin:6px 0 0;padding-left:18px;}
.muted{color:var(--muted);}.small{font-size:12.5px;}
@media (max-width:560px){header{flex-direction:column;align-items:flex-start;}h1{font-size:28px;}.row{flex-direction:column;gap:2px;}.when{width:auto;}}
@media print{body{background:#fff;color:#000;}.card{break-inside:avoid;}}
</style></head>
<body><div class="wrap">
<header>${photo}<div><h1>${escHtml(name)}</h1>${title ? `<p class="role">${escHtml(title)}</p>` : ''}</div></header>
${s.summary ? `<p class="summary">${escHtml(s.summary)}</p>` : ''}
${linkHtml ? `<div class="pills">${linkHtml}</div>` : ''}
${stats.length ? `<p class="stats">${escHtml(stats.join(' · '))}</p>` : ''}
${skillHtml}${langHtml}${projHtml}${xpHtml}${edHtml}
</div></body></html>`;
}
