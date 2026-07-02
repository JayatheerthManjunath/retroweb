const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const db = require("../db");
const { requireRole } = require("../middleware");
const { logEvent } = require("../lib/auth");

const DATA_DIR = path.join(__dirname, "..", "data");
const BACKUP_DIR = path.join(DATA_DIR, "backups");
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, "retrocity.db");

function listBackups() {
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith(".db"))
    .map((f) => {
      const stat = fs.statSync(path.join(BACKUP_DIR, f));
      return { name: f, size: stat.size, created: stat.mtime };
    })
    .sort((a, b) => b.created - a.created);
}

router.get("/", requireRole("admin"), (req, res) => {
  res.render("backups", { title: "Backups", active: "backups", user: req.session.user, backups: listBackups() });
});

router.post("/create", requireRole("admin"), (req, res) => {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const destPath = path.join(BACKUP_DIR, `retrocity-${stamp}.db`);
  // Use SQLite's own backup API for a consistent, safe snapshot (not a raw file copy of a live WAL db).
  db.backup(destPath)
    .then(() => {
      logEvent("security_event", req.session.user.username, req.ip, `Created backup ${path.basename(destPath)}`);
      res.redirect("/admin/backups?created=1");
    })
    .catch((err) => {
      res.status(500).send("Backup failed: " + err.message);
    });
});

router.get("/:name/download", requireRole("admin"), (req, res) => {
  const safeName = path.basename(req.params.name);
  const filePath = path.join(BACKUP_DIR, safeName);
  if (!fs.existsSync(filePath)) return res.status(404).send("Backup not found");
  logEvent("security_event", req.session.user.username, req.ip, `Downloaded backup ${safeName}`);
  res.download(filePath);
});

router.post("/:name/restore", requireRole("admin"), (req, res) => {
  const safeName = path.basename(req.params.name);
  const filePath = path.join(BACKUP_DIR, safeName);
  if (!fs.existsSync(filePath)) return res.status(404).send("Backup not found");
  // Safety snapshot of current state before restoring, then replace.
  const preRestoreCopy = path.join(BACKUP_DIR, `pre-restore-${Date.now()}.db`);
  fs.copyFileSync(DB_PATH, preRestoreCopy);
  fs.copyFileSync(filePath, DB_PATH);
  logEvent("security_event", req.session.user.username, req.ip, `Restored backup ${safeName} (pre-restore snapshot saved)`);
  res.send(
    "Backup restored. IMPORTANT: restart the server process for the restored database to take full effect (open connections/WAL state need a clean reload). <a href='/admin/backups'>Back to Backups</a>"
  );
});

module.exports = router;
