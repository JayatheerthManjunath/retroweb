# RetroCity Admin System — Documentation

A secure, server-rendered administrator dashboard for the RetroCity retro
website, built with Node.js/Express, SQLite, and a Windows-98-flavored
retro UI (EJS templates, no client-side framework).

This document covers: authentication flow, folder structure, database
schema, permission model, deployment, environment variables, backup/recovery,
security recommendations, and a testing checklist.

---

## 1. Authentication Flow

1. **Login (`GET /admin/login`)** — renders a login form with a per-session
   CSRF token embedded as a hidden field.
2. **Submit (`POST /admin/login`)**:
   - CSRF token is verified (double-submit pattern, timing-safe comparison).
   - Username is looked up (case-insensitive). If not found or inactive, a
     generic "Invalid username or password" error is returned — **the app
     never reveals whether a username exists.**
   - If the account is locked (`locked_until` in the future), the user is
     told how many minutes remain.
   - The submitted password is compared against the stored **bcrypt** hash
     (via `bcryptjs`, a pure-JS bcrypt implementation — fully compatible
     hash format, no native compilation needed).
   - On failure: `failed_attempts` is incremented. At **5** failed attempts
     the account is locked for **15 minutes** (both configurable in
     `lib/auth.js`).
   - On success: failed-attempt counter resets, the session is
     **regenerated** (prevents session fixation), `req.session.user` is set
     to `{ id, username, role }`, a fresh CSRF token is issued, and the
     event is written to `audit_log`.
3. **Every `/admin/*` route** (except `/admin/login`) is wrapped in
   `requireAuth` middleware — unauthenticated requests are redirected to
   `/admin/login?next=<originalUrl>` so the user lands back where they
   intended after logging in.
4. **Role-gated routes** additionally use `requireRole(minRole)` — see the
   Permission Model below.
5. **Logout (`POST /admin/logout`)** — CSRF-checked, destroys the session
   server-side, and clears the session cookie.
6. **"Remember me"** extends the cookie's `maxAge` from 2 hours to 30 days;
   otherwise the session expires after 2 hours of inactivity (sliding
   window via `rolling: true`).

### Why bcrypt via `bcryptjs` instead of a native module?

`bcryptjs` produces standard `$2a$`/`$2b$` bcrypt hashes compatible with any
other bcrypt implementation, but is pure JavaScript — no native compilation
step, which makes deployment far more reliable across hosting providers and
CI systems. If you prefer Argon2 (also acceptable per current guidance),
swap `lib/auth.js`'s `hashPassword`/`verifyPassword` for the `argon2`
package; the rest of the auth flow is unaffected because it never assumes
a specific hash format.

### CSRF Protection

A **double-submit token** pattern is used: a random token is stored in the
server-side session (`req.session.csrfToken`) and also rendered into every
form as a hidden `_csrf` field. On every state-changing request (non-GET),
the submitted token is compared to the session's token using
`crypto.timingSafeEqual` (length-checked first to avoid a crash on
mismatched lengths). Requests without a valid token receive `403`.

**Important implementation detail:** file upload routes (`multipart/form-data`)
cannot be CSRF-checked by the generic body-parsing middleware, because
`express.urlencoded`/`express.json` do not parse multipart bodies — only
`multer` does, and only once its middleware runs. The media upload route
therefore performs its own CSRF check *after* `multer` has parsed the
request body. See `routes/media.js` for the pattern if you add more
multipart endpoints.

### Rate Limiting & Account Lockout (two independent layers)

- **IP-based rate limiting** (`express-rate-limit`) on `/admin/login`: max
  20 requests per 15 minutes per IP, and 120 requests/minute per IP on all
  other `/admin/*` and `/api/*` routes.
- **Account-based lockout** (independent of IP): 5 failed password attempts
  locks that specific account for 15 minutes, regardless of which IP the
  attempts came from. This stops distributed credential-stuffing against a
  single account.

---

## 2. Folder Structure

