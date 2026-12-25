import type { ResumeState, ThemeName } from '../types';
import { escAttr, escHtml } from './escape';
import { safeImg, safeUrl } from './urls';

export function themeCssFor(theme: ThemeName, fill?: boolean): string {
  if(theme === 'banner'){
    if(fill === false){
      return `.head{padding:0 0 12px;border-bottom:3px solid var(--accent);margin-bottom:18px;}
h1{color:var(--accent);font-size:26px;}
.role{color:var(--ink);}
.contact-line{margin-bottom:0;}`;
    }
    return `.head{background:var(--accent);color:#fff;padding:16px 20px;border-radius:6px;margin-bottom:18px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
h1{color:#fff;font-size:25px;}
.role{color:#E6ECF4;margin-bottom:6px;}
.contact-line, .contact-line a{color:#fff;margin-bottom:0;}
.photo{border-radius:8px;}`;
  }
  if(theme === 'classic'){
    return `body{font-family:Georgia,'Times New Roman',Times,serif;}
h1{font-size:28px;text-align:center;letter-spacing:0.5px;}
.head-text{text-align:center;}
.role{color:#111;font-weight:400;font-style:italic;}
.contact-line, .contact-line a{color:#333;}
section h2{color:#111;border-bottom:1px solid #111;letter-spacing:1px;}
.proj-link, .no-print button{color:#fff;}
.proj-link{color:#111;}
.xp-dates, .edu-year, .edu-org, .proj-tech{color:#333;}`;
  }
  if(theme === 'compact'){
    return `body{font-size:12px;line-height:1.38;}
.page{padding:0.5in 0.6in;}
section{margin-bottom:13px;}
h1{font-size:23px;}
.role{font-size:13px;margin-bottom:5px;}
.contact-line{margin-bottom:12px;}
section h2{font-size:11px;margin-bottom:7px;padding-bottom:3px;}
.proj, .xp, .edu{margin-bottom:8px;}
.proj p, .xp li, .summary, .tags{font-size:11.5px;}
.proj h3, .xp h3, .edu h3{font-size:12.5px;}
.photo{width:72px;height:72px;}`;
  }
  return '';
}

