# CommitCV

Build a clean, one-page, ATS-friendly resume from your GitHub profile. Enter a username, review the draft, add your experience and education, then print it to PDF or download it as HTML.

Everything runs in your browser. There is no server and no account.

> Not affiliated with or endorsed by GitHub.

## Icon and share image

`icon.svg` is the logo, with PNG and `.ico` versions for browsers and phones. `og-image.png` (1200x630) is a link-preview picture. Once your site is live, add this to the `<head>` of `index.html` with your real address so it shows when the link is shared:

```html
<meta property="og:image" content="https://<your-username>.github.io/<repo-name>/og-image.png">
```

## Features

- Landing screen: enter a GitHub username and get a drafted resume, no account needed
- Pulls your public repos and profile, finds your top languages, and drafts a summary, skills and project descriptions
- Three single-column themes (Modern, Classic, Compact) with clickable previews, five accent colors, US Letter or A4
- Optional profile photo (GitHub photo or your own upload), off by default
- Show/hide and reorder projects
- Resume checks that flag missing sections, bad links, and pages that run long
- Collapsible editor sections with one-line summaries
- Autosave in your browser, plus Save data / Load data backup files
- Optional AI-written wording using your own Anthropic API key
- Works on phones (Edit and Preview tabs)

## Use it

Open `index.html` in a browser, or visit the hosted page.

For a PDF, use **Print / Save as PDF** on a desktop browser and choose "Save as PDF". On a phone, use **Download resume (.html)**, open the file, and print from there.

## Privacy

- Your resume data stays in your browser (localStorage) and is never uploaded anywhere.
- The page contacts GitHub's API to read public profile data, and Google Fonts to load a font.
- If you paste an Anthropic API key, your text is sent to Anthropic to generate wording. The key is kept only in the open tab and never saved.
- A GitHub token, if you paste one, is sent only to GitHub and never saved.

## Deploy on GitHub Pages

1. Create a repository and upload `index.html` (and the other files).
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute your site is live at `https://<your-username>.github.io/<repo-name>/`.

## Handling GitHub rate limits

GitHub allows 60 unauthenticated API requests per hour per network, and each analysis uses 2. Shared networks (colleges, offices) run out quickly. Three layers help:

1. **Built in:** results are reused for 30 minutes, so re-analyzing the same user costs nothing.
2. **Per visitor:** anyone can paste a free GitHub token (no permissions needed) to get 5,000 requests per hour.
3. **For everyone, via a proxy:** deploy the Cloudflare Worker in `worker/` so all visitors share your token's 5,000 per hour.

### Set up the proxy

1. Create a GitHub fine-grained personal access token with **no permissions** (public data only).
2. Install Wrangler and sign in: `npm install -g wrangler` then `wrangler login`.
3. From the `worker/` folder:
   ```
   wrangler deploy
   wrangler secret put GITHUB_TOKEN
   ```
   Paste your token when prompted. Wrangler prints your worker URL.
4. In `index.html`, set `const GITHUB_PROXY = 'https://your-worker.your-subdomain.workers.dev';`
5. In `worker/wrangler.toml`, set `ALLOWED_ORIGIN` to your site's origin (for example `https://yourname.github.io`) and run `wrangler deploy` again.

If the proxy is down or rate limited, the page falls back to calling GitHub directly. The proxy only forwards `/users/<name>` and `/users/<name>/repos`. Caching in the worker only takes effect on a custom domain; the token alone gives the higher limit.

## Notes on ATS-friendly design

All themes are single-column with real text and standard section headings. There are no icons, tables, skill bars or sidebars, because applicant tracking systems often misread them.

## License

MIT. See `LICENSE` and replace `<your name>` with yours.
