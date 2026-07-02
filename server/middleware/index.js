const { verifyCsrfToken, roleAtLeast, logEvent } = require("../lib/auth");

/** Require an authenticated admin-portal session. Redirects to login otherwise. */
function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  const wantsJson = req.headers.accept && req.headers.accept.includes("application/json");
  if (wantsJson) return res.status(401).json({ error: "Not authenticated" });
  return res.redirect("/admin/login?next=" + encodeURIComponent(req.originalUrl));
}

/** Require a minimum role rank (admin > editor > moderator > contributor > viewer). */
function requireRole(minRole) {
  return (req, res, next) => {
    const user = req.session && req.session.user;
    if (!user) return res.redirect("/admin/login");
    if (!roleAtLeast(user.role, minRole)) {
      return res.status(403).render("error", {
        title: "Forbidden",
        message: `Your role (${user.role}) does not have permission to access this page.`,
        user,
      });
    }
    next();
  };
}

/** CSRF protection for all state-changing requests (double-submit token). */
function csrfProtect(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (!verifyCsrfToken(req)) {
    logEvent("security_event", req.session?.user?.username, req.ip, "CSRF token mismatch on " + req.originalUrl);
    return res.status(403).send("Invalid or missing CSRF token. Please refresh the page and try again.");
  }
  next();
}

module.exports = { requireAuth, requireRole, csrfProtect };
