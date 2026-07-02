/**
 * routes/public-content.js — Public, unauthenticated, read-only rendering
 * of database-backed content (blog index/posts) so that posts created in
 * the admin CMS actually appear on the live site. Registered BEFORE the
 * static file middleware in app.js so these routes take precedence over
 * any same-named static files.
 */
const express = require("express");
const router = express.Router();
const db = require("../db");
const { renderPublicPage, esc } = require("../lib/publicPage");

function getPublishedPosts() {
  return db.prepare("SELECT * FROM posts WHERE status = 'published' ORDER BY updated_at DESC").all();
}

router.get(["/blog/index.html", "/blog/", "/blog"], (req, res) => {
  const posts = getPublishedPosts();
  const cards = posts.length
    ? posts
        .map(
          (p) => `
    <article class="card">
      <h3><a href="posts/${esc(p.slug)}.html">${esc(p.title)}</a></h3>
      <p style="font-family:var(--font-mono);font-size:12px;">📅 ${esc(new Date(p.updated_at).toDateString())}${p.category ? " · " + esc(p.category) : ""}</p>
      <p>${esc(p.excerpt || "")}</p>
      <p><a href="posts/${esc(p.slug)}.html">Read more →</a></p>
    </article>`
        )
        .join("\n")
    : `<div class="panel" style="text-align:center;"><p>No posts published yet — check back soon!</p></div>`;

  const body = `
    <section class="panel">
      <h2>📝 Blog</h2>
      <p>Thoughts on retro computing, programming, and internet nostalgia.</p>
      <div class="grid grid-2">
      ${cards}
      </div>
    </section>`;

  res.send(
    renderPublicPage({
      title: "Blog",
      description: "Pixel's blog on retro computing, programming, and internet nostalgia.",
      current: "blog/index.html",
      root: "../",
      bodyHtml: body,
      breadcrumb: "» Blog",
    })
  );
});

router.get("/blog/posts/:slug.html", (req, res) => {
  const post = db
    .prepare("SELECT * FROM posts WHERE slug = ? AND status = 'published'")
    .get(req.params.slug);

  if (!post) {
    return res.status(404).sendFile(require("path").resolve(__dirname, "..", process.env.STATIC_SITE_DIR || "..", "404.html"));
  }

  const tags = (post.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => `<span class="blinkie">#${esc(t)}</span>`)
    .join(" ");

  const body = `
    <article class="panel">
      <h2>${esc(post.title)}</h2>
      <p style="font-family:var(--font-mono);font-size:12px;opacity:0.85;">
        📅 ${esc(new Date(post.updated_at).toDateString())}${post.category ? " · 🗂️ " + esc(post.category) : ""}
      </p>
      <div>${tags}</div>
      <hr class="pixel-divider">
      ${post.body_html}
      <hr class="pixel-divider">
      <p><a href="../index.html">← Back to Blog</a></p>
    </article>`;

  res.send(
    renderPublicPage({
      title: post.title,
      description: post.excerpt || post.title,
      current: `blog/posts/${post.slug}.html`,
      root: "../../",
      bodyHtml: body,
      breadcrumb: `» <a href="../index.html">Blog</a> » ${esc(post.title)}`,
    })
  );
});

// Small JSON API the homepage widget uses to show the latest published post (no fake/dummy content).
router.get("/api/posts/latest", (req, res) => {
  const post = db.prepare("SELECT title, slug, excerpt, updated_at FROM posts WHERE status = 'published' ORDER BY updated_at DESC LIMIT 1").get();
  res.json(post || null);
});

module.exports = router;
