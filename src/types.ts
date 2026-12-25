export type ThemeName = 'modern' | 'classic' | 'compact' | 'banner';
export type Paper = 'letter' | 'a4';
export type AppTheme = 'dark' | 'light';

export interface Project {
  title: string;
  description: string;
  tech: string;
  link: string;
  stars?: number;
  show?: boolean;
}
export interface Experience { role: string; company: string; start: string; end: string; bullets: string }
export interface Education { degree: string; institution: string; year: string }
export interface LinkItem { label: string; url: string }

export interface GithubProfile {
  login: string;
  name?: string | null;
  bio?: string | null;
  company?: string | null;
  location?: string | null;
  blog?: string | null;
  email?: string | null;
  avatar_url?: string;
  html_url?: string;
  followers?: number | null;
  public_repos?: number;
}
export interface GithubRepo {
  name: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  url: string;
  topics: string[];
  branch: string;
  blurb?: string;
}
export interface LanguageStat { name: string; pct: number }
export interface GithubData {
  profile: GithubProfile;
  topLanguages: string[];
  topRepos: GithubRepo[];
  totalRepos: number;
  languageStats?: LanguageStat[];
}

/** Everything that makes up a resume. Saved to localStorage as one object. */
export interface ResumeState {
  theme: ThemeName;
  paper: Paper;
  accent: string;
  bannerFill: boolean;
  name: string;
  title: string;
  location: string;
  email: string;
  phone: string;
  summary: string;
  skills: string;
  githubData: GithubData | null;
  photo: string;
  photoOn: boolean;
  ghAvatar: string;
  projects: Project[];
  experience: Experience[];
  education: Education[];
  links: LinkItem[];
}

export interface Draft {
  title?: string;
  summary?: string;
  skills?: string;
  projects?: { name: string; description?: string; tech?: string }[];
}
