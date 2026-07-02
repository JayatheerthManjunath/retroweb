/**
 * lib/publicPage.js — renders public-facing pages (blog index/post) using
 * the SAME retro chrome (header/nav/sidebar/footer) as the static HTML
 * pages, so dynamically-rendered routes are visually identical to the rest
 * of the site. Mirrors the structure produced by _build/generate.py.
 */
const NAV_ITEMS = [
  ["index.html", "Home"],
  ["about.html", "About Me"],
  ["blog/index.html", "Blog"],
  ["projects.html", "Projects"],
  ["gallery.html", "Gallery"],
  ["guestbook.html", "Guestbook"],
  ["links.html", "Links"],
  ["downloads.html", "Downloads"],
  ["now.html", "Now"],
  ["uses.html", "Uses"],
  ["faq.html", "FAQ"],
  ["contact.html", "Contact"],
  ["sitemap.html", "Site Map"],
];

const THEMES = ["crt", "win98", "space", "cyberpunk", "forest", "ocean"];

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function themeLinks(root) {
  return (
    `<link rel="stylesheet" href="${root}css/base.css">\n` +
    THEMES.map((t) => `<link rel="stylesheet" href="${root}css/themes/${t}.css">`).join("\n")
  );
}

function nav(current, root) {
  const lis = NAV_ITEMS.map(([href, label]) => {
    const attr = href === current ? ' aria-current="page"' : "";
    return `<li><a href="${root}${href}"${attr}>${label}</a></li>`;
  });
  lis.push('<li><a href="#" data-random-page>\u{1F3B2} Random Page</a></li>');
  return lis.join("\n      ");
}

function sidebar(root) {
  return `<aside>
      <div class="widget">
        <h3>\u{1F47E} Currently</h3>
        <p style="font-size:12px;opacity:0.75;">Not set yet — update this from the admin Settings page.</p>
      </div>
      <div class="widget">
        <h3>\u{1F552} Clock &amp; Calendar</h3>
        <p id="mini-clock" class="terminal-box" style="text-align:center;"></p>
        <p id="mini-calendar" style="text-align:center;font-family:var(--font-mono);font-size:12px;"></p>
      </div>
      <div class="widget">
        <h3>\u{1F4CA} Site Stats</h3>
        <table class="stat-table">
          <tr><td>Total Visitors</td><td data-visitor-counter>00000000</td></tr>
          <tr><td>Visitors Today</td><td data-visitor-today>0</td></tr>
        </table>
      </div>
      <div class="widget">
        <h3>\u{1F50A} Ambience</h3>
        <button type="button" data-sound-toggle aria-pressed="false">\u{1F507} Music: OFF</button>
        <audio id="bg-midi" loop preload="none">
          <source src="${root}music/chiptune-loop.mp3" type="audio/mpeg">
        </audio>
        <p style="font-size:11px;opacity:0.75;">Never autoplays. You're in control, friend.</p>
      </div>
      <div class="widget">
        <h3>\u{1F517} Webring</h3>
        <p style="font-size:12px;">Part of the <strong>Retro Web Ring</strong></p>
        <div style="display:flex;justify-content:space-between;font-size:12px;">
          <a href="${root}links.html">« Prev</a>
          <a href="${root}links.html">Random</a>
          <a href="${root}links.html">Next »</a>
        </div>
      </div>
    </aside>`;
}

function renderPublicPage({ title, description, current, root = "", bodyHtml, breadcrumb = null }) {
  const crumb = breadcrumb ? `<p class="breadcrumbs"><a href="${root}index.html">Home</a> ${breadcrumb}</p>` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)} ~ RetroCity</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="${root}images/icons/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="RetroCity Blog RSS" href="${root}rss.xml">
${themeLinks(root)}
</head>
<body data-theme="crt" class="crt-on">
<a href="#main-content" class="skip-link">Skip to main content</a>
<div class="top-banner"><marquee behavior="scroll" direction="left" scrollamount="4">⚡ RETROCITY.NEOCITIES ⚡ HANDCRAFTED SINCE FOREVER ⚡ SIGN THE GUESTBOOK ⚡</marquee></div>
<div class="page-wrap">
  <header class="site-header">
    <h1 class="site-logo"><a href="${root}index.html" style="color:inherit;text-decoration:none;">RetroCity</a><small data-splash-text></small></h1>
    <label style="font-family:var(--font-mono);font-size:12px;">Theme:
      <select data-theme-picker aria-label="Choose site theme">
        <option value="crt">CRT Terminal</option><option value="win98">Windows 98</option>
        <option value="space">Space</option><option value="cyberpunk">Cyberpunk</option>
        <option value="forest">Forest</option><option value="ocean">Ocean</option>
      </select>
    </label>
  </header>
  <nav class="main-nav" aria-label="Primary">
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="primary-menu">☰ MENU</button>
    <ul id="primary-menu">
      ${nav(current, root)}
    </ul>
  </nav>
  ${crumb}
  <main id="main-content" class="layout-2col">
  <div>
  ${bodyHtml}
  </div>
  ${sidebar(root)}
  </main>
  <footer class="site-footer">
    <div>© <span data-build-year>2026</span> Pixel. Built with HTML, CSS &amp; JS — no frameworks harmed.</div>
    <div class="footer-links"><a href="${root}rss.xml">RSS</a> <a href="${root}sitemap.html">Site Map</a> <a href="${root}pages/license.html">License</a> <a href="${root}pages/privacy.html">Privacy</a> <a href="${root}contact.html">Contact</a></div>
  </footer>
</div>
<a href="#main-content" class="back-to-top">↑ TOP</a>
<script src="${root}js/main.js"></script>
</body>
</html>
`;
}

module.exports = { renderPublicPage, esc };