export function buildResumeHTML(s: ResumeState): string {
  const accent = s.theme === 'classic' ? '#111111' : s.accent;
  const isA4 = s.paper === 'a4';
  const pageName = isA4 ? 'A4' : 'Letter';
  const pageW = isA4 ? '210mm' : '8.5in';
  const pageH = isA4 ? '297mm' : '11in';
  const displayName = s.name || 'Your Name';
  const displayTitle = s.title || 'Your Target Title';
  const skillTags = (s.skills||'').split(',').map(x=>x.trim()).filter(Boolean);
  const validProjects = s.projects.filter(p=>p.title && p.title.trim() && p.show !== false);
  const validExperience = s.experience.filter(x=>x.role && x.role.trim());
  const validEducation = s.education.filter(q=>q.degree && q.degree.trim());
  const validLinks = s.links.map(l=>({label:l.label, url:safeUrl(l.url)})).filter(l=>l.url);

  const contactBits = [];
  if(s.location) contactBits.push(escHtml(s.location));
  if(s.email) contactBits.push(`<a href="mailto:${escAttr(s.email)}">${escHtml(s.email)}</a>`);
  if(s.phone) contactBits.push(escHtml(s.phone));
  validLinks.forEach(l=>contactBits.push(`<a href="${escAttr(l.url)}" target="_blank" rel="noopener">${escHtml(l.label||'Link')}</a>`));
  const contactLine = contactBits.join(' &nbsp;·&nbsp; ');

  const projectsHtml = validProjects.map(p=>{
    const techLine = p.tech ? `<div class="proj-tech">${escHtml(p.tech)}</div>` : '';
    const plink = safeUrl(p.link);
    const linkHtml = plink ? `<a class="proj-link" href="${escAttr(plink)}" target="_blank" rel="noopener noreferrer">${escHtml(plink.replace(/^https?:\/\//,''))}</a>` : '';
    return `<div class="proj">
      <div class="proj-top"><h3>${escHtml(p.title)}</h3>${linkHtml}</div>
      <p>${escHtml(p.description)}</p>
      ${techLine}
    </div>`;
  }).join('');

  const experienceHtml = validExperience.map(x=>{
    const bullets = (x.bullets||'').split('\n').map(b=>b.trim()).filter(Boolean).map(b=>`<li>${escHtml(b)}</li>`).join('');
    return `<div class="xp">
      <div class="xp-top"><h3>${escHtml(x.role)}${x.company?` — ${escHtml(x.company)}`:''}</h3><span class="xp-dates">${escHtml(x.start)}${x.start||x.end?' – ':''}${escHtml(x.end)}</span></div>
      ${bullets ? `<ul>${bullets}</ul>` : ''}
    </div>`;
  }).join('');

  const educationHtml = validEducation.map(q=>`<div class="edu">
    <div class="edu-top"><h3>${escHtml(q.degree)}</h3><span class="edu-year">${escHtml(q.year)}</span></div>
    ${q.institution ? `<div class="edu-org">${escHtml(q.institution)}</div>` : ''}
  </div>`).join('');

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escHtml(displayName)} — Resume</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{ --ink:#1a1c19; --muted:#5c6058; --line:#d8d8d2; --accent:${accent}; }
*{box-sizing:border-box;}
@page{ size:${pageName}; margin:0.6in; }
body{margin:0;background:#e9e9e4;color:var(--ink);font-family:'Inter',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.5;font-size:13px;}
.page{max-width:${pageW};min-height:${pageH};margin:0 auto;background:#fff;padding:0.65in 0.7in;}
.no-print{position:sticky;top:0;text-align:right;padding:10px 14px;background:#e9e9e4;}
.no-print button{background:var(--accent);color:#fff;border:none;padding:8px 14px;border-radius:6px;font-size:12.5px;cursor:pointer;font-family:'Inter',sans-serif;}
h1{font-size:26px;font-weight:700;margin:0 0 4px;letter-spacing:-0.2px;}
.role{font-size:14.5px;color:var(--accent);font-weight:600;margin-bottom:8px;}
.contact-line{font-size:12px;color:var(--muted);margin-bottom:18px;}
.contact-line a{color:var(--accent);text-decoration:none;}
section{margin-bottom:20px;}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;}
.head-text{flex:1;min-width:0;}
.photo{width:88px;height:88px;border-radius:10px;object-fit:cover;flex-shrink:0;}
section h2{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:var(--accent);border-bottom:1.5px solid var(--line);padding-bottom:4px;margin:0 0 10px;}
.summary{font-size:13px;color:#2c2f29;}
.tags{font-size:12.5px;color:#2c2f29;line-height:1.7;}
.proj, .xp, .edu{margin-bottom:12px;}
.proj:last-child, .xp:last-child, .edu:last-child{margin-bottom:0;}
.proj-top, .xp-top, .edu-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px;}
.proj h3, .xp h3, .edu h3{font-size:13.5px;font-weight:700;margin:0;}
.proj p{margin:3px 0 2px;font-size:12.5px;color:#2c2f29;}
.proj-tech{font-size:11.5px;color:var(--muted);font-style:italic;}
.proj-link{font-size:11.5px;color:var(--accent);text-decoration:none;white-space:nowrap;}
.xp-dates, .edu-year{font-size:11.5px;color:var(--muted);white-space:nowrap;}
.xp ul{margin:5px 0 0;padding-left:16px;}
.xp li{font-size:12.5px;color:#2c2f29;margin-bottom:2px;}
.edu-org{font-size:12.5px;color:var(--muted);}
${themeCssFor(s.theme, s.bannerFill !== false)}
@media print{
  body{background:#fff;}
  .page{box-shadow:none;margin:0;padding:0;max-width:none;min-height:0;}
  .no-print{display:none;}
}
</style></head>
<body>
<div class="no-print"><button onclick="window.print()">Print / Save as PDF</button></div>
<div class="page">
  <div class="head">
    <div class="head-text">
      <h1>${escHtml(displayName)}</h1>
      <div class="role">${escHtml(displayTitle)}</div>
      ${contactLine ? `<div class="contact-line">${contactLine}</div>` : ''}
    </div>
    ${(s.photoOn && safeImg(s.photo)) ? `<img class="photo" src="${escAttr(safeImg(s.photo))}" alt="Photo of ${escAttr(displayName)}">` : ''}
  </div>

  ${s.summary ? `<section><h2>Summary</h2><p class="summary">${escHtml(s.summary)}</p></section>` : ''}
  ${skillTags.length ? `<section><h2>Skills</h2><div class="tags">${skillTags.map(escHtml).join(' &nbsp;·&nbsp; ')}</div></section>` : ''}
  ${validExperience.length ? `<section><h2>Experience</h2>${experienceHtml}</section>` : ''}
  ${validProjects.length ? `<section><h2>Projects</h2>${projectsHtml}</section>` : ''}
  ${validEducation.length ? `<section><h2>Education</h2>${educationHtml}</section>` : ''}
</div>
</body></html>`;
}
