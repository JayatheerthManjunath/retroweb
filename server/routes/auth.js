const express = require("express");
const router = express.Router();
const {
  getUserByUsername,
  verifyPassword,
  isLocked,
  recordFailedAttempt,
  resetFailedAttempts,
  logEvent,
  ensureCsrfToken,
  verifyCsrfToken,
  MAX_FAILED_ATTEMPTS,
} = require("../lib/auth");

router.get("/login", (req, res) => {
  if (req.session.user) return res.redirect("/admin");
  const token = ensureCsrfToken(req);
  res.render("login", {
    csrfToken: token,
    error: null,
    next: req.query.next || "/admin",
    username: "",
  });
});

router.post("/login", async (req, res) => {
  const token = ensureCsrfToken(req);
  const { username, password, remember, next: nextUrl } = req.body;

  if (!verifyCsrfToken(req)) {
    logEvent("security_event", username, req.ip, "CSRF token mismatch at login");
    return res.status(403).render("login", {
      csrfToken: token,
      error: "Security token expired. Please try again.",
      next: nextUrl || "/admin",
      username: username || "",
    });
  }

  const fail = (message) =>
    res.status(401).render("login", {
      csrfToken: token,
      error: message,
      next: nextUrl || "/admin",
      username: username || "",
    });

  if (!username || !password) {
    return fail("Please enter both a username and password.");
  }

  const user = getUserByUsername(String(username).trim());

  if (!user || !user.is_active) {
    // Do not reveal whether the username exists.
    logEvent("login_failed", username, req.ip, "Unknown or inactive username");
    return fail("Invalid username or password.");
  }

  if (isLocked(user)) {
    const minsLeft = Math.ceil((Number(user.locked_until) - Date.now()) / 60000);
    logEvent("login_failed", username, req.ip, "Account locked");
    return fail(`This account is temporarily locked due to repeated failed attempts. Try again in ${minsLeft} minute(s).`);
  }

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) {
    const { attempts } = recordFailedAttempt(user);
    logEvent("login_failed", username, req.ip, `Bad password (attempt ${attempts}/${MAX_FAILED_ATTEMPTS})`);
    const remaining = MAX_FAILED_ATTEMPTS - attempts;
    if (remaining <= 0) {
      return fail("Too many failed attempts. This account has been temporarily locked for 15 minutes.");
    }
    return fail(`Invalid username or password. ${remaining} attempt(s) remaining before lockout.`);
  }

  // success
  resetFailedAttempts(user.id);
  req.session.regenerate((err) => {
    if (err) {
      logEvent("security_event", username, req.ip, "Session regenerate failed at login: " + err.message);
      return fail("Login failed due to a server error. Please try again.");
    }
    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
    };
    req.session.remember = !!remember;
    ensureCsrfToken(req);
    logEvent("login_success", user.username, req.ip, remember ? "Remember-me enabled" : null);
    const dest = nextUrl && nextUrl.startsWith("/admin") ? nextUrl : "/admin";
    res.redirect(dest + (dest.includes("?") ? "&" : "?") + "welcome=1");
  });
});

router.post("/logout", (req, res) => {
  const username = req.session.user?.username;
  if (!verifyCsrfToken(req)) {
    return res.status(403).send("Invalid security token.");
  }
  req.session.destroy(() => {
    logEvent("logout", username, req.ip, null);
    res.clearCookie("retrocity.sid");
    res.redirect("/admin/login");
  });
});

module.exports = router;
