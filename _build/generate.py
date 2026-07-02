#!/usr/bin/env python3
"""
generate.py — Dev-time static site assembler for RetroCity.
Purely a build convenience; OUTPUT is plain hand-editable HTML/CSS/JS
with zero client-side frameworks or runtime dependencies.
Run: python3 generate.py
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

NAV_ITEMS = [
    ("index.html", "Home"),
    ("about.html", "About Me"),
    ("blog/index.html", "Blog"),
    ("projects.html", "Projects"),
    ("gallery.html", "Gallery"),
    ("guestbook.html", "Guestbook"),
    ("links.html", "Links"),
    ("downloads.html", "Downloads"),
    ("now.html", "Now"),
    ("uses.html", "Uses"),
    ("faq.html", "FAQ"),
    ("contact.html", "Contact"),
    ("sitemap.html", "Site Map"),
]

THEME_LINKS = "\n".join(
    f'<link rel="stylesheet" href="{{root}}css/themes/{t}.css">'
    for t in ["crt", "win98", "space", "cyberpunk", "forest", "ocean"]
)

QUOTES = [
    ('"The Internet? Is that thing still around?"', "Homer Simpson"),
    ('"Information wants to be free."', "Stewart Brand"),
    ('"640K ought to be enough for anybody."', "attributed to Bill Gates (disputed)"),
    ('"The best way to predict the future is to invent it."', "Alan Kay"),
]

def make_nav(current, root=""):
    lis = []
    cur = current.replace("\\", "/")
    for href, label in NAV_ITEMS:
        is_current = (href == cur)
        attr = ' aria-current="page"' if is_current else ""
        lis.append(f'<li><a href="{root}{href}"{attr}>{label}</a></li>')
    lis.append('<li><a href="#" data-random-page>\U0001F3B2 Random Page</a></li>')
    return "\n      ".join(lis)

def make_sidebar(root="", quote_index=0):
    q, author = QUOTES[quote_index % len(QUOTES)]
    return f"""<aside>
      <div class="widget">
        <h3>\U0001F47E Currently</h3>
        <p style="font-size:12px;opacity:0.75;">Not set yet — edit this widget (or wire it to Settings) to share what you're up to.</p>
      </div>

      <div class="widget">
        <h3>\U0001F552 Clock &amp; Calendar</h3>
        <p id="mini-clock" class="terminal-box" style="text-align:center;"></p>
        <p id="mini-calendar" style="text-align:center;font-family:var(--font-mono);font-size:12px;"></p>
      </div>

      <div class="widget">
        <h3>\U0001F4CA Site Stats</h3>
        <table class="stat-table">
          <tr><td>Total Visitors</td><td data-visitor-counter>00000000</td></tr>
          <tr><td>Visitors Today</td><td data-visitor-today>0</td></tr>
        </table>
        <p style="font-size:10px;opacity:0.65;margin-top:4px;">Demo counter (per-browser). Wire to a server-side counter before launch for real site-wide stats.</p>
      </div>

      <div class="widget">
        <h3>\U0001F50A Ambience</h3>
        <button type="button" data-sound-toggle aria-pressed="false">\U0001F507 Music: OFF</button>
        <audio id="bg-midi" loop preload="none">
          <source src="{root}music/chiptune-loop.mp3" type="audio/mpeg">
        </audio>
        <p style="font-size:11px;opacity:0.75;">Never autoplays. You're in control, friend.</p>
      </div>

      <div class="widget">
        <h3>\U0001F4AC Random Quote</h3>
        <blockquote style="margin:0;font-style:italic;">{q} — {author}</blockquote>
      </div>

      <div class="widget">
        <h3>\U0001F517 Webring</h3>
        <p style="font-size:12px;">Part of the <strong>Retro Web Ring</strong></p>
        <div style="display:flex;justify-content:space-between;font-size:12px;">
          <a href="{root}links.html">« Prev</a>
          <a href="{root}links.html">Random</a>
          <a href="{root}links.html">Next »</a>
        </div>
      </div>

      <div class="widget">
        <h3>\U0001F3C6 Awards</h3>
        <div class="button-wall">
          <div class="btn88" style="background:#000080;">Cool Site<br>1999</div>
          <div class="btn88" style="background:#800080;">Web Award<br>★★★★★</div>
        </div>
      </div>
    </aside>"""

def page(title, description, current, body, root="", breadcrumb=None, extra_head="",
         sidebar=True, quote_index=0, splash=False):
    theme_links = f'<link rel="stylesheet" href="{root}css/base.css">\n' + THEME_LINKS.format(root=root)
    crumb = ""
    if breadcrumb:
        crumb = f'<p class="breadcrumbs"><a href="{root}index.html">Home</a> {breadcrumb}</p>'
    nav = make_nav(current, root)

    if sidebar:
        main_open = '<main id="main-content" class="layout-2col">\n  <div>'
        main_close = f'</div>\n  {make_sidebar(root, quote_index)}\n  </main>'
    else:
        main_open = '<main id="main-content">'
        main_close = '</main>'

    splash_html = ""
    if splash:
        splash_html = f"""<div id="splash-overlay">
  <div class="splash-title">★ WELCOME TO RETROCITY ★</div>
  <pre style="color:#0f0;font-size:11px;line-height:1.1;">
  ____      _             ____ _ _
 |  _ \\ ___| |_ _ __ ___ / ___(_) |_ _   _
 | |_) / _ \\ __| '__/ _ \\ |   | | __| | | |
 |  _ <  __/ |_| | | (_) | |__| | |_| |_| |
 |_| \\_\\___|\\__|_|  \\___/\\____|_|\\__|\\__, |
                                       |___/
  </pre>
  <p>loading personal homepage... please enable JavaScript &amp; nostalgia</p>
  <button type="button" data-enter-site>&gt;&gt; ENTER SITE &lt;&lt;</button>
  <p style="font-size:11px;opacity:0.7;">(best viewed 800x600 — but responsive anyway, we're not monsters)</p>
</div>
"""

    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title} ~ RetroCity</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="#0a0a2a">
<link rel="icon" href="{root}images/icons/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="RetroCity Blog RSS" href="{root}rss.xml">
<link rel="canonical" href="https://retrocity.example/{current}">
{theme_links}
{extra_head}</head>
<body data-theme="crt" class="crt-on">
{splash_html}<a href="#main-content" class="skip-link">Skip to main content</a>
<div class="top-banner"><marquee behavior="scroll" direction="left" scrollamount="4">⚡ RETROCITY.NEOCITIES ⚡ HANDCRAFTED SINCE FOREVER ⚡ SIGN THE GUESTBOOK ⚡ NOW WITH 6 SELECTABLE THEMES ⚡</marquee></div>
<div class="page-wrap">
  <header class="site-header">
    <div>
      <h1 class="site-logo"><a href="{root}index.html" style="color:inherit;text-decoration:none;">RetroCity</a><small data-splash-text></small></h1>
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
      <span class="under-construction-badge"><span class="gif-box" aria-hidden="true"></span> PAGE ALWAYS UNDER CONSTRUCTION</span>
      <label style="font-family:var(--font-mono);font-size:12px;">
        Theme:
        <select data-theme-picker aria-label="Choose site theme">
          <option value="crt">CRT Terminal</option>
          <option value="win98">Windows 98</option>
          <option value="space">Space</option>
          <option value="cyberpunk">Cyberpunk</option>
          <option value="forest">Forest</option>
          <option value="ocean">Ocean</option>
        </select>
      </label>
    </div>
  </header>
  <nav class="main-nav" aria-label="Primary">
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="primary-menu">☰ MENU</button>
    <ul id="primary-menu">
      {nav}
    </ul>
  </nav>
  {crumb}
  {main_open}
  {body}
  {main_close}
  <footer class="site-footer">
    <div>© <span data-build-year>2026</span> Pixel. Built with HTML, CSS &amp; JS — no frameworks harmed.</div>
    <div class="footer-links"><a href="{root}rss.xml">RSS</a> <a href="{root}sitemap.html">Site Map</a> <a href="{root}pages/license.html">License</a> <a href="{root}pages/privacy.html">Privacy</a> <a href="{root}contact.html">Contact</a></div>
  </footer>
</div>
<a href="#main-content" class="back-to-top">↑ TOP</a>
<script src="{root}js/main.js"></script>
</body>
</html>
"""

def write(path, content):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(content)
    print("wrote", path)

if __name__ == "__main__":
    print("generate.py loaded — import page-specific builders to use.")
