const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const { requireRole } = require("../middleware");
const { logEvent } = require("../lib/auth");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// Resolve a user-supplied relative path safely within UPLOAD_DIR (prevents path traversal).
function safeResolve(rel) {
  const target = path.normalize(path.join(UPLOAD_DIR, rel || "."));
  if (!target.startsWith(UPLOAD_DIR)) throw new Error("Invalid path");
  return target;
}

router.get("/", requireRole("editor"), (req, res) => {
  const rel = req.query.dir || "";
  let dir;
  try {
    dir = safeResolve(rel);
  } catch {
    return res.status(400).send("Invalid path");
  }
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const entries = fs.readdirSync(dir, { withFileTypes: true }).map((e) => ({
    name: e.name,
    isDir: e.isDirectory(),
    size: e.isDirectory() ? null : fs.statSync(path.join(dir, e.name)).size,
  }));
  res.render("files", { title: "File Manager", active: "files", user: req.session.user, entries, currentDir: rel });
});

router.post("/mkdir", requireRole("editor"), (req, res) => {
  const rel = path.join(req.body.dir || "", req.body.name || "");
  try {
    const target = safeResolve(rel);
    fs.mkdirSync(target, { recursive: true });
    logEvent("content_edit", req.session.user.username, req.ip, `Created folder ${rel}`);
  } catch (e) {
    return res.status(400).send("Could not create folder: " + e.message);
  }
  res.redirect("/admin/files?dir=" + encodeURIComponent(req.body.dir || ""));
});

router.post("/rename", requireRole("editor"), (req, res) => {
  try {
    const from = safeResolve(path.join(req.body.dir || "", req.body.oldName));
    const to = safeResolve(path.join(req.body.dir || "", req.body.newName));
    fs.renameSync(from, to);
    logEvent("content_edit", req.session.user.username, req.ip, `Renamed ${req.body.oldName} -> ${req.body.newName}`);
  } catch (e) {
    return res.status(400).send("Rename failed: " + e.message);
  }
  res.redirect("/admin/files?dir=" + encodeURIComponent(req.body.dir || ""));
});

router.post("/delete", requireRole("editor"), (req, res) => {
  try {
    const target = safeResolve(path.join(req.body.dir || "", req.body.name));
    fs.rmSync(target, { recursive: true, force: true });
    logEvent("content_delete", req.session.user.username, req.ip, `Deleted ${req.body.name}`);
  } catch (e) {
    return res.status(400).send("Delete failed: " + e.message);
  }
  res.redirect("/admin/files?dir=" + encodeURIComponent(req.body.dir || ""));
});

module.exports = router;
