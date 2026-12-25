# CommitCV

Turn a GitHub profile into a clean, one-page, ATS-friendly resume. Enter a username and CommitCV drafts the resume from your public projects, which you can then edit and save as a PDF.

**Live demo:** https://&lt;your-username&gt;.github.io/&lt;repo-name&gt;/

> Not affiliated with or endorsed by GitHub.

## Highlights

- **Drafted from real data:** reads a profile's public repos, finds the top languages, and writes a summary, a skills list and project descriptions, using each repo's description and the first paragraph of its README
- **Four recruiter-safe themes:** Modern, Classic, Compact and Banner, all single-column with real text, in five accent colors and US Letter or A4
- **Fully editable:** show, hide and reorder projects, add experience and education, optional profile photo, and live resume checks for missing sections, bad links and pages that run long
- **Tailor to a job:** paste a job post and get a suggested skills and project order, a reworked summary, and keywords the resume doesn't show. It only reuses what is already in the resume, and every change can be undone
- **Portfolio page export:** the same data as a one-page website with a language bar, in light and dark mode
- **Private by design:** no account and no server. Everything runs in the browser and is autosaved on the user's device
- **Polished interface:** built with [Kokonut UI](https://kokonutui.com) components, dark by default with an animated light mode switch, a live autosave indicator, a phone layout with Edit and Preview tabs, and keyboard and screen reader support

AI-written wording and job tailoring are optional and use the visitor's own Anthropic API key, so the core product works without any key.

## Built with

- React 19 and TypeScript (strict mode), bundled with Vite
- Tailwind CSS v4 and [Kokonut UI](https://kokonutui.com) (shadcn-style components, MIT), animated with Motion
- GitHub's public REST API for profile and repo data
- Vitest and Testing Library for unit and component tests
- GitHub Actions for type checking, tests, build and deployment
- An optional Cloudflare Worker that proxies GitHub's API with a server-side token

## Kokonut UI components

The interface uses these components from Kokonut UI, copied into `src/components/kokonutui/` the way shadcn-style libraries intend:

| Component | Where it appears |
| --- | --- |
| Dot Field | the interactive halftone background on the landing page |
| Marker Text | the hand-drawn underline in the headline |
| Particle Button | the "Build my resume" button, with spinner, success burst and error states |
| Switch Button | the light/dark switch |
| Save Status (pill) | the autosave indicator in the editor header |
| Hold Button | press-and-hold to reset all data, instead of a pop-up |

The app's own styles sit in a CSS cascade layer under Tailwind's utilities, so the two don't fight each other.

## Design decisions

**Logic separate from the interface.** All the real work lives in small typed functions under `src/lib`: the GitHub import, README parsing, the resume and portfolio generators, the resume checks, and the job-tailoring rules. React components only call them. The generators are plain functions that take a resume object and return HTML, so the printed output is identical in any environment and easy to test.

**ATS-friendly output.** Every theme is single-column with real text and standard section headings. There are no icons, tables, skill bars or sidebars, because applicant tracking systems often misread them. PDFs come from the browser's print dialog so the text stays selectable.

**Handling GitHub's rate limit.** Unauthenticated callers get 60 API requests per hour per network, and shared networks such as colleges run out quickly. The app reuses fetched profiles for 30 minutes, reads README text from `raw.githubusercontent.com` (which doesn't count against the limit), accepts an optional personal token, and can go through the Cloudflare Worker in `worker/`, falling back to a direct call if the proxy fails.

**Safe by default.** Links are limited to http, https and mailto, all user text is escaped in generated pages, API keys are held in memory only, and the AI can only reorder and reword what is already in the resume: anything it invents is discarded.

**Accessibility.** Visible keyboard focus, labelled form fields, named icon buttons, a skip link, 44px tap targets on touch devices, and reduced-motion support.

## Privacy

- Resume data and the light/dark choice stay in the browser's localStorage and are never uploaded
- The page contacts GitHub's API to read public profile data, and Google Fonts to load fonts
- A pasted Anthropic API key is used only to send the user's text to Anthropic, and a pasted GitHub token is sent only to GitHub. Neither is saved

## Project structure

```
src/
  App.tsx              app state, import flow, autosave
  components/          landing page, header, editor sections, live preview
    kokonutui/         Kokonut UI components (dot field, buttons, switch, save pill)
    ui/                shadcn/ui button used by the Kokonut components
  lib/                 GitHub import, README parsing, resume and portfolio
                       generators, checks, job tailoring, storage
  test/                shared test fixtures
  *.test.ts(x)         unit and component tests
worker/                optional Cloudflare Worker proxy for GitHub's API
.github/workflows/     CI (type check, tests, build) and Pages deployment
```

## Tests

47 automated tests cover the GitHub import (caching, rate limits and the proxy fallback), README parsing, link and text safety, every theme option, autosave and its status pill, the press-and-hold reset, accessibility labels, project reordering, the checks panel, downloads, and the job-tailoring flow. They run on every push, together with the type check and a production build.

## License

MIT. See `LICENSE`.
