/**
 * app.js — RetroCity Admin Server
 * Serves the static retro-site AND a secure /admin control panel.
 */
require("dotenv").config();
const path = require("path");
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const db = require("./db"); // ensures schema is created on boot
const { requireAuth, csrfProtect } = require("./middleware");
const { ensureCsrfToken, logEvent } = require("./lib/auth");

const app = express();
const PORT = process.env.PORT || 4000;
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";
const STATIC_SITE_DIR = path.resolve(__dirname, process.env.STATIC_SITE_DIR || "..");

app.set("trust proxy", 1); // needed for correct req.ip / secure cookies behind a reverse proxy
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ---------------------------------------------------------------- SECURITY HEADERS
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Inline <style> blocks are used sparingly for retro widget theming;
        // scripts are all external files (no inline <script>, no eval).
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: COOKIE_SECURE ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);
app.disable("x-powered-by");

// ---------------------------------------------------------------- BODY PARSING
app.use(express.urlencoded({ extended: false, limit: "2mb" }));
app.use(express.json({ limit: "2mb" }));

// ---------------------------------------------------------------- SESSIONS
app.use(
  session({
    store: new SQLiteStore({ dir: path.join(__dirname, "data"), db: "sessions.sqlite" }),
    name: "retrocity.sid",
    secret: process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me",
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: COOKIE_SECURE, // requires HTTPS in production — set COOKIE_SECURE=true
      maxAge: 1000 * 60 * 60 * 2, // 2 hours default; extended via "Remember me"
    },
  })
);

// Extend cookie lifetime for "remember me" sessions (set at login time)
app.use((req, res, next) => {
  if (req.session && req.session.remember) {
    req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 30; // 30 days
  }
  next();
});

// ---------------------------------------------------------------- RATE LIMITING
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // per-IP requests to the login endpoint per window (account-level lockout is separate, see lib/auth.js)
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many login attempts from this network. Please try again later.",
  handler: (req, res) => {
    logEvent("security_event", null, req.ip, "Rate limit exceeded on /admin/login");
    res.status(429).send("Too many login attempts. Please try again in 15 minutes.");
  },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

// ---------------------------------------------------------------- CSRF TOKEN (for all admin views)
app.use("/admin", (req, res, next) => {
  ensureCsrfToken(req);
  res.locals.csrfToken = req.session.csrfToken;
  res.locals.currentUser = req.session.user || null;
  next();
});

// ---------------------------------------------------------------- ROUTES
const authRoutes = require("./routes/auth");
const dashboardRoutes = require("./routes/dashboard");
const postsRoutes = require("./routes/posts");
const mediaRoutes = require("./routes/media");
const commentsRoutes = require("./routes/comments");
const guestbookRoutes = require("./routes/guestbook");
const usersRoutes = require("./routes/users");
const settingsRoutes = require("./routes/settings");
const filesRoutes = require("./routes/files");
const searchRoutes = require("./routes/search");
const backupsRoutes = require("./routes/backups");
const publicApiRoutes = require("./routes/public-api");
const publicContentRoutes = require("./routes/public-content");

app.use("/admin/login", loginLimiter);
app.use("/admin", authRoutes); // login/logout — not behind requireAuth

// IMPORTANT: Express matches app.use() paths as prefixes, so a generic
// "/admin" mount would intercept EVERY "/admin/*" sub-path if registered
// first. All specific sub-routers are therefore mounted BEFORE the generic
// "/admin" dashboard mount below, so e.g. POST /admin/media/upload reaches
// mediaRoutes (which handles its own CSRF check after multer parses the
// multipart body) instead of being swallowed by the dashboard's csrfProtect.
app.use("/admin/posts", apiLimiter, csrfProtect, requireAuth, postsRoutes);
app.use("/admin/media", apiLimiter, requireAuth, mediaRoutes); // CSRF verified inside media.js (multer must parse body first)
app.use("/admin/comments", apiLimiter, csrfProtect, requireAuth, commentsRoutes);
app.use("/admin/guestbook", apiLimiter, csrfProtect, requireAuth, guestbookRoutes);
app.use("/admin/users", apiLimiter, csrfProtect, requireAuth, usersRoutes);
app.use("/admin/settings", apiLimiter, csrfProtect, requireAuth, settingsRoutes);
app.use("/admin/files", apiLimiter, csrfProtect, requireAuth, filesRoutes);
app.use("/admin/search", apiLimiter, csrfProtect, requireAuth, searchRoutes);
app.use("/admin/backups", apiLimiter, csrfProtect, requireAuth, backupsRoutes);
// Generic dashboard mount MUST be last among "/admin*" routers (see note above).
app.use("/admin", apiLimiter, csrfProtect, requireAuth, dashboardRoutes);

// Public read-only API used by the static site (e.g. real guestbook submissions)
app.use("/api", apiLimiter, publicApiRoutes);

// Dynamic public blog rendering (DB-backed) — MUST be registered before the
// static file middleware below so it takes precedence over any same-path files.
app.use(publicContentRoutes);

// admin static assets (css/js for the dashboard skin)
app.use("/admin/assets", express.static(path.join(__dirname, "public/admin")));

// uploaded media served publicly (read-only)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ---------------------------------------------------------------- STATIC RETRO SITE
app.use(
  express.static(STATIC_SITE_DIR, {
    extensions: ["html"],
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

// 404 fallback for the public site
app.use((req, res) => {
  res.status(404).sendFile(path.join(STATIC_SITE_DIR, "404.html"), (err) => {
    if (err) res.status(404).send("404 Not Found");
  });
});

// ---------------------------------------------------------------- ERROR HANDLER
app.use((err, req, res, next) => {
  console.error(err);
  logEvent("security_event", req.session?.user?.username, req.ip, "Unhandled error: " + err.message);
  res.status(500).send("Something went wrong. The error has been logged.");
});

app.listen(PORT, () => {
  console.log(`RetroCity server running on http://localhost:${PORT}`);
  console.log(`Admin portal: http://localhost:${PORT}/admin/login`);
});
