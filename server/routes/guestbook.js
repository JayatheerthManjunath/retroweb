const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireRole } = require("../middleware");
const { logEvent } = require("../lib/auth");

router.get("/", requireRole("moderator"), (req, res) => {
  const status = req.query.status || "pending";
  const q = req.query.q;
  let rows;
  if (q) {
    rows = db.prepare("SELECT * FROM guestbook WHERE name LIKE ? OR message LIKE ? ORDER BY created_at DESC").all(`%${q}%`, `%${q}%`);
  } else {
    rows = db.prepare("SELECT * FROM guestbook WHERE status = ? ORDER BY created_at DESC").all(status);
  }
  res.render("guestbook-admin", { title: "Guestbook Moderation", active: "guestbook", user: req.session.user, entries: rows, status, q: q || "" });
});

router.post("/:id/approve", requireRole("moderator"), (req, res) => {
  db.prepare("UPDATE guestbook SET status = 'approved' WHERE id = ?").run(req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Approved guestbook #${req.params.id}`);
  res.redirect("back");
});
router.post("/:id/spam", requireRole("moderator"), (req, res) => {
  db.prepare("UPDATE guestbook SET status = 'spam' WHERE id = ?").run(req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Marked guestbook #${req.params.id} as spam`);
  res.redirect("back");
});
router.post("/:id/edit", requireRole("moderator"), (req, res) => {
  db.prepare("UPDATE guestbook SET name = ?, message = ? WHERE id = ?").run(req.body.name || "", req.body.message || "", req.params.id);
  logEvent("content_edit", req.session.user.username, req.ip, `Edited guestbook #${req.params.id}`);
  res.redirect("back");
});
router.post("/:id/delete", requireRole("moderator"), (req, res) => {
  db.prepare("DELETE FROM guestbook WHERE id = ?").run(req.params.id);
  logEvent("content_delete", req.session.user.username, req.ip, `Deleted guestbook #${req.params.id}`);
  res.redirect("back");
});
router.post("/:id/ban", requireRole("moderator"), (req, res) => {
  const entry = db.prepare("SELECT name, ip_address FROM guestbook WHERE id = ?").get(req.params.id);
  if (entry) {
    db.prepare("INSERT OR IGNORE INTO banned_identities (kind, value, reason) VALUES ('name', ?, 'Abusive guestbook entry')").run(entry.name);
    if (entry.ip_address) {
      db.prepare("INSERT OR IGNORE INTO banned_identities (kind, value, reason) VALUES ('ip', ?, 'Abusive guestbook entry')").run(entry.ip_address);
    }
  }
  logEvent("security_event", req.session.user.username, req.ip, `Banned guestbook author #${req.params.id}`);
  res.redirect("back");
});
router.post("/bulk", requireRole("moderator"), (req, res) => {
  const ids = [].concat(req.body.ids || []);
  const action = req.body.action;
  const map = { approve: "approved", spam: "spam" };
  if (map[action]) {
    const stmt = db.prepare("UPDATE guestbook SET status = ? WHERE id = ?");
    for (const id of ids) stmt.run(map[action], id);
  } else if (action === "delete") {
    const stmt = db.prepare("DELETE FROM guestbook WHERE id = ?");
    for (const id of ids) stmt.run(id);
  }
  logEvent("content_edit", req.session.user.username, req.ip, `Bulk ${action} on ${ids.length} guestbook entries`);
  res.redirect("back");
});

module.exports = router;
