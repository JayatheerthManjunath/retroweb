const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");
const db = require("../db");
const { requireRole } = require("../middleware");
const { logEvent, verifyCsrfToken } = require("../lib/auth");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set([
  "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml", "image/x-icon",
  "audio/mpeg", "audio/wav", "audio/ogg",
  "video/mp4", "video/webm",
  "application/pdf", "application/zip",
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, "");
    const safeName = crypto.randomBytes(12).toString("hex") + ext;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error("File type not allowed: " + file.mimetype));
    }
    cb(null, true);
  },
});

// NOTE: this router is mounted WITHOUT the app-level csrfProtect middleware
// (see app.js) because multer must parse multipart/form-data bodies before
// req.body._csrf is available. Every state-changing route below therefore
// verifies CSRF manually via csrfCheck, at the point where req.body is ready.
function csrfCheck(req, res, next) {
  if (!verifyCsrfToken(req)) {
    logEvent("security_event", req.session?.user?.username, req.ip, "CSRF token mismatch on " + req.originalUrl);
    return res.status(403).send("Invalid or missing CSRF token. Please refresh the page and try again.");
  }
  next();
}

router.get("/", requireRole("contributor"), (req, res) => {
  const folder = req.query.folder || "/";
  const q = req.query.q;
  let rows;
  if (q) {
    rows = db
      .prepare("SELECT * FROM media WHERE original_name LIKE ? OR alt_text LIKE ? ORDER BY created_at DESC")
      .all(`%${q}%`, `%${q}%`);
  } else {
    rows = db.prepare("SELECT * FROM media WHERE folder = ? ORDER BY created_at DESC").all(folder);
  }
  const folders = db.prepare("SELECT DISTINCT folder FROM media").all().map((r) => r.folder);
  res.render("media", { title: "Media Library", active: "media", user: req.session.user, media: rows, folder, folders, q: q || "" });
});

router.post("/upload", requireRole("contributor"), (req, res) => {
  upload.array("files", 10)(req, res, (err) => {
    // req.body is now populated (multer parsed the multipart form) — verify CSRF here.
    if (!verifyCsrfToken(req)) {
      logEvent("security_event", req.session?.user?.username, req.ip, "CSRF token mismatch on /admin/media/upload");
      return res.status(403).send("Invalid or missing CSRF token. Please refresh the page and try again.");
    }
    if (err) {
      logEvent("security_event", req.session.user.username, req.ip, "Upload rejected: " + err.message);
      return res.status(400).send("Upload failed: " + err.message);
    }
    const folder = req.body.folder || "/";
    const insert = db.prepare(
      "INSERT INTO media (filename, original_name, mime_type, size_bytes, folder, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const file of req.files || []) {
      insert.run(file.filename, file.originalname, file.mimetype, file.size, folder, req.session.user.id);
    }
    logEvent("media_upload", req.session.user.username, req.ip, `Uploaded ${req.files?.length || 0} file(s) to ${folder}`);
    res.redirect("/admin/media?folder=" + encodeURIComponent(folder));
  });
});

router.post("/:id/metadata", csrfCheck, requireRole("contributor"), (req, res) => {
  const { alt_text, caption } = req.body;
  db.prepare("UPDATE media SET alt_text = ?, caption = ? WHERE id = ?").run(alt_text || "", caption || "", req.params.id);
  res.redirect("back");
});

router.post("/:id/delete", csrfCheck, requireRole("editor"), (req, res) => {
  const item = db.prepare("SELECT * FROM media WHERE id = ?").get(req.params.id);
  if (item) {
    const filePath = path.join(UPLOAD_DIR, item.filename);
    fs.unlink(filePath, () => {});
    db.prepare("DELETE FROM media WHERE id = ?").run(item.id);
    logEvent("content_delete", req.session.user.username, req.ip, `Deleted media #${item.id} (${item.original_name})`);
  }
  res.redirect("back");
});

router.post("/bulk-delete", csrfCheck, requireRole("editor"), (req, res) => {
  const ids = [].concat(req.body.ids || []);
  for (const id of ids) {
    const item = db.prepare("SELECT * FROM media WHERE id = ?").get(id);
    if (item) {
      fs.unlink(path.join(UPLOAD_DIR, item.filename), () => {});
      db.prepare("DELETE FROM media WHERE id = ?").run(id);
    }
  }
  logEvent("content_delete", req.session.user.username, req.ip, `Bulk-deleted ${ids.length} media item(s)`);
  res.redirect("back");
});

module.exports = router;
