#!/usr/bin/env python3
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate import page, write

def build_about():
    body = """
    <section class="panel">
      <h2>👤 About Me</h2>
      <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;">
        <div class="thumb" style="width:140px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:#000;color:#0f0;">[pixel avatar]</div>
        <div>
          <p>Hey, I'm <strong>Pixel</strong> (yes, that's the handle I've used since IRC was cool). I'm a software developer by day and a professional hoarder of obsolete hardware by night.</p>
          <p>I built my first website in 2001 using Notepad and a copy of "HTML for Dummies" I got from the library. This site is my attempt to relive that magic — no build tools, no npm install, just files and folders like the good old days.</p>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>🕹️ Interests</h2>
      <ul>
        <li>Retro computing &amp; vintage hardware collecting</li>
        <li>Pixel art &amp; demoscene culture</li>
        <li>Chiptune &amp; tracker music</li>
        <li>BBS history and dial-up nostalgia</li>
        <li>Programming (JS, C, a little bit of assembly for fun/pain)</li>
        <li>Anime from the 90s and early 2000s</li>
      </ul>
    </section>

    <section class="panel">
      <h2>📜 Bio Timeline</h2>
      <div class="terminal-box">
<span class="prompt">1998</span> — Got my first computer, a hand-me-down 486.<br>
<span class="prompt">2001</span> — Built my first GeoCities page. It had a MIDI file and neon text.<br>
<span class="prompt">2006</span> — Learned to program in QBasic, then C.<br>
<span class="prompt">2014</span> — Started my career as a web developer.<br>
<span class="prompt">2026</span> — Built RetroCity, this very site, because nostalgia never dies.
      </div>
    </section>

    <section class="panel">
      <h2>🎓 Skills</h2>
      <div class="grid grid-4">
        <div class="card"><h3>JavaScript</h3><span class="status-badge status-active">EXPERT</span></div>
        <div class="card"><h3>HTML/CSS</h3><span class="status-badge status-active">EXPERT</span></div>
        <div class="card"><h3>Pixel Art</h3><span class="status-badge status-wip">HOBBYIST</span></div>
        <div class="card"><h3>Assembly</h3><span class="status-badge status-wip">LEARNING</span></div>
      </div>
    </section>

    <section class="panel">
      <h2>📌 Quick Facts &amp; Elsewhere</h2>
      <div class="grid grid-2">
        <div class="win98-window">
          <div class="win-titlebar"><span>Quick Facts</span></div>
          <div class="win-body">
            <ul>
              <li>Location: Somewhere with good internet, finally</li>
              <li>Pronouns: they/them</li>
              <li>Favorite OS: whichever one is oldest in the room</li>
              <li>Currently: sipping virtual coffee ☕</li>
            </ul>
          </div>
        </div>
        <div class="win98-window">
          <div class="win-titlebar"><span>Elsewhere</span></div>
          <div class="win-body">
            <ul>
              <li><a href="mailto:pixel@retrocity.example">Email</a></li>
              <li><a href="https://github.com" target="_blank" rel="noopener me">GitHub</a></li>
              <li><a href="rss.xml">RSS Feed</a></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
    """
    write("about.html", page("About Me", "About Pixel — programmer, pixel artist, retro computing enthusiast.", "about.html", body, breadcrumb="» About Me", quote_index=1))

if __name__ == "__main__":
    build_about()
    print("About built.")
