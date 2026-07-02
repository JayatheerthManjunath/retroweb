const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireRole } = require("../middleware");
const { logEvent } = require("../lib/auth");

const EDITABLE_KEYS = [
  "site_title", "site_tagline", "active_theme", "maintenance_mode",
  "visitor_counter_enabled", "webring_enabled", "social_github", "seo_description",
];

function getAllSettings() {
  const rows = db.prepare("SELECT key, value FROM settings").all();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  return obj;
}

router.get("/", requireRole("admin"), (req, res) => {
  res.render("settings", { title: "Site Settings", active: "settings", user: req.session.user, settings: getAllSettings() });
});

router.post("/", requireRole("admin"), (req, res) => {
  const upsert = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  const changed = [];
  for (const key of EDITABLE_KEYS) {
    if (key in req.body) {
      upsert.run(key, String(req.body[key]));
      changed.push(key);
    }
  }
  // checkboxes that are unchecked simply won't be in req.body — normalize to "off"
  for (const toggle of ["maintenance_mode", "visitor_counter_enabled", "webring_enabled"]) {
    if (!(toggle in req.body)) upsert.run(toggle, "off");
  }
  logEvent("theme_change", req.session.user.username, req.ip, `Updated settings: ${changed.join(", ")}`);
  res.redirect("/admin/settings?saved=1");
});

module.exports = router;
