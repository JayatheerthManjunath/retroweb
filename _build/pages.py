#!/usr/bin/env python3
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate import page, write

# ---------------------------------------------------------------- PROJECTS
projects = []

def project_card(p):
    name, desc, status, cls, tech, timeline, link = p
    return f"""<div class="card">
      <div class="thumb" style="display:flex;align-items:center;justify-content:center;color:#0f0;">[screenshot]</div>
      <h3>{name}</h3>
      <p>{desc}</p>
      <p style="font-size:12px;"><strong>Tech:</strong> {tech}<br><strong>Timeline:</strong> {timeline}</p>
      <span class="status-badge status-{cls}">{status}</span>
      <p><a href="{link}">→ View details</a></p>
    </div>"""

def build_projects():
    cards = "\n".join(project_card(p) for p in projects) if projects else '<div class="panel" style="text-align:center;grid-column:1/-1;"><p>No projects published yet — check back soon!</p></div>'
    body = f"""
    <section class="panel">
      <h2>🛠️ Projects</h2>
      <p>A mix of finished builds, works-in-progress, and lovingly archived experiments. Everything here is a hobby project — built for fun, not funding.</p>
      <div class="grid grid-3">
      {cards}
      </div>
    </section>
    """
    write("projects.html", page("Projects", "Pixel's software projects: pixel editors, trackers, BBS sims, and more.", "projects.html", body, breadcrumb="» Projects"))

# ---------------------------------------------------------------- GALLERY
albums = []

def gallery_album(a):
    name, count, desc = a
    thumbs = "\n".join(
        f'<div class="thumb" style="display:flex;align-items:center;justify-content:center;color:#0f0;font-size:11px;">img {i+1}</div>'
        for i in range(min(count, 4))
    )
    return f"""<div class="card">
      <h3>{name}</h3>
      <p>{desc}</p>
      <div class="grid grid-4" style="gap:6px;">{thumbs}</div>
      <p style="font-size:12px;">{count} images total</p>
    </div>"""

def build_gallery():
    albums_html = "\n".join(gallery_album(a) for a in albums) if albums else '<div class="panel" style="text-align:center;grid-column:1/-1;"><p>No albums published yet — check back soon!</p></div>'
    body = f"""
    <section class="panel">
      <h2>🖼️ Gallery</h2>
      <p>Pixel art, screenshots, and hardware photos, organized into albums.</p>
      <div class="grid grid-2">
      {albums_html}
      </div>
    </section>
    <section class="panel">
      <h2>🎨 Lightbox Demo</h2>
      <div id="lightbox-demo" class="thumb" style="max-width:400px;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;background:#000;color:#0f0;cursor:zoom-in;" role="button" tabindex="0" aria-label="Open image in lightbox">[ click to preview — demo ]</div>
      <div id="lightbox-overlay" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.9);z-index:2000;align-items:center;justify-content:center;" role="dialog" aria-modal="true" aria-label="Image preview">
        <button type="button" id="lightbox-close" style="position:absolute;top:20px;right:20px;">✕ Close</button>
        <div style="color:#0f0;font-family:var(--font-mono);">[ full-size image preview ]</div>
      </div>
    </section>
    <script>
    (function(){{
      var demo = document.getElementById('lightbox-demo');
      var overlay = document.getElementById('lightbox-overlay');
      var closeBtn = document.getElementById('lightbox-close');
      function open(){{ overlay.style.display='flex'; closeBtn.focus(); }}
      function close(){{ overlay.style.display='none'; demo.focus(); }}
      if(demo){{
        demo.addEventListener('click', open);
        demo.addEventListener('keydown', function(e){{ if(e.key==='Enter'||e.key===' '){{ e.preventDefault(); open(); }} }});
      }}
      if(closeBtn) closeBtn.addEventListener('click', close);
      document.addEventListener('keydown', function(e){{ if(e.key==='Escape') close(); }});
    }})();
    </script>
    """
    write("gallery.html", page("Gallery", "Pixel art, screenshots, and vintage hardware photo gallery.", "gallery.html", body, breadcrumb="» Gallery"))

