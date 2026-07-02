/**
 * lib/auth.js — password hashing, account lockout, and audit logging helpers.
 *
 * Password storage: bcrypt (via bcryptjs, a pure-JS bcrypt implementation —
 * no native compilation required, fully compatible bcrypt hash format).
 * NEVER store plaintext passwords. NEVER log passwords.
 */
const bcrypt = require("bcryptjs");
const db = require("../db");

const SALT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

async function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function getUserByUsername(username) {
  return db
    .prepare("SELECT * FROM users WHERE username = ? COLLATE NOCASE")
    .get(username);
}

function isLocked(user) {
  if (!user.locked_until) return false;
  return Date.now() < Number(user.locked_until);
}

function recordFailedAttempt(user) {
  const attempts = user.failed_attempts + 1;
  let lockedUntil = null;
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    lockedUntil = Date.now() + LOCKOUT_MS;
  }
  db.prepare(
    "UPDATE users SET failed_attempts = ?, locked_until = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(attempts, lockedUntil, user.id);
  return { attempts, lockedUntil };
}

function resetFailedAttempts(userId) {
  db.prepare(
    "UPDATE users SET failed_attempts = 0, locked_until = NULL, updated_at = datetime('now') WHERE id = ?"
  ).run(userId);
}

function logEvent(eventType, actor, ipAddress, detail) {
  db.prepare(
    "INSERT INTO audit_log (event_type, actor, ip_address, detail) VALUES (?, ?, ?, ?)"
  ).run(eventType, actor || "system", ipAddress || null, detail || null);
}

// ---- CSRF: double-submit token pattern, tied to the session ----
const crypto = require("crypto");
function ensureCsrfToken(req) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  return req.session.csrfToken;
}
function verifyCsrfToken(req) {
  const submitted = req.body && req.body._csrf;
  const expected = req.session && req.session.csrfToken;
  if (!submitted || !expected) return false;
  const a = Buffer.from(String(submitted));
  const b = Buffer.from(String(expected));
  // timingSafeEqual requires equal-length buffers; mismatched length is
  // simply an invalid token (not a crash) — compare lengths first.
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// ---- role hierarchy for permission checks ----
const ROLE_RANK = {
  viewer: 1,
  contributor: 2,
  moderator: 3,
  editor: 4,
  admin: 5,
};
function roleAtLeast(role, minRole) {
  return (ROLE_RANK[role] || 0) >= (ROLE_RANK[minRole] || 999);
}

module.exports = {
  hashPassword,
  verifyPassword,
  getUserByUsername,
  isLocked,
  recordFailedAttempt,
  resetFailedAttempts,
  logEvent,
  ensureCsrfToken,
  verifyCsrfToken,
  roleAtLeast,
  MAX_FAILED_ATTEMPTS,
  LOCKOUT_MS,
};