```
retro-site/
├── (existing static site: index.html, css/, js/, blog/, etc.)
└── server/
    ├── app.js                  Express app entrypoint — security headers,
    │                           sessions, rate limiting, route mounting,
    │                           and static file serving (of BOTH the public
    │                           site and the admin's own assets/uploads).
    ├── db.js                   SQLite schema + default settings seed.
    ├── lib/auth.js             Password hashing, lockout, audit logging,
    │                           CSRF helpers, role-rank comparison.
    ├── middleware/index.js     requireAuth, requireRole(minRole), csrfProtect.
    ├── routes/
    │   ├── auth.js             /admin/login, /admin/logout
    │   ├── dashboard.js        /admin (overview)
    │   ├── posts.js            /admin/posts/*  (CRUD, drafts, scheduling, trash)
    │   ├── media.js            /admin/media/*  (upload, metadata, delete)
    │   ├── comments.js         /admin/comments/* (moderation)
    │   ├── guestbook.js        /admin/guestbook/* (moderation)
    │   ├── users.js            /admin/users/*  (RBAC user management)
    │   ├── settings.js         /admin/settings (site config + retro toggles)
    │   ├── files.js            /admin/files/*  (file manager over /uploads)
    │   ├── search.js           /admin/search/* (rebuild sitemap.xml / rss.xml)
    │   ├── backups.js          /admin/backups/* (create/download/restore)
    │   └── public-api.js       /api/guestbook   (public write + read, no auth)
    ├── views/                  EJS templates (server-rendered, retro-skinned)
    │   ├── partials/header.ejs, footer.ejs
    │   ├── login.ejs, error.ejs, dashboard.ejs
    │   ├── posts/{list,edit,preview,deleted}.ejs
    │   ├── media.ejs, comments.ejs, guestbook-admin.ejs
    │   ├── users.ejs, settings.ejs, files.ejs
    │   └── search-tools.ejs, backups.ejs
    ├── public/admin/           admin.css (retro Win98/CRT skin), admin.js
    │                           (show/hide password, caps lock indicator,
    │                           confirm dialogs, bulk-select, theme toggle)
    ├── uploads/                user-uploaded media (served at /uploads/*)
    ├── data/                   retrocity.db, sessions.sqlite, backups/
    │                           (all gitignored — never commit these)
    ├── scripts/setup-admin.js  Creates/updates the initial admin account
    │                           from environment variables.
    ├── .env.example            Template for required environment variables
    └── package.json
```

The admin server (`app.js`) serves the existing static retro site directly
(`express.static(STATIC_SITE_DIR)`), so you run **one process** for both the
public site and the admin portal — no separate deployment needed.

---

## 3. Database Schema

SQLite via `better-sqlite3` (synchronous, safe — every query in this
codebase is parameterized; **never** string-concatenate user input into
SQL). Schema is created automatically on first boot (`db.js`).

| Table                | Purpose                                                                 |
| --------------------- | ------------------------------------------------------------------------ |
| `users`               | Admin-portal accounts: username, email, `password_hash` (bcrypt), `role`, `is_active`, `failed_attempts`, `locked_until`. |
| `posts`               | Blog posts: title, slug, excerpt, body_html, category, tags, `status` (draft/scheduled/published/deleted), `publish_at`, soft-delete via `deleted_at`. |
| `media`               | Uploaded file metadata: filename (on disk), original_name, mime_type, size, folder, alt_text, caption. |
| `comments`            | Blog comments: post_slug, author_name/email, body, `status` (pending/approved/rejected/spam), `pinned`, ip_address. |
| `guestbook`           | Guestbook entries: name, message, `status` (pending/approved/spam), ip_address. |
| `banned_identities`   | Banned name/email/IP values (used by comment & guestbook moderation, and the public guestbook API). |
| `settings`            | Simple key-value site configuration store. |
| `audit_log`           | Every login, logout, content edit/delete, media upload, permission change, theme change, and security event — with actor, IP, and a human-readable detail string. |

All tables use `datetime('now')` (UTC) for timestamps. Indexes exist on the
columns used for moderation-queue filtering (`posts.status`,
`comments.status`, `guestbook.status`) and on `audit_log.created_at`.

---

## 4. Permission Model (RBAC)

Five roles, ranked from lowest to highest privilege:

```
viewer < contributor < moderator < editor < admin
```

`requireRole(minRole)` checks that the logged-in user's role rank is **at
least** the required rank — higher roles inherit all lower-role
permissions.

| Role          | Can do                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------- |
| `viewer`      | View the dashboard only.                                                                  |
| `contributor` | + Create/edit/preview/duplicate posts, upload media, edit media metadata.                 |
| `moderator`   | + Everything above, plus comment & guestbook moderation (approve/reject/spam/pin/ban).     |
| `editor`      | + Everything above, plus delete/restore posts, delete media, file manager, rebuild sitemap/RSS. |
| `admin`       | + Everything above, plus user management, site settings, backups, and permanently purging trashed posts. |

Role checks happen **server-side only**, in `middleware/index.js` and
per-route in each router file — the client-side UI never gates access (it
may hide buttons for convenience, but every action is re-checked on the
server).

---

## 5. Environment Variables

