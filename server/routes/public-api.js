/**
 * routes/public-api.js — Minimal public-facing API used by the static site's
 * guestbook form so entries land in the moderation queue instead of only
 * living in localStorage. No authentication required (public write), but
 * heavily rate-limited, validated, and honeypot/keyword filtered.
 */
const express = require("express");
const router = express.Router();
const db = require("../db");
const { logEvent } = require("../lib/auth");

const SPAM_KEYWORDS = ["viagra", "casino", "crypto-airdrop", "free-money", "seo-services"];
function looksSpammy(text) {
  const lower = String(text).toLowerCase();
  return SPAM_KEYWORDS.some((k) => lower.includes(k));
}
function isBanned(kind, value) {
  if (!value) return false;
  return !!db.prepare("SELECT 1 FROM banned_identities WHERE kind = ? AND value = ?").get(kind, value);
}

router.post("/guestbook", express.json(), (req, res) => {
  const { name, message, website2 } = req.body || {};
  if (website2) {
    // honeypot tripped — pretend success, do nothing
    return res.json({ ok: true });
  }
  if (!name || !message || String(name).length > 60 || String(message).length > 500) {
    return res.status(400).json({ ok: false, error: "Invalid name or message." });
  }
  if (isBanned("name", name) || isBanned("ip", req.ip)) {
    return res.status(403).json({ ok: false, error: "Unable to submit at this time." });
  }
  const status = looksSpammy(message) ? "spam" : "pending";
  db.prepare("INSERT INTO guestbook (name, message, status, ip_address) VALUES (?, ?, ?, ?)").run(
    String(name).slice(0, 60),
    String(message).slice(0, 500),
    status,
    req.ip
  );
  logEvent("content_edit", "public", req.ip, `New guestbook submission from "${name}" (${status})`);
  res.json({ ok: true, status });
});

// Public read of approved guestbook entries, for the static page to render.
router.get("/guestbook", (req, res) => {
  let limit = parseInt(req.query.limit, 10);
  if (!Number.isFinite(limit) || limit <= 0 || limit > 50) limit = 50;
  const rows = db
    .prepare("SELECT name, message, created_at FROM guestbook WHERE status = 'approved' ORDER BY created_at DESC LIMIT ?")
    .all(limit);
  res.json(rows);
});

module.exports = router;
