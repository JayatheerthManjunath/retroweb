/*!
 * main.js — RetroCity Homepage Engine
 * Vanilla JS. No dependencies. Handles: theming, clock/calendar, visitor
 * counter, splash screen, marquee fallback, nav toggle, back-to-top,
 * Konami code easter egg, random splash text, surprise-me / random page,
 * and the live guestbook + latest-post widgets (backed by the real
 * server API — no dummy/demo data).
 * All effects respect prefers-reduced-motion where relevant.
 */
(function () {
  "use strict";

  var STORAGE = window.localStorage;
  var THEME_KEY = "retrocity.theme";
  var VISITS_KEY = "retrocity.visits";
  var TODAY_KEY = "retrocity.visits.today";
  var TODAY_DATE_KEY = "retrocity.visits.todayDate";
  var SOUND_KEY = "retrocity.sound";

  var THEMES = ["crt", "win98", "space", "cyberpunk", "forest", "ocean"];

  var PAGES = [
    "index.html","about.html","blog/index.html","projects.html","gallery.html",
    "guestbook.html","links.html","downloads.html","contact.html","now.html",
    "uses.html","faq.html","sitemap.html"
  ];

  var SPLASH_TEXTS = [
    "Best viewed at 800x600 with a 56k modem!",
    "You are visitor number... does it even matter anymore?",
    "Warning: contains 100% recycled pixels.",
    "This page best experienced with the sound on.",
    "Now with 20% more blink tags (not really, we have standards).",
    "Powered by nostalgia and stubbornness.",
    "Hamsters not included.",
    "No cookies were harmed in the making of this site.",
    "Please disable your ad blocker for the full retro experience (jk)."
  ];

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initSplash();
    initClockAndCalendar();
    initVisitorCounter();
    initNavToggle();
    initBackToTop();
    initMarqueeFallback();
    initKonami();
    initRandomButtons();
    initSplashTextRotation();
    initSoundToggle();
    initGuestbookForm();
    initGuestbookWall();
    initLatestPostWidget();
    initActiveNavLink();
    initLastUpdated();
  });

  /* ---------------- THEME SWITCHER ---------------- */
  function initTheme() {
    var saved = STORAGE.getItem(THEME_KEY) || "crt";
    applyTheme(saved);
    document.querySelectorAll("[data-theme-picker]").forEach(function (sel) {
      sel.value = saved;
      sel.addEventListener("change", function () {
        applyTheme(sel.value);
      });
    });
  }
  function applyTheme(name) {
    if (THEMES.indexOf(name) === -1) name = "crt";
    document.body.setAttribute("data-theme", name);
    STORAGE.setItem(THEME_KEY, name);
    document.querySelectorAll("[data-theme-picker]").forEach(function (sel) {
      sel.value = name;
    });
  }

  /* ---------------- SPLASH / INTRO SCREEN ---------------- */
  function initSplash() {
    var overlay = document.getElementById("splash-overlay");
    if (!overlay) return;
    var seen = STORAGE.getItem("retrocity.splashSeen");
    if (seen) {
      overlay.remove();
      return;
    }
    var enterBtn = overlay.querySelector("[data-enter-site]");
    if (enterBtn) {
      enterBtn.addEventListener("click", function () {
        STORAGE.setItem("retrocity.splashSeen", "1");
        overlay.style.display = "none";
      });
    }
  }

  /* ---------------- CLOCK + CALENDAR ---------------- */
  function initClockAndCalendar() {
    var clockEl = document.getElementById("mini-clock");
    var calEl = document.getElementById("mini-calendar");
    if (clockEl) {
      tickClock();
      setInterval(tickClock, 1000);
    }
    function tickClock() {
      var d = new Date();
      clockEl.textContent = d.toLocaleTimeString();
    }
    if (calEl) {
      var now = new Date();
      calEl.textContent = now.toLocaleDateString(undefined, {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
      });
    }
  }

  /* ---------------- VISITOR COUNTER ----------------
   * NOTE: this is a per-browser demo counter (localStorage), not a real
   * global visitor count. Wire it to a server-side counter before launch
   * if you need accurate site-wide numbers — see server/README-ADMIN.md.
   */
  function initVisitorCounter() {
    var counterEls = document.querySelectorAll("[data-visitor-counter]");
    var todayEls = document.querySelectorAll("[data-visitor-today]");
    if (!counterEls.length && !todayEls.length) return;

    var total = parseInt(STORAGE.getItem(VISITS_KEY) || "0", 10);
    var todayDate = STORAGE.getItem(TODAY_DATE_KEY);
    var todayCount = parseInt(STORAGE.getItem(TODAY_KEY) || "0", 10);
    var currentDate = new Date().toDateString();

    var sessionKey = "retrocity.countedThisSession";
    if (!sessionStorage.getItem(sessionKey)) {
      total += 1;
      if (todayDate !== currentDate) {
        todayDate = currentDate;
        todayCount = 0;
      }
      todayCount += 1;
      STORAGE.setItem(VISITS_KEY, String(total));
      STORAGE.setItem(TODAY_KEY, String(todayCount));
      STORAGE.setItem(TODAY_DATE_KEY, todayDate);
      sessionStorage.setItem(sessionKey, "1");
    }

    var padded = String(total).padStart(8, "0");
    counterEls.forEach(function (el) { el.textContent = padded; });
    todayEls.forEach(function (el) { el.textContent = todayCount; });
  }

  /* ---------------- MOBILE NAV TOGGLE ---------------- */
  function initNavToggle() {
    var toggle = document.querySelector(".nav-toggle");
    var list = document.querySelector(".main-nav ul");
    if (!toggle || !list) return;
    toggle.addEventListener("click", function () {
      var isOpen = list.classList.toggle("open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
  }

  /* ---------------- BACK TO TOP ---------------- */
  function initBackToTop() {
    var btn = document.querySelector(".back-to-top");
    if (!btn) return;
    window.addEventListener("scroll", function () {
      btn.classList.toggle("show", window.scrollY > 400);
    });
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      btn.blur();
    });
  }

  /* ---------------- MARQUEE FALLBACK (accessible, respects reduced motion) --- */
  function initMarqueeFallback() {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) return;
    document.querySelectorAll("marquee").forEach(function (m) {
      m.setAttribute("scrollamount", "0");
      m.style.whiteSpace = "normal";
    });
  }

  /* ---------------- KONAMI CODE EASTER EGG ---------------- */
  function initKonami() {
    var seq = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
    var pos = 0;
    document.addEventListener("keydown", function (e) {
      var key = e.key;
      if (key === seq[pos]) {
        pos++;
        if (pos === seq.length) {
          pos = 0;
          triggerKonami();
        }
      } else {
        pos = (key === seq[0]) ? 1 : 0;
      }
    });
  }
  function triggerKonami() {
    var box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.style.cssText = "position:fixed;inset:0;background:#000;color:#0f0;z-index:99999;display:flex;align-items:center;justify-content:center;font-family:'Lucida Console',monospace;font-size:1.4rem;text-align:center;padding:20px;white-space:pre-wrap;";
    box.textContent = "★彡 KONAMI CODE ACCEPTED 彡★\n\nYou unlocked the CYBERPUNK theme + 30 extra lives.\n\n(click anywhere to close)";
    box.addEventListener("click", function () { box.remove(); });
    document.body.appendChild(box);
    applyTheme("cyberpunk");
  }

  /* ---------------- RANDOM PAGE / SURPRISE ME ---------------- */
  function initRandomButtons() {
    document.querySelectorAll("[data-random-page]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var choice = PAGES[Math.floor(Math.random() * PAGES.length)];
        window.location.href = resolvePath(choice);
      });
    });
  }
  function resolvePath(target) {
    // pages are referenced relative to site root; adjust if we're inside /blog/
    var inBlog = window.location.pathname.indexOf("/blog/") !== -1;
    if (inBlog && target.indexOf("blog/") !== 0) return "../" + target;
    if (inBlog && target.indexOf("blog/") === 0) return "../" + target;
    return target;
  }

  /* ---------------- RANDOM SPLASH TEXT (logo subtitle) ---------------- */
  function initSplashTextRotation() {
    var el = document.querySelector("[data-splash-text]");
    if (!el) return;
    el.textContent = SPLASH_TEXTS[Math.floor(Math.random() * SPLASH_TEXTS.length)];
  }

  /* ---------------- SOUND TOGGLE (never autoplay) ---------------- */
  function initSoundToggle() {
    var toggle = document.querySelector("[data-sound-toggle]");
    var audio = document.getElementById("bg-midi");
    if (!toggle || !audio) return;
    var enabled = STORAGE.getItem(SOUND_KEY) === "on";
    updateLabel();
    toggle.addEventListener("click", function () {
      enabled = !enabled;
      STORAGE.setItem(SOUND_KEY, enabled ? "on" : "off");
      if (enabled) { audio.play().catch(function(){}); } else { audio.pause(); }
      updateLabel();
    });
    function updateLabel() {
      toggle.textContent = enabled ? "🔊 Music: ON" : "🔇 Music: OFF";
      toggle.setAttribute("aria-pressed", enabled ? "true" : "false");
    }
  }

  /* ---------------- GUESTBOOK (real server-backed, no dummy data) ----------------
   * Submissions POST to /api/guestbook and land in the admin moderation
   * queue (pending) before appearing publicly. The wall below only ever
   * renders entries an administrator has approved.
   */
  function apiBase() {
    // Works whether the page is served from the site root or /blog/...
    var inSubdir = window.location.pathname.indexOf("/blog/") !== -1;
    return inSubdir ? "../../api" : "api";
  }

  function initGuestbookForm() {
    var form = document.getElementById("guestbook-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.elements["name"].value.trim();
      var message = form.elements["message"].value.trim();
      var website2 = form.elements["website2"] ? form.elements["website2"].value : "";
      var status = document.getElementById("guestbook-status");
      var submitBtn = form.querySelector('button[type="submit"]');

      if (!name || !message) {
        if (status) status.textContent = "Please fill in your name and a message, friend!";
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      if (status) status.textContent = "Sending…";

      fetch(apiBase() + "/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name, message: message, website2: website2 }),
      })
        .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (result) {
          if (result.ok && result.data.ok) {
            form.reset();
            if (status) status.textContent = "Thanks for signing, " + name + "! ✨ Your entry will appear once approved by an admin.";
          } else {
            if (status) status.textContent = (result.data && result.data.error) || "Something went wrong. Please try again.";
          }
        })
        .catch(function () {
          if (status) status.textContent = "Couldn't reach the server. Please try again in a moment.";
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  function initGuestbookWall() {
    var wall = document.getElementById("guestbook-wall");
    if (!wall) return;
    var limit = wall.getAttribute("data-guestbook-limit");
    var url = apiBase() + "/guestbook" + (limit ? "?limit=" + encodeURIComponent(limit) : "");
    fetch(url)
      .then(function (res) { return res.json(); })
      .then(function (entries) {
        wall.innerHTML = "";
        if (limit) entries = entries.slice(0, parseInt(limit, 10));
        if (!entries || !entries.length) {
          wall.innerHTML = '<p style="font-family:var(--font-mono);font-size:13px;opacity:0.8;">No messages yet — be the first to sign! ✍️</p>';
          return;
        }
        entries.forEach(function (entry) {
          var div = document.createElement("div");
          div.className = "win98-window";
          var when = entry.created_at ? new Date(entry.created_at.replace(" ", "T") + "Z").toLocaleDateString() : "";
          div.innerHTML =
            '<div class="win-titlebar"><span>' + escapeHtml(entry.name) + (when ? " — " + escapeHtml(when) : "") + '</span></div>' +
            '<div class="win-body">' + escapeHtml(entry.message) + '</div>';
          wall.appendChild(div);
        });
      })
      .catch(function () {
        wall.innerHTML = '<p style="font-family:var(--font-mono);font-size:13px;opacity:0.8;">Couldn\'t load guestbook entries right now.</p>';
      });
  }

  function escapeHtml(str) {
    var d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  /* ---------------- LATEST POST WIDGET (homepage "Featured Article" / news) ---
   * Pulls the single most recent PUBLISHED post from the real database via
   * /api/posts/latest. Shows a clean empty state if nothing is published
   * yet — no fake/dummy article is ever shown.
   */
  function initLatestPostWidget() {
    var containers = document.querySelectorAll("[data-latest-post]");
    if (!containers.length) return;
    fetch(apiBase() + "/posts/latest")
      .then(function (res) { return res.json(); })
      .then(function (post) {
        containers.forEach(function (el) {
          if (!post) {
            el.innerHTML = '<p style="opacity:0.8;">No posts published yet — check back soon!</p>';
            return;
          }
          el.innerHTML =
            '<h3 style="margin-top:0;"><a href="blog/posts/' + encodeURIComponent(post.slug) + '.html">' + escapeHtml(post.title) + '</a></h3>' +
            (post.excerpt ? "<p>" + escapeHtml(post.excerpt) + "</p>" : "") +
            '<p><a href="blog/posts/' + encodeURIComponent(post.slug) + '.html">Read the full article →</a></p>';
        });
      })
      .catch(function () {
        containers.forEach(function (el) {
          el.innerHTML = '<p style="opacity:0.8;">Couldn\'t load the latest post right now.</p>';
        });
      });
  }

  /* ---------------- ACTIVE NAV LINK ---------------- */
  function initActiveNavLink() {
    var path = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".main-nav a").forEach(function (a) {
      var href = a.getAttribute("href").split("/").pop();
      if (href === path) a.setAttribute("aria-current", "page");
    });
  }

  /* ---------------- LAST UPDATED / VERSION STAMP ---------------- */
  function initLastUpdated() {
    document.querySelectorAll("[data-build-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }
})();