Copy `.env.example` to `.env` and fill in real values. **Never commit `.env`
to git** (already covered by `.gitignore`).

| Variable          | Purpose                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `PORT`             | Port the server listens on (default 4000).                                                  |
| `NODE_ENV`         | `development` or `production`.                                                              |
| `SITE_URL`         | Public base URL, used when regenerating `sitemap.xml`/`rss.xml`.                            |
| `SESSION_SECRET`   | Long random string signing the session cookie. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `COOKIE_SECURE`    | Set to `true` in production behind HTTPS (adds the `Secure` cookie flag). Keep `false` for local HTTP dev only. |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used **only** by `npm run setup` to create/update the initial admin account — never read at request time, never stored in code. |
| `STATIC_SITE_DIR`  | Path to the static site root the server also serves (default `..`, i.e. the `retro-site/` folder). |

---

## 6. Deployment Guide

### Local / first-time setup

```bash
cd retro-site/server
cp .env.example .env
# edit .env: set SESSION_SECRET, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run setup      # creates the initial admin account from .env
npm start          # or: node app.js
```

Visit `http://localhost:4000/admin/login` (or whatever `PORT` you set) to
sign in, and `http://localhost:4000/index.html` for the public site — both
are served by the same process.

### Production (Node host — Render / Railway / Fly.io / a VPS)

1. Provision a Node.js 18+ environment.
2. Set environment variables via your host's dashboard/secrets manager —
   **do not** commit `.env`. Set `NODE_ENV=production` and
   `COOKIE_SECURE=true` (requires HTTPS — most hosts provide this
   automatically; if self-hosting, put nginx/Caddy in front with a TLS
   cert and `app.set('trust proxy', 1)` is already configured for that).
3. Run `npm install --omit=dev` then `npm run setup` once (via the host's
   shell/console) to create the admin account, then `npm start`.
4. Persist the `data/` and `uploads/` directories across deploys — most
   PaaS platforms wipe the filesystem on redeploy unless you attach a
   persistent volume/disk. Point `STATIC_SITE_DIR`/`data`/`uploads` at that
   volume if so.
