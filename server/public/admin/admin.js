/*! admin.js — vanilla JS for the RetroCity admin dashboard (no dependencies) */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    initShowPassword();
    initCapsLockIndicator();
    initConfirmForms();
    initBulkSelectAll();
    initAdminTheme();
    initLoadingStateOnSubmit();
  });

  function initShowPassword() {
    document.querySelectorAll("[data-toggle-password]").forEach(function (btn) {
      var targetId = btn.getAttribute("data-toggle-password");
      var input = document.getElementById(targetId);
      if (!input) return;
      btn.addEventListener("click", function () {
        var isPw = input.type === "password";
        input.type = isPw ? "text" : "password";
        btn.textContent = isPw ? "Hide" : "Show";
        btn.setAttribute("aria-pressed", isPw ? "true" : "false");
      });
    });
  }

  function initCapsLockIndicator() {
    var pwInputs = document.querySelectorAll("[data-capslock-watch]");
    pwInputs.forEach(function (input) {
      var indicatorId = input.getAttribute("data-capslock-watch");
      var indicator = document.getElementById(indicatorId);
      if (!indicator) return;
      input.addEventListener("keyup", function (e) {
        var on = e.getModifierState && e.getModifierState("CapsLock");
        indicator.textContent = on ? "⚠ Caps Lock is ON" : "";
      });
    });
  }

  function initConfirmForms() {
    document.querySelectorAll("[data-confirm]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        var msg = form.getAttribute("data-confirm") || "Are you sure?";
        if (!window.confirm(msg)) e.preventDefault();
      });
    });
  }

  function initBulkSelectAll() {
    document.querySelectorAll("[data-select-all]").forEach(function (master) {
      var scope = document.querySelector(master.getAttribute("data-select-all"));
      if (!scope) return;
      master.addEventListener("change", function () {
        scope.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
          cb.checked = master.checked;
        });
      });
    });
  }

  function initAdminTheme() {
    var KEY = "retrocity.admin.theme";
    var saved = localStorage.getItem(KEY) || "win98";
    document.body.setAttribute("data-admin-theme", saved);
    document.querySelectorAll("[data-admin-theme-picker]").forEach(function (sel) {
      sel.value = saved;
      sel.addEventListener("change", function () {
        document.body.setAttribute("data-admin-theme", sel.value);
        localStorage.setItem(KEY, sel.value);
      });
    });
  }

  function initLoadingStateOnSubmit() {
    document.querySelectorAll("form[data-loading-label]").forEach(function (form) {
      form.addEventListener("submit", function () {
        var btn = form.querySelector('button[type="submit"]');
        if (btn && !btn.disabled) {
          btn.disabled = true;
          btn.dataset.originalText = btn.textContent;
          btn.textContent = form.getAttribute("data-loading-label");
        }
      });
    });
  }
})();
