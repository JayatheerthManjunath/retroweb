const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireRole } = require("../middleware");
const { logEvent } = require("../lib/auth");

function slugify(title) {
  return String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}
// very small, safe-by-default HTML escaper for excerpt/plaintext fields
function esc(str) {
  return String(str || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

router.get("/", requireRole("contributor"), (req, res) => {
  const filter = req.query.status;
  const rows = filter
    ? db.prepare("SELECT * FROM posts WHERE status = ? ORDER BY updated_at DESC").all(filter)
    : db.prepare("SELECT * FROM posts WHERE status != 'deleted' ORDER BY updated_at DESC").all();
  res.render("posts/list", { title: "Posts", active: "posts", user: req.session.user, posts: rows, filter: filter || "all" });
});

router.get("/new", requireRole("contributor"), (req, res) => {
  res.render("posts/edit", { title: "New Post", active: "posts", user: req.session.user, post: null });
});

router.get("/deleted", requireRole("editor"), (req, res) => {
  const rows = db.prepare("SELECT * FROM posts WHERE status = 'deleted' ORDER BY deleted_at DESC").all();
  res.render("posts/deleted", { title: "Trash", active: "posts", user: req.session.user, posts: rows });
});

router.get("/:id/edit", requireRole("contributor"), (req, res) => {
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).send("Post not found");
  res.render("posts/edit", { title: "Edit Post", active: "posts", user: req.session.user, post });
});

router.get("/:id/preview", requireRole("contributor"), (req, res) => {
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).send("Post not found");
  res.render("posts/preview", { title: "Preview: " + post.title, post });
});

router.post("/", requireRole("contributor"), (req, res) => {
  const { title, excerpt, body_html, category, tags, status, publish_at } = req.body;
  if (!title || !title.trim()) return res.status(400).send("Title is required.");
  let slug = slugify(title);
  const clash = db.prepare("SELECT id FROM posts WHERE slug = ?").get(slug);
  if (clash) slug = `${slug}-${Date.now().toString(36)}`;

  const finalStatus = ["draft", "scheduled", "published"].includes(status) ? status : "draft";
  const info = db
    .prepare(
      `INSERT INTO posts (title, slug, excerpt, body_html, category, tags, status, publish_at, author_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(esc(title), slug, esc(excerpt), body_html || "", esc(category), esc(tags), finalStatus, publish_at || null, req.session.user.id);

  logEvent("content_edit", req.session.user.username, req.ip, `Created post #${info.lastInsertRowid} "${title}" (${finalStatus})`);
  res.redirect("/admin/posts");
});

router.post("/:id", requireRole("contributor"), (req, res) => {
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).send("Post not found");
  const { title, excerpt, body_html, category, tags, status, publish_at } = req.body;
  const finalStatus = ["draft", "scheduled", "published", "deleted"].includes(status) ? status : post.status;

  db.prepare(
    `UPDATE posts SET title=?, excerpt=?, body_html=?, category=?, tags=?, status=?, publish_at=?, updated_at=datetime('now')
     WHERE id = ?`
  ).run(esc(title), esc(excerpt), body_html || "", esc(category), esc(tags), finalStatus, publish_at || null, post.id);

  logEvent("content_edit", req.session.user.username, req.ip, `Updated post #${post.id} "${title}"`);
  res.redirect("/admin/posts");
});

router.post("/:id/duplicate", requireRole("contributor"), (req, res) => {
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).send("Post not found");
  const newSlug = `${post.slug}-copy-${Date.now().toString(36)}`;
  const info = db
    .prepare(
      `INSERT INTO posts (title, slug, excerpt, body_html, category, tags, status, author_id)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?)`
    )
    .run(post.title + " (Copy)", newSlug, post.excerpt, post.body_html, post.category, post.tags, req.session.user.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Duplicated post #${post.id} -> #${info.lastInsertRowid}`);
  res.redirect("/admin/posts");
});

router.post("/:id/delete", requireRole("editor"), (req, res) => {
  db.prepare("UPDATE posts SET status='deleted', deleted_at=datetime('now') WHERE id = ?").run(req.params.id);
  logEvent("content_delete", req.session.user.username, req.ip, `Soft-deleted post #${req.params.id}`);
  res.redirect("/admin/posts");
});

router.post("/:id/restore", requireRole("editor"), (req, res) => {
  db.prepare("UPDATE posts SET status='draft', deleted_at=NULL WHERE id = ?").run(req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Restored post #${req.params.id}`);
  res.redirect("/admin/posts/deleted");
});

router.post("/:id/purge", requireRole("admin"), (req, res) => {
  db.prepare("DELETE FROM posts WHERE id = ? AND status = 'deleted'").run(req.params.id);
  logEvent("content_delete", req.session.user.username, req.ip, `Permanently purged post #${req.params.id}`);
  res.redirect("/admin/posts/deleted");
});

module.exports = router;