# ---------------------------------------------------------------- GUESTBOOK
def build_guestbook():
    body = """
    <section class="panel">
      <h2>📖 Guestbook</h2>
      <p>Leave a message! This is a demo guestbook — entries you submit are saved locally in your browser (not sent anywhere), so you can see how it works. Wire it up to a real backend (or a form service) for a production deployment.</p>
      <form id="guestbook-form" novalidate>
        <fieldset>
          <legend>Sign the Guestbook</legend>
          <label for="gb-name">Your name</label>
          <input type="text" id="gb-name" name="name" required maxlength="60" autocomplete="name">
          <label for="gb-message">Message</label>
          <textarea id="gb-message" name="message" rows="4" required maxlength="500"></textarea>
          <!-- honeypot field, hidden from real users -->
          <div style="position:absolute;left:-9999px;" aria-hidden="true">
            <label for="gb-website2">Leave blank</label>
            <input type="text" id="gb-website2" name="website2" tabindex="-1" autocomplete="off">
          </div>
          <button type="submit">Sign Guestbook →</button>
          <p id="guestbook-status" role="status" style="font-family:var(--font-mono);font-size:13px;"></p>
        </fieldset>
      </form>
    </section>
    <section class="panel">
      <h2>💬 Messages</h2>
      <div id="guestbook-wall" aria-live="polite">
        <p style="font-family:var(--font-mono);font-size:13px;opacity:0.75;">Loading guestbook entries…</p>
      </div>
    </section>
    """
    write("guestbook.html", page("Guestbook", "Sign Pixel's retro guestbook and read messages from other visitors.", "guestbook.html", body, breadcrumb="» Guestbook"))

# ---------------------------------------------------------------- LINKS / WEBRING / BOOKMARKS
bookmarks = [
    ("Neocities", "https://neocities.org", "The modern home for handcrafted websites."),
    ("The Wayback Machine", "https://web.archive.org", "Time travel through old websites."),
    ("CSS Zen Garden", "https://csszengarden.com", "A classic showcase of CSS creativity."),
    ("Textfiles.com", "http://textfiles.com", "An archive of BBS-era text files."),
]


def build_links():
    bm = "\n".join(f'<li><a href="{u}" target="_blank" rel="noopener">{n}</a> — {d}</li>' for n,u,d in bookmarks)
    body = f"""
    <section class="panel">
      <h2>🔗 Webring</h2>
      <p>Proud member of the <strong>Retro Web Ring</strong> — a circle of handcrafted personal sites. <em>(Replace the links below with your real webring URLs once you've joined one.)</em></p>
      <div class="win98-window">
        <div class="win-titlebar"><span>webring.exe</span></div>
        <div class="win-body" style="display:flex;justify-content:space-between;align-items:center;">
          <a href="#">« Previous Site</a>
          <strong>RetroCity</strong>
          <a href="#">Random Site</a>
          <a href="#">Next Site »</a>
        </div>
      </div>
    </section>
    <section class="panel">
      <h2>📚 Bookmarks &amp; Resources</h2>
      <ol>{bm}</ol>
    </section>
    <section class="panel">
      <h2>📰 Blogroll</h2>
      <p style="opacity:0.8;">No blogs added yet — edit <code>links.html</code> (or <code>_build/pages.py</code>) to add sites you follow.</p>
    </section>
    """
    write("links.html", page("Links, Bookmarks &amp; Webring", "Curated bookmarks, blogroll, and webring for retro computing and IndieWeb fans.", "links.html", body, breadcrumb="» Links"))

# ---------------------------------------------------------------- DOWNLOADS
downloads = []

def download_row(d):
    name, desc, size = d
    return f"""<div class="card">
      <h3>💾 {name}</h3>
      <p>{desc}</p>
      <p style="font-size:12px;">{size}</p>
      <a class="btn" href="#" download>⬇ Download</a>
    </div>"""

def build_downloads():
    cards = "\n".join(download_row(d) for d in downloads) if downloads else '<div class="panel" style="text-align:center;grid-column:1/-1;"><p>No downloads available yet — check back soon!</p></div>'
    body = f"""
    <section class="panel">
      <h2>💾 Downloads</h2>
      <p>Free stuff! Wallpapers, icons, fonts, templates, and more.</p>
      <div class="grid grid-3">{cards}</div>
    </section>
    """
    write("downloads.html", page("Downloads", "Free wallpapers, icon packs, fonts, and templates from RetroCity.", "downloads.html", body, breadcrumb="» Downloads"))

# ---------------------------------------------------------------- CONTACT
def build_contact():
    body = """
    <section class="panel">
      <h2>✉️ Contact</h2>
      <p>Drop me a line! I read every message (eventually — I'm one person with a day job).</p>
      <div class="grid grid-2">
        <div class="win98-window">
          <div class="win-titlebar"><span>Contact Info</span></div>
          <div class="win-body">
            <p>📧 <a href="mailto:pixel@retrocity.example">pixel@retrocity.example</a></p>
            <p>💻 <a href="https://github.com" target="_blank" rel="noopener me">github.com/pixel</a></p>
            <p>📡 <a href="rss.xml">RSS Feed</a></p>
            <a class="btn88" style="background:#c00;" href="mailto:pixel@retrocity.example">✉ EMAIL ME</a>
          </div>
        </div>
        <form id="contact-form" novalidate>
          <fieldset>
            <legend>Send a Message</legend>
            <label for="c-name">Name</label>
            <input type="text" id="c-name" name="name" required>
            <label for="c-email">Email</label>
            <input type="email" id="c-email" name="email" required>
            <label for="c-message">Message</label>
            <textarea id="c-message" name="message" rows="5" required></textarea>
            <button type="submit">Send →</button>
            <p style="font-size:11px;opacity:0.75;">Demo form — wire this up to your email/form backend of choice.</p>
          </fieldset>
        </form>
      </div>
    </section>
    """
    write("contact.html", page("Contact", "Get in touch with Pixel via email, GitHub, or the contact form.", "contact.html", body, breadcrumb="» Contact"))

