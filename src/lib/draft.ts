import type { Draft, GithubData } from '../types';
import { bestDescription } from './readme';

/** A basic draft built purely from GitHub data, used when no AI key is given. */
export function fallbackDraft(gh: GithubData): Required<Draft> {
  const p = gh.profile;
  const langs = gh.topLanguages.slice(0, 3);
  const title = langs.length ? langs[0] + ' Developer' : 'Software Developer';
  const names = gh.topRepos.slice(0, 3).map(r => r.name);
  const bio = (p.bio || '').trim();
  let summary = bio ? bio.replace(/\s+$/, '') + (/[.!?]$/.test(bio) ? ' ' : '. ') : '';
  summary += `Developer with ${gh.totalRepos} public repositories on GitHub` + (langs.length ? `, working mainly in ${langs.join(', ')}` : '') + '.';
  if (names.length) summary += ` Projects include ${names.join(', ')}.`;
  const topicSet: string[] = [];
  gh.topRepos.forEach(r => (r.topics || []).forEach(t => { if (!topicSet.includes(t)) topicSet.push(t); }));
  const skills = gh.topLanguages.concat(topicSet).slice(0, 14).join(', ');
  const projects = gh.topRepos.map(r => ({
    name: r.name,
    description: bestDescription(r),
    tech: [r.language].concat(r.topics || []).filter(Boolean).join(', '),
  }));
  return { title, summary, skills, projects };
}

/** The prompt that asks Claude to write resume content from real GitHub data. */
export function buildDraftPrompt(gh: GithubData): string {
  const p = gh.profile;
  return `You are drafting resume content from real GitHub data. Using ONLY the data below, return JSON with this exact shape:
{
  "title": string (a plausible professional title inferred from the languages/projects, e.g. "Backend Engineer" or "Full-Stack Developer" — do not invent job history, companies, or years of experience),
  "summary": string (3-4 sentence third-person-omitted resume summary in plain, confident language, based only on the data given — no invented metrics or claims),
  "skills": string (comma-separated list of 8-14 skills/technologies drawn from the languages and topics given, most relevant first),
  "projects": [ { "name": string (must exactly match one of the repo names given), "description": string (1-2 sentence polished resume bullet describing what it does and the tech used, based only on the given description, readme excerpt, topics and language — do not invent features or results), "tech": string (comma-separated languages/topics for that repo) } ]
}
Include every repository listed below, in the same order, as one project each.

GITHUB PROFILE:
name: ${p.name||'(none)'}
bio: ${p.bio||'(none)'}
company: ${p.company||'(none)'}
location: ${p.location||'(none)'}
public_repos: ${p.public_repos}
followers: ${p.followers}

TOP LANGUAGES (by usage weight): ${gh.topLanguages.join(', ')||'(none detected)'}

REPOSITORIES:
${gh.topRepos.map(r=>`- ${r.name} | lang: ${r.language||'n/a'} | stars: ${r.stars} | topics: ${(r.topics||[]).join(',')||'none'} | description: ${r.description||'(no description)'} | readme excerpt: ${r.blurb||'(none)'}`).join('\n')}`;
}