5. Put the process behind a process manager (`pm2`, systemd, or your
   platform's built-in supervisor) so it restarts on crash.
6. Schedule automatic backups (see below) via cron or your platform's
   scheduled jobs feature.

### Why not static-only hosting?

Secure admin auth requires server-side password verification, session
storage, and CSRF validation — none of which a static host (GitHub
Pages/Netlify static) can do. If you must stay on static hosting for the
public site, you can still deploy just this `server/` folder to any small
Node host and point it at the same static files (via `STATIC_SITE_DIR`,
or by having it fetch/serve a copy) — but a pure client-side "admin login"
on static hosting cannot be made secure, because any password check that
runs in the browser can be read and bypassed by anyone viewing page source.

---

## 7. Backup & Recovery Process

- **Create a backup:** Admin → Backups → "Create Backup Now" (or `POST
  /admin/backups/create` with a valid session + CSRF token). Uses SQLite's
  native backup API (`db.backup()`) for a consistent snapshot even while
  the database is live (safer than copying the raw `.db` file, which can
  be mid-write).
- **Download a backup:** Admin → Backups → Download next to any snapshot.
- **Restore a backup:** Admin → Backups → Restore. The system automatically
  saves a `pre-restore-<timestamp>.db` snapshot of the *current* state
  before overwriting, so a bad restore is itself recoverable. **Restart the
  server process after restoring** so all connections/WAL state reload
  cleanly against the restored file.
- **Automatic scheduling:** the UI creates backups on-demand; for automatic
  daily backups, add a cron job (or your platform's scheduled task feature)
  that authenticates and calls `POST /admin/backups/create` — e.g. via a
  small authenticated script using a stored session cookie, or extend
  `scripts/` with a CLI backup script that calls `db.backup()` directly
  (bypassing HTTP entirely, which is simpler for a cron context).
- **Backup verification:** after any restore, spot-check the dashboard
  stats and a few posts/guestbook entries against what you expect; the
  pre-restore snapshot lets you roll back again if something looks wrong.

---

## 8. Security Recommendations

Already implemented in this codebase:

- ✅ Passwords stored as salted bcrypt hashes only (never plaintext, never logged).
- ✅ `HttpOnly`, `SameSite=Lax` session cookies; `Secure` flag when `COOKIE_SECURE=true` (requires HTTPS).
- ✅ CSRF protection (double-submit token, timing-safe comparison) on all state-changing requests.
- ✅ Content-Security-Policy, and other security headers via `helmet` (no inline scripts, no `eval`, restrictive `frame-ancestors`).
- ✅ Parameterized SQL everywhere (`better-sqlite3` prepared statements) — no string-concatenated queries.
- ✅ Output escaping in EJS templates (`<%= %>` auto-escapes; `<%- %>` is only used for the post body, which is authored by trusted admin/editor roles — see note below).
- ✅ Input validation (username/password length, file MIME allow-list, path-traversal guards in the file manager).
- ✅ Rate limiting (per-IP) + account lockout (per-account) — two independent defenses against brute force.
- ✅ Session regeneration on login (prevents session fixation).
- ✅ Audit logging of logins, failures, content changes, deletions, uploads, permission changes, and security events, including actor + IP.
- ✅ Least-privilege RBAC enforced server-side on every route.

Recommended additions for a production launch:

- **HTTPS everywhere** — terminate TLS at your host or a reverse proxy (nginx/Caddy/Cloudflare) and set `COOKIE_SECURE=true`. Session cookies without `Secure` over plain HTTP can be intercepted on untrusted networks.
- **Sanitize post `body_html`** with a library like `sanitize-html` if you ever allow contributor/editor roles you don't fully trust — currently the WYSIWYG-free textarea assumes admins/editors are trusted not to inject malicious `<script>` tags into their own posts (defense-in-depth, not currently a hard blocker since only `contributor`+ roles can write posts).
- **2FA/TOTP** for admin accounts — not implemented here; consider `otplib` + a `users.totp_secret` column if you need it.
- **Structured, external log shipping** — the `audit_log` table is a good start; for production, also ship logs to an external system (e.g. a log aggregator) so an attacker who gains DB access can't erase their tracks.
- **Dependency scanning** — run `npm audit` periodically and keep `express`, `multer`, `helmet`, etc. patched.
- **Backups off-box** — copy the `data/backups/` files to off-server storage (S3, Backblaze, etc.) on a schedule; a local-disk-only backup doesn't protect against full server loss.

---

## 9. Testing Checklist

Manual (or scripted via `curl`) checks to run before/after any change to
the auth or permission layers:

- [ ] Visiting `/admin` while logged out redirects to `/admin/login?next=/admin`.
- [ ] Logging in with a wrong password shows a generic error and does **not** reveal whether the username exists.
- [ ] 5 consecutive wrong passwords locks the account; a 6th attempt (even with the correct password) is rejected with a "locked" message.
- [ ] Correct login succeeds, sets an `HttpOnly` session cookie, and redirects to `/admin?welcome=1`.
- [ ] "Remember me" extends the cookie's `Max-Age`; unchecked sessions expire after 2 hours of inactivity.
- [ ] Every `/admin/*` sub-route returns `200` when authenticated and redirects/`401`s when not.
- [ ] A `viewer`-role user gets `403` on `/admin/posts`, `/admin/users`, `/admin/settings`, `/admin/files`, `/admin/search`, `/admin/backups`, but can view `/admin` (dashboard).
- [ ] Submitting any admin form with a missing/invalid `_csrf` token returns `403`, not a 500 crash (covers both urlencoded and multipart routes).
- [ ] File upload rejects disallowed MIME types (e.g. `.txt`, `.exe`) with `400` and accepts allow-listed types (images/audio/video/PDF/ZIP) with a redirect.
- [ ] Creating, editing, duplicating, soft-deleting, and restoring a post all work and are reflected in `audit_log`.
- [ ] Approving a guestbook/comment entry makes it visible via the public read endpoints; rejecting/spam-marking hides it.
- [ ] "Rebuild sitemap.xml" / "Rebuild rss.xml" regenerate files that include only `published` posts.
- [ ] "Create Backup" produces a `.db` file in `data/backups/`; "Restore" saves a pre-restore snapshot first.
- [ ] Logging out destroys the session — the old session cookie no longer grants access to `/admin`.
- [ ] Keyboard-only navigation reaches every interactive control (login form, show/hide password, nav links, forms) with visible focus states.

---

## 10. Retro Feature Management

The **Settings** page exposes toggles wired directly into the `settings`
table, which the public static site can read (via a small script tag or a
build step) to reflect admin choices — for example `visitor_counter_enabled`
and `webring_enabled` mirror the demo toggles already in the static site's
`localStorage`-based JS. To fully wire a retro feature (blinkies text,
button wall entries, changelog, etc.) into the admin, add a new key to
`EDITABLE_KEYS` in `routes/settings.js`, a form field in `views/settings.ejs`,
and read that setting from the static page's initial render or a small
`/api/settings` endpoint (following the same pattern as `routes/public-api.js`).
