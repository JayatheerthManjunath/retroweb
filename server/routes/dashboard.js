const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const db = require("../db");

function dirSize(dir) {
  let total = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? dirSize(full) : fs.statSync(full).size;
  }
  return total;
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

router.get("/", (req, res) => {
  const stats = {
    posts: db.prepare("SELECT COUNT(*) c FROM posts WHERE status != 'deleted'").get().c,
    published: db.prepare("SELECT COUNT(*) c FROM posts WHERE status = 'published'").get().c,
    drafts: db.prepare("SELECT COUNT(*) c FROM posts WHERE status = 'draft'").get().c,
    scheduled: db.prepare("SELECT COUNT(*) c FROM posts WHERE status = 'scheduled'").get().c,
    pendingComments: db.prepare("SELECT COUNT(*) c FROM comments WHERE status = 'pending'").get().c,
    pendingGuestbook: db.prepare("SELECT COUNT(*) c FROM guestbook WHERE status = 'pending'").get().c,
    mediaCount: db.prepare("SELECT COUNT(*) c FROM media").get().c,
    users: db.prepare("SELECT COUNT(*) c FROM users WHERE is_active = 1").get().c,
  };

  const recentPosts = db
    .prepare("SELECT id, title, status, updated_at FROM posts WHERE status != 'deleted' ORDER BY updated_at DESC LIMIT 5")
    .all();

  const recentActivity = db
    .prepare("SELECT event_type, actor, ip_address, detail, created_at FROM audit_log ORDER BY created_at DESC LIMIT 12")
    .all();

  const recentLogins = db
    .prepare("SELECT event_type, actor, ip_address, created_at FROM audit_log WHERE event_type IN ('login_success','login_failed') ORDER BY created_at DESC LIMIT 8")
    .all();

  const securityAlerts = db
    .prepare("SELECT event_type, actor, ip_address, detail, created_at FROM audit_log WHERE event_type IN ('security_event','login_failed') ORDER BY created_at DESC LIMIT 5")
    .all();

  const pendingGuestbook = db
    .prepare("SELECT id, name, message, created_at FROM guestbook WHERE status = 'pending' ORDER BY created_at DESC LIMIT 5")
    .all();

  const uploadsDir = path.join(__dirname, "..", "uploads");
  const dbFile = path.join(__dirname, "..", "data", "retrocity.db");
  const storage = {
    uploads: formatBytes(dirSize(uploadsDir)),
    database: fs.existsSync(dbFile) ? formatBytes(fs.statSync(dbFile).size) : "0 B",
  };

  res.render("dashboard", {
    title: "Dashboard",
    active: "dashboard",
    user: req.session.user,
    stats,
    recentPosts,
    recentActivity,
    recentLogins,
    securityAlerts,
    pendingGuestbook,
    storage,
    welcome: req.query.welcome === "1",
  });
});

module.exports = router;
