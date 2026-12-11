/**
 * Nebula — Fullscreen Viewer Auto
 * Opens lightbox in true browser fullscreen when enabled.
 * Uses navigationUI:"hide" where supported to reduce browser FS chrome/toasts.
 */
(function () {
  "use strict";

  var weEnteredFs = false;
  var lastOpen = false;

  function enabled() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_fullscreen_viewer_auto !== undefined) {
        var v = opts.nebula_fullscreen_viewer_auto;
        return v === true || v === "true" || v === 1 || v === "1";
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_fullscreen_viewer_auto !== undefined) {
        var v2 = window.opts.nebula_fullscreen_viewer_auto;
        return v2 === true || v2 === "true" || v2 === 1 || v2 === "1";
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_fullscreen_viewer_auto");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return false;
  }

  function fsElement() {
    return (
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement ||
      document.mozFullScreenElement ||
      null
    );
  }

  function requestFs(el) {
    if (!el) el = document.documentElement;
    var opts = { navigationUI: "hide" };
    var fn =
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen ||
      el.msRequestFullscreen ||
      el.mozRequestFullScreen;
    if (!fn) return Promise.reject(new Error("no requestFullscreen"));
    try {
      // Prefer options form; fall back if browser rejects the 2nd arg
      var ret;
      try {
        ret = fn.call(el, opts);
      } catch (eOpts) {
        ret = fn.call(el);
      }
      return ret && typeof ret.then === "function" ? ret : Promise.resolve();
    } catch (e) {
      return Promise.reject(e);
    }
  }

  function exitFs() {
    var fn =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.webkitCancelFullScreen ||
      document.msExitFullscreen ||
      document.mozCancelFullScreen;
    if (!fn) return Promise.resolve();
    try {
      var ret = fn.call(document);
      return ret && typeof ret.then === "function" ? ret : Promise.resolve();
    } catch (e) {
      return Promise.resolve();
    }
  }

  function findLightbox() {
    return (
      document.getElementById("lightboxModal") ||
      document.querySelector(".lightboxModal") ||
      document.querySelector("[id*='lightbox' i]") ||
      document.querySelector(".modal.lightbox, .lightbox")
    );
  }

  function isLightboxOpen(modal) {
    if (!modal) return false;
    try {
      var st = window.getComputedStyle(modal);
      if (st.display === "none" || st.visibility === "hidden") return false;
      if (parseFloat(st.opacity) === 0) return false;
      if (st.display === "flex" || st.display === "block" || st.display === "grid") return true;
      if (modal.classList.contains("show") || modal.classList.contains("open") || modal.classList.contains("active"))
        return true;
      var r = modal.getBoundingClientRect();
      return r.width > 40 && r.height > 40;
    } catch (e) {
      return false;
    }
  }

  function ensureFsStyles() {
    if (document.getElementById("nebula-fs-auto-styles")) return;
    var s = document.createElement("style");
    s.id = "nebula-fs-auto-styles";
    // Soften native FS affordances where CSS can reach; browsers still may show a brief Esc hint
    s.textContent = [
      "html.nebula-fs-auto-active::backdrop{background:#000}",
      ":fullscreen{background:#000}",
      ":-webkit-full-screen{background:#000}",
      /* Hide common non-standard FS hint nodes some embeds inject */
      ".nebula-fs-hint,.fullscreen-notice,[class*='fullscreen-msg'],[class*='exit-fullscreen']{",
      "  display:none !important;visibility:hidden !important;opacity:0 !important;",
      "}",
    ].join("");
    document.documentElement.appendChild(s);
  }

  function onLightboxOpened(modal) {
    if (!enabled()) return;
    ensureFsStyles();
    if (fsElement()) {
      weEnteredFs = false;
      return;
    }
    var target = modal || document.documentElement;
    requestFs(target)
      .then(function () {
        weEnteredFs = !!fsElement();
        if (weEnteredFs) document.documentElement.classList.add("nebula-fs-auto-active");
      })
      .catch(function () {
        if (target !== document.documentElement) {
          requestFs(document.documentElement)
            .then(function () {
              weEnteredFs = !!fsElement();
              if (weEnteredFs) document.documentElement.classList.add("nebula-fs-auto-active");
            })
            .catch(function () {
              weEnteredFs = false;
            });
        } else {
          weEnteredFs = false;
        }
      });
  }

  function onLightboxClosed() {
    document.documentElement.classList.remove("nebula-fs-auto-active");
    if (!weEnteredFs) return;
    weEnteredFs = false;
    if (fsElement()) exitFs().catch(function () {});
  }

  function tick() {
    if (!enabled()) {
      lastOpen = false;
      return;
    }
    var modal = findLightbox();
    var open = isLightboxOpen(modal);
    if (open && !lastOpen) onLightboxOpened(modal);
    if (!open && lastOpen) onLightboxClosed();
    lastOpen = open;
  }

  document.addEventListener(
    "click",
    function (e) {
      if (!enabled() || !lastOpen) return;
      var t = e.target;
      if (!t) return;
      if (
        t.id === "modalClose" ||
        (t.classList && (t.classList.contains("modalClose") || t.classList.contains("lightbox-close"))) ||
        (t.closest && t.closest("#modalClose, .modalClose, .lightbox-close"))
      ) {
        setTimeout(function () {
          if (!isLightboxOpen(findLightbox())) onLightboxClosed();
        }, 50);
      }
    },
    true
  );

  document.addEventListener("keydown", function (e) {
    if (!enabled()) return;
    if (e.key === "Escape" || e.keyCode === 27) {
      setTimeout(function () {
        if (!isLightboxOpen(findLightbox())) onLightboxClosed();
      }, 50);
    }
  });

  function onFsChange() {
    if (!fsElement()) {
      weEnteredFs = false;
      document.documentElement.classList.remove("nebula-fs-auto-active");
    }
  }
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);
  document.addEventListener("MSFullscreenChange", onFsChange);
  document.addEventListener("mozfullscreenchange", onFsChange);

  setInterval(tick, 250);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", tick);
  } else {
    tick();
  }
})();
