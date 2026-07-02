const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const db = require("../db");
const { requireRole } = require("../middleware");
const { logEvent } = require("../lib/auth");

const SITE_URL = process.env.SITE_URL || "https://retrocity.example";
const STATIC_DIR = path.resolve(__dirname, "..", process.env.STATIC_SITE_DIR || "..");

function getPublishedPosts() {
  return db.prepare("SELECT * FROM posts WHERE status = 'published' ORDER BY updated_at DESC").all();
}

function buildSitemap() {
  const staticPages = [
    "index.html","about.html","blog/index.html","projects.html","gallery.html",
    "guestbook.html","links.html","downloads.html","now.html","uses.html",
    "faq.html","contact.html","sitemap.html",
  ];
  const posts = getPublishedPosts();
  const urls = [
    ...staticPages.map((p) => `  <url><loc>${SITE_URL}/${p}</loc></url>`),
    ...posts.map((p) => `  <url><loc>${SITE_URL}/blog/posts/${p.slug}.html</loc></url>`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  fs.writeFileSync(path.join(STATIC_DIR, "sitemap.xml"), xml);
  return urls.length;
}

function buildRss() {
  const posts = getPublishedPosts().slice(0, 20);
  const items = posts
    .map(
      (p) => `  <item>
    <title>${escapeXml(p.title)}</title>
    <link>${SITE_URL}/blog/posts/${p.slug}.html</link>
    <guid>${SITE_URL}/blog/posts/${p.slug}.html</guid>
    <pubDate>${new Date(p.updated_at).toUTCString()}</pubDate>
    <description>${escapeXml(p.excerpt || "")}</description>
  </item>`
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n  <title>RetroCity Blog</title>\n  <link>${SITE_URL}/blog/index.html</link>\n  <description>Thoughts on retro computing, programming, and internet nostalgia.</description>\n${items}\n</channel></rss>\n`;
  fs.writeFileSync(path.join(STATIC_DIR, "rss.xml"), xml);
  return posts.length;
}

function escapeXml(str) {
  return String(str).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]));
}

router.get("/", requireRole("editor"), (req, res) => {
  res.render("search-tools", { title: "Search & Feeds", active: "search", user: req.session.user, result: null });
});

router.post("/rebuild-sitemap", requireRole("editor"), (req, res) => {
  const count = buildSitemap();
  logEvent("content_edit", req.session.user.username, req.ip, `Rebuilt sitemap.xml (${count} urls)`);
  res.render("search-tools", { title: "Search & Feeds", active: "search", user: req.session.user, result: `sitemap.xml regenerated with ${count} URLs.` });
});

router.post("/rebuild-rss", requireRole("editor"), (req, res) => {
  const count = buildRss();
  logEvent("content_edit", req.session.user.username, req.ip, `Rebuilt rss.xml (${count} items)`);
  res.render("search-tools", { title: "Search & Feeds", active: "search", user: req.session.user, result: `rss.xml regenerated with ${count} items.` });
});

module.exports = router;
