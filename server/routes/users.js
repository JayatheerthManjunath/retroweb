const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireRole } = require("../middleware");
const { hashPassword, logEvent } = require("../lib/auth");

const ROLES = ["admin", "editor", "moderator", "contributor", "viewer"];

router.get("/", requireRole("admin"), (req, res) => {
  const users = db.prepare("SELECT id, username, email, role, is_active, failed_attempts, locked_until, created_at FROM users ORDER BY created_at ASC").all();
  res.render("users", { title: "User Management", active: "users", user: req.session.user, users, roles: ROLES });
});

router.post("/", requireRole("admin"), async (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !password || password.length < 12) {
    return res.status(400).send("Username required; password must be at least 12 characters.");
  }
  if (!ROLES.includes(role)) return res.status(400).send("Invalid role.");
  try {
    const hash = await hashPassword(password);
    db.prepare("INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)").run(username.trim(), email || null, hash, role);
    logEvent("permission_change", req.session.user.username, req.ip, `Created user '${username}' with role ${role}`);
    res.redirect("/admin/users");
  } catch (e) {
    res.status(400).send("Could not create user (username/email may already exist).");
  }
});

router.post("/:id/role", requireRole("admin"), (req, res) => {
  const { role } = req.body;
  if (!ROLES.includes(role)) return res.status(400).send("Invalid role.");
  db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(role, req.params.id);
  logEvent("permission_change", req.session.user.username, req.ip, `Changed user #${req.params.id} role to ${role}`);
  res.redirect("/admin/users");
});

router.post("/:id/toggle-active", requireRole("admin"), (req, res) => {
  const u = db.prepare("SELECT is_active FROM users WHERE id = ?").get(req.params.id);
  if (!u) return res.status(404).send("Not found");
  db.prepare("UPDATE users SET is_active = ? WHERE id = ?").run(u.is_active ? 0 : 1, req.params.id);
  logEvent("permission_change", req.session.user.username, req.ip, `Toggled active state for user #${req.params.id}`);
  res.redirect("/admin/users");
});

router.post("/:id/unlock", requireRole("admin"), (req, res) => {
  db.prepare("UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?").run(req.params.id);
  logEvent("permission_change", req.session.user.username, req.ip, `Unlocked user #${req.params.id}`);
  res.redirect("/admin/users");
});

router.post("/:id/reset-password", requireRole("admin"), async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 12) return res.status(400).send("Password must be at least 12 characters.");
  const hash = await hashPassword(password);
  db.prepare("UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?").run(hash, req.params.id);
  logEvent("permission_change", req.session.user.username, req.ip, `Reset password for user #${req.params.id}`);
  res.redirect("/admin/users");
});

router.post("/:id/delete", requireRole("admin"), (req, res) => {
  if (String(req.params.id) === String(req.session.user.id)) {
    return res.status(400).send("You cannot delete your own account while logged in.");
  }
  db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
  logEvent("permission_change", req.session.user.username, req.ip, `Deleted user #${req.params.id}`);
  res.redirect("/admin/users");
});

module.exports = router;
