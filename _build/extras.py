#!/usr/bin/env python3
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate import page, write

def build_changelog():
    entries = [
        ("v1.0.0", "Initial launch."),
    ]
    rows = "\n".join(f"<h3>{v}</h3><p>{n}</p>" for v,n in entries)
    body = f"""<section class="panel"><h2>📜 Changelog</h2>{rows}<p style="opacity:0.75;font-size:12px;">Add new entries here each time you update the site.</p></section>"""
    write("pages/changelog.html", page("Changelog", "Version history of RetroCity.", "pages/changelog.html", body, root="../", breadcrumb='» <a href="../index.html">Home</a> » Changelog'))

def build_license():
    body = """
    <section class="panel">
      <h2>📄 License</h2>
      <p>All original code (HTML/CSS/JS) on this site is released under the <strong>MIT License</strong> — do whatever you want, just don't blame me.</p>
      <p>Pixel art and written content are © Pixel, available under <strong>CC BY 4.0</strong> unless noted otherwise. Attribution appreciated, not required.</p>
      <div class="terminal-box">
MIT License

Copyright (c) 2026 Pixel

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files, to deal in the
Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software.
      </div>
    </section>
    """
    write("pages/license.html", page("License", "License information for RetroCity's code and content.", "pages/license.html", body, root="../", breadcrumb='» <a href="../index.html">Home</a> » License'))

def build_privacy():
    body = """
    <section class="panel">
      <h2>🔒 Privacy Policy</h2>
      <p>This site doesn't use tracking scripts, analytics beacons, or third-party ad networks.</p>
      <ul>
        <li>The visitor counter uses <code>localStorage</code>/<code>sessionStorage</code> — data never leaves your browser.</li>
        <li>The guestbook demo stores entries only in your own browser's <code>localStorage</code>.</li>
        <li>No cookies are set by this site.</li>
        <li>If you deploy your own copy with a real backend/form service, update this page accordingly.</li>
      </ul>
    </section>
    """
    write("pages/privacy.html", page("Privacy Policy", "Privacy policy for RetroCity.", "pages/privacy.html", body, root="../", breadcrumb='» <a href="../index.html">Home</a> » Privacy'))

if __name__ == "__main__":
    build_changelog()
    build_license()
    build_privacy()
    print("Extras built.")