# ---------------------------------------------------------------- NOW / USES / FAQ
def build_now():
    body = """
    <section class="panel">
      <h2>📍 Now</h2>
      <p>(Inspired by the <a href="https://nownownow.com" target="_blank" rel="noopener">/now page movement</a>.) Nothing set yet — edit this page to share what you're currently focused on.</p>
    </section>
    """
    write("now.html", page("Now", "What Pixel is currently focused on.", "now.html", body, breadcrumb="» Now"))

def build_uses():
    body = """
    <section class="panel">
      <h2>🖥️ Uses</h2>
      <p>Gear and software I use daily (plus some retro gear I use for fun).</p>
      <div class="grid grid-2">
        <div class="win98-window"><div class="win-titlebar"><span>Daily Driver</span></div><div class="win-body">
          <ul><li>ThinkPad running Linux</li><li>Mechanical keyboard (blue switches, loud on purpose)</li><li>VS Code + vim keybindings</li></ul>
        </div></div>
        <div class="win98-window"><div class="win-titlebar"><span>Retro Corner</span></div><div class="win-body">
          <ul><li>1998 CRT monitor</li><li>Packard Bell 486</li><li>SoundBlaster 16</li><li>A stack of floppy disks I'll never throw away</li></ul>
        </div></div>
      </div>
    </section>
    """
    write("uses.html", page("Uses", "The hardware and software Pixel uses, old and new.", "uses.html", body, breadcrumb="» Uses"))

def build_faq():
    faqs = [
        ("Why does your site look like this?", "Because I love the aesthetic, and the web used to have so much personality. Fight me."),
        ("Is this site actually fast?", "Yes! No frameworks, no bloat — just HTML, CSS, and a sprinkle of JS."),
        ("Can I steal your CSS?", "Please do. Check the Downloads page for a template."),
        ("Do you accept guestbook spam?", "The guestbook has a honeypot field. Nice try, bots."),
        ("Is the visitor counter real?", "It's a fun demo using localStorage. Real ones need a backend — but the vibe is real."),
    ]
    items = "\n".join(f"<h3>{q}</h3><p>{a}</p>" for q,a in faqs)
    body = f"""
    <section class="panel">
      <h2>❓ Frequently Asked Questions</h2>
      {items}
    </section>
    """
    write("faq.html", page("FAQ", "Frequently asked questions about RetroCity.", "faq.html", body, breadcrumb="» FAQ"))

# ---------------------------------------------------------------- SITEMAP / 404
def build_sitemap():
    from generate import NAV_ITEMS
    items = "\n".join(f'<li><a href="{h}">{l}</a></li>' for h,l in NAV_ITEMS)
    body = f"""
    <section class="panel">
      <h2>🗺️ Site Map</h2>
      <ul>
      {items}
        <li><a href="pages/changelog.html">Changelog</a></li>
        <li><a href="pages/license.html">License</a></li>
        <li><a href="pages/privacy.html">Privacy</a></li>
        <li><a href="rss.xml">RSS Feed</a></li>
      </ul>
    </section>
    """
    write("sitemap.html", page("Site Map", "Full site map of RetroCity.", "sitemap.html", body, breadcrumb="» Site Map"))

def build_404():
    body = """
    <section class="bsod" role="alert">
A fatal exception 0E has occurred at 0028:C0011E36.
The current page cannot be found and will be terminated.

* Press any key to continue looking around _
* Press CTRL+ALT+DEL to return to the homepage

Press any key to continue...
    </section>
    <section class="panel" style="text-align:center;">
      <h2>404 — Page Not Found</h2>
      <p>Looks like this page wandered off into the void (or was never built). Let's get you back on track.</p>
      <p><a class="btn" href="index.html">← Back to Homepage</a> <button type="button" data-random-page class="btn">🎲 Random Page</button></p>
    </section>
    """
    write("404.html", page("404 Not Found", "Page not found on RetroCity.", "404.html", body, sidebar=False))

if __name__ == "__main__":
    build_projects()
    build_gallery()
    build_guestbook()
    build_links()
    build_downloads()
    build_contact()
    build_now()
    build_uses()
    build_faq()
    build_sitemap()
    build_404()
    print("Done.")
