/**
 * Nebula — Reload UI screen
 * Lifecycle matches classic: stay up until UI is ready, then dismiss.
 * Visuals: Welcome animation in reload mode ("RELOADING...", no Skip).
 */
(function () {
  "use strict";

  var FLAG = "nebula_ui_reloading";
  var FLAG_TS = "nebula_ui_reloading_ts";

  function featureEnabled() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_reload_screen !== undefined) {
        var v = opts.nebula_reload_screen;
        return !(v === false || v === "false" || v === 0 || v === "0");
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_reload_screen !== undefined) {
        var v2 = window.opts.nebula_reload_screen;
        return !(v2 === false || v2 === "false" || v2 === 0 || v2 === "0");
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_reload_screen");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return true;
  }

  function isReloadFlag() {
    try {
      return sessionStorage.getItem(FLAG) === "1";
    } catch (e) {
      return false;
    }
  }
  function setReloadFlag() {
    try {
      sessionStorage.setItem(FLAG, "1");
      sessionStorage.setItem(FLAG_TS, String(Date.now()));
    } catch (e) {}
  }
  function clearReloadFlag() {
    try {
      sessionStorage.removeItem(FLAG);
      sessionStorage.removeItem(FLAG_TS);
    } catch (e) {}
  }

  function ensureStyles() {
    if (document.getElementById("nebula-reload-styles")) return;
    var s = document.createElement("style");
    s.id = "nebula-reload-styles";
    s.textContent =
      "html.nebula-reloading{background:#05060c !important}" +
      "html.nebula-reloading body{background:#05060c !important}";
    document.documentElement.appendChild(s);
  }

  function showLoader() {
    if (!featureEnabled() && !isReloadFlag()) return;
    ensureStyles();
    document.documentElement.classList.add("nebula-reloading");

    function startWelcome() {
      if (typeof window.nebulaPlayWelcomeScreen !== "function") return false;
      var existing = document.getElementById("nebula-welcome-root");
      if (existing && existing.getAttribute("data-nebula-welcome-mode") === "reload") {
        return true;
      }
      try {
        window.nebulaPlayWelcomeScreen({
          mode: "reload",
          onDone: function () {
            document.documentElement.classList.remove("nebula-reloading");
            clearReloadFlag();
          },
        });
        return true;
      } catch (e) {
        return false;
      }
    }

    if (startWelcome()) return;
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      if (startWelcome() || tries > 60) clearInterval(t);
    }, 50);
  }

  function finishLoader() {
    try {
      if (typeof window.nebulaFinishWelcomeReload === "function") {
        window.nebulaFinishWelcomeReload();
        return;
      }
    } catch (e) {}
    var root = document.getElementById("nebula-welcome-root");
    if (root) {
      root.classList.add("nebula-welcome-exit");
      setTimeout(function () {
        try {
          if (root.parentNode) root.parentNode.removeChild(root);
        } catch (e2) {}
        document.documentElement.classList.remove("nebula-reloading");
        clearReloadFlag();
      }, 750);
    } else {
      document.documentElement.classList.remove("nebula-reloading");
      clearReloadFlag();
    }
  }

  function labelLooksLikeReload(text) {
    text = (text || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!text) return false;
    if (text.indexOf("reload") >= 0) return true;
    if (text.indexOf("restart ui") >= 0) return true;
    if (text.indexOf("apply and restart") >= 0) return true;
    return false;
  }

  function isReloadControl(el) {
    if (!el) return false;
    var btn = el.closest
      ? el.closest("button, a, [role='button'], input[type='button'], input[type='submit']")
      : el;
    if (!btn) return false;
    var id = (btn.id || "") + " " + (btn.getAttribute("elem_id") || "");
    if (/reload|restart/i.test(id)) return true;
    var label = btn.textContent || btn.value || btn.getAttribute("aria-label") || "";
    return labelLooksLikeReload(label);
  }

  function armReloadIntercept() {
    document.addEventListener(
      "click",
      function (e) {
        if (!featureEnabled()) return;
        if (!isReloadControl(e.target)) return;
        setReloadFlag();
        showLoader();
      },
      true
    );
  }

  function runPrewarmThen(cb) {
    var done = false;
    function once() {
      if (done) return;
      done = true;
      try {
        cb();
      } catch (e) {}
    }
    try {
      if (typeof window.__nebulaPrewarmUiChrome === "function") {
        window.__nebulaPrewarmUiChrome(once);
        setTimeout(once, 4000);
        return;
      }
    } catch (e) {}
    setTimeout(once, 400);
  }

  function bootAfterReload() {
    if (!isReloadFlag()) return;
    if (!featureEnabled()) {
      clearReloadFlag();
      document.documentElement.classList.remove("nebula-reloading");
      return;
    }
    showLoader();

    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      finishLoader();
    }

    // Dismiss as soon as UI is ready — no extra 2s / settle hold from the old black-hole exit
    try {
      onUiLoaded(function () {
        finish();
        // Prewarm in the background; does not delay dismissing the overlay
        try {
          runPrewarmThen(function () {});
        } catch (eP) {}
      });
    } catch (e) {
      setTimeout(finish, 2500);
    }
    // Safety only
    setTimeout(finish, 18000);
  }

  function boot() {
    armReloadIntercept();
    bootAfterReload();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  try {
    if (typeof onUiLoaded === "function") {
      onUiLoaded(function () {
        armReloadIntercept();
      });
    }
  } catch (e) {}
})();
