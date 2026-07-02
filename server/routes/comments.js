const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireRole } = require("../middleware");
const { logEvent } = require("../lib/auth");

const SPAM_KEYWORDS = ["viagra", "casino", "crypto-airdrop", "free-money", "seo-services"];

function isLikelySpam(text) {
  const lower = String(text).toLowerCase();
  return SPAM_KEYWORDS.some((k) => lower.includes(k));
}

router.get("/", requireRole("moderator"), (req, res) => {
  const status = req.query.status || "pending";
  const rows = db.prepare("SELECT * FROM comments WHERE status = ? ORDER BY created_at DESC").all(status);
  res.render("comments", { title: "Comment Moderation", active: "comments", user: req.session.user, comments: rows, status });
});

router.post("/:id/approve", requireRole("moderator"), (req, res) => {
  db.prepare("UPDATE comments SET status = 'approved' WHERE id = ?").run(req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Approved comment #${req.params.id}`);
  res.redirect("back");
});
router.post("/:id/reject", requireRole("moderator"), (req, res) => {
  db.prepare("UPDATE comments SET status = 'rejected' WHERE id = ?").run(req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Rejected comment #${req.params.id}`);
  res.redirect("back");
});
router.post("/:id/spam", requireRole("moderator"), (req, res) => {
  db.prepare("UPDATE comments SET status = 'spam' WHERE id = ?").run(req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Marked comment #${req.params.id} as spam`);
  res.redirect("back");
});
router.post("/:id/pin", requireRole("moderator"), (req, res) => {
  const c = db.prepare("SELECT pinned FROM comments WHERE id = ?").get(req.params.id);
  db.prepare("UPDATE comments SET pinned = ? WHERE id = ?").run(c && c.pinned ? 0 : 1, req.params.id);
  res.redirect("back");
});
router.post("/:id/edit", requireRole("moderator"), (req, res) => {
  db.prepare("UPDATE comments SET body = ? WHERE id = ?").run(req.body.body || "", req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Edited comment #${req.params.id}`);
  res.redirect("back");
});
router.post("/:id/delete", requireRole("moderator"), (req, res) => {
  db.prepare("DELETE FROM comments WHERE id = ?").run(req.params.id);
  logEvent("content_delete", req.session.user.username, req.ip, `Deleted comment #${req.params.id}`);
  res.redirect("back");
});
router.post("/:id/ban-author", requireRole("moderator"), (req, res) => {
  const c = db.prepare("SELECT author_email, ip_address FROM comments WHERE id = ?").get(req.params.id);
  if (c) {
    if (c.author_email) {
      db.prepare("INSERT OR IGNORE INTO banned_identities (kind, value, reason) VALUES ('email', ?, 'Abusive comment')").run(c.author_email);
    }
    if (c.ip_address) {
      db.prepare("INSERT OR IGNORE INTO banned_identities (kind, value, reason) VALUES ('ip', ?, 'Abusive comment')").run(c.ip_address);
    }
  }
  logEvent("security_event", req.session.user.username, req.ip, `Banned author of comment #${req.params.id}`);
  res.redirect("back");
});

module.exports = router;
