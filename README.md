# RetroCity — Handcrafted Retro Personal Homepage

A GeoCities × Neocities × Windows-98 flavored personal website, built with
**plain HTML5, CSS3, and vanilla JavaScript** — zero frameworks, zero build
step required to run it.

## ✨ Features

- 6 switchable themes (CRT, Windows 98, Space, Cyberpunk, Forest, Ocean) — persisted in `localStorage`
- Animated marquee banner, blinkies, 88×31 button wall, pixel dividers
- Fake Windows 98 windows & terminal boxes as reusable UI components
- Working (demo) guestbook backed by `localStorage`, with a honeypot spam trap
- Visitor counter (total + today) via `localStorage`/`sessionStorage`
- Live clock + calendar widget
- Konami code easter egg (↑↑↓↓←→←→BA)
- Splash/intro screen with "Enter Site" gate (remembered after first visit)
- Accessible: skip link, keyboard-navigable nav & lightbox, semantic HTML,
  `prefers-reduced-motion` respected, focus-visible outlines, alt text
- Blog with 3 sample posts (categories, tags, read time, word count, prev/next nav)
- RSS feed (`rss.xml`), XML sitemap (`sitemap.xml`), `robots.txt`
- Sound toggle for background music — **never autoplays**
- Fully responsive, mobile nav toggle, "Back to top" button, "Random Page" button
- Custom 404 page (fake BSOD easter egg)

## 📁 Folder Structure

```
retro-site/
├── index.html              Homepage (portal-style layout)
├── about.html, projects.html, gallery.html, guestbook.html,
│   links.html, downloads.html, contact.html, now.html, uses.html,
│   faq.html, sitemap.html, 404.html
├── blog/
│   ├── index.html
│   └── posts/post-01.html, post-02.html, post-03.html
├── pages/
│   ├── changelog.html, license.html, privacy.html
├── css/
│   ├── base.css             Shared structural + component styles
│   └── themes/               One file per theme (crt, win98, space, cyberpunk, forest, ocean)
├── js/main.js               All interactivity (no dependencies)
├── images/{gifs,pixel-art,icons,screenshots,buttons}/
├── fonts/, music/, downloads/
├── rss.xml, sitemap.xml, robots.txt
└── _build/                  OPTIONAL dev-time Python page generator
    ├── generate.py           Shared header/nav/footer template
    ├── pages.py, blog.py, extras.py   Content for each generated page
```

> The `_build/` scripts are a **development convenience only** — they exist
> so that changing the shared nav/footer doesn't require hand-editing 25
> files. The **shipped output is 100% static HTML/CSS/JS**; you can delete
> `_build/` entirely and the site still works exactly the same. To hand-edit
> a page directly, just open its `.html` file — nothing will "regenerate"
> unless you explicitly re-run the Python scripts.

## 🎨 Customization

### Change themes / add a new theme
1. Copy `css/themes/crt.css` → `css/themes/mytheme.css`, edit the CSS custom
   properties (`--bg`, `--fg`, `--accent`, etc).
2. Add `<link rel="stylesheet" href="css/themes/mytheme.css">` to every page's
   `<head>` (or add it to `_build/generate.py`'s `THEME_LINKS` and re-run the
   build scripts).
3. Add `<option value="mytheme">My Theme</option>` to every theme `<select>`.
4. Add `"mytheme"` to the `THEMES` array in `js/main.js`.

### Add a blog post
- **By hand:** duplicate `blog/posts/post-03.html`, edit content, then add a
  matching `<article class="card">` entry to `blog/index.html` and a new
  `<item>` in `rss.xml`.
- **Via the generator:** add a new dict to the `posts` list in
  `_build/blog.py`, then run `python3 _build/blog.py`.

### Add a project
Add a new tuple to the `projects` list in `_build/pages.py`, then run
`python3 _build/pages.py` (or hand-edit `projects.html`'s card grid).

### Update the visitor counter / guestbook for production
Both currently run on `localStorage`, which means they're **per-browser
demos**, not a shared/global count. For a real deployment:
- Visitor counter → wire up a tiny serverless function (Cloudflare Worker,
  Netlify Function) backed by a KV store or simple database, or use a
  free hit-counter service.
- Guestbook → swap the `localStorage` write in `js/main.js`
  (`initGuestbookForm`) for a `fetch()` POST to your own API or a form
  backend (e.g. Formspree, Netlify Forms), then render entries server-side
  or via a GET endpoint.

## ♿ Accessibility Notes

- All interactive controls are reachable by keyboard (Tab/Enter/Space/Escape)
- `prefers-reduced-motion` disables marquee scroll, CRT flicker, and smooth
  scrolling
- Color contrast was chosen to meet WCAG AA within each theme's dark palette
- Every `<img>` placeholder documents where real `alt` text belongs — replace
  `[screenshot]`-style placeholders with real images + descriptive alt text
- Skip-to-content link at the very top of every page

## ⚡ Performance Notes

- Zero JS dependencies — `js/main.js` is a single ~9KB file
- CSS is split into a shared `base.css` + one small file per theme (only the
  active theme's variables apply; consider deleting unused theme `<link>`
  tags per page if you only need one theme)
- Use real optimized/responsive images (`<img loading="lazy">`) once you
  replace the `[screenshot]` placeholders with actual artwork
- No web fonts are required — the type stack uses system fonts
  (Verdana/Tahoma/Courier New/Lucida Console) for instant text rendering

## 🚀 Deployment

This is a static site — drop the `retro-site/` folder onto any static host:

- **GitHub Pages:** push to a repo, enable Pages on the `main` branch
  (root), add an empty `.nojekyll` file (included) so files starting with
  `_` (like `_build/`) aren't ignored oddly by Jekyll.
- **Netlify / Cloudflare Pages / Vercel:** drag-and-drop the folder or
  connect the repo — no build command needed (or set it to `echo "no build"`
  since there's nothing to compile for the shipped site).
- **Self-hosted:** serve the folder with any static file server (nginx,
  Caddy, `python3 -m http.server`, etc).

Before going live, update:
- All `https://retrocity.example/...` URLs in `rss.xml`, `sitemap.xml`,
  `robots.txt`, and `<link rel="canonical">` tags to your real domain
- `mailto:pixel@retrocity.example` links to your real email
- Replace placeholder social links (GitHub, etc.)

## 🥚 Easter Eggs

- Konami code (↑ ↑ ↓ ↓ ← → ← → B A) anywhere on the site
- Visit `404.html` directly for a fake Blue-Screen-of-Death
- "Random Page" button in the nav jumps to a random page on the site
