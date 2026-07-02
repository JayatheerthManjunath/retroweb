/**
 * scripts/setup-admin.js — Creates (or updates) the initial administrator
 * account from environment variables. Never hardcode credentials in source.
 *
 * Usage:
 *   ADMIN_USERNAME=youradmin ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='...' node scripts/setup-admin.js
 *
 * Requires ADMIN_PASSWORD to be at least 12 characters.
 */
require("dotenv").config();
const db = require("../db");
const { hashPassword, logEvent } = require("../lib/auth");

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const email = process.env.ADMIN_EMAIL || null;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    console.error(
      "ERROR: Set ADMIN_USERNAME and ADMIN_PASSWORD environment variables before running this script."
    );
    process.exit(1);
  }
  if (password.length < 12) {
    console.error("ERROR: ADMIN_PASSWORD must be at least 12 characters.");
    process.exit(1);
  }

  const hash = await hashPassword(password);
  const existing = db.prepare("SELECT id FROM users WHERE username = ? COLLATE NOCASE").get(username);

  if (existing) {
    db.prepare(
      "UPDATE users SET password_hash = ?, email = ?, role = 'admin', is_active = 1, failed_attempts = 0, locked_until = NULL, updated_at = datetime('now') WHERE id = ?"
    ).run(hash, email, existing.id);
    console.log(`Updated existing administrator account: ${username}`);
    logEvent("permission_change", "setup-script", null, `Admin account '${username}' updated via setup script`);
  } else {
    db.prepare(
      "INSERT INTO users (username, email, password_hash, role, is_active) VALUES (?, ?, ?, 'admin', 1)"
    ).run(username, email, hash);
    console.log(`Created administrator account: ${username}`);
    logEvent("permission_change", "setup-script", null, `Admin account '${username}' created via setup script`);
  }
  console.log("Done. You can now log in at /admin/login.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Setup failed:", err);
  process.exit(1);
});
