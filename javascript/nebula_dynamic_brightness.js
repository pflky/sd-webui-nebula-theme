/**
 * Nebula UI Dynamic Brightness
 *
 * Uses a fixed full-viewport overlay (same strategy as Nebula UI Brightness)
 * so Gradio dropdown positioning is unaffected, and open menus still sit under
 * the veil (pointer-events: none).
 *
 * The slider→strength curve is non-linear (same family as the old per-element
 * luminance curve, evaluated at a mid luminance) so dimming/brightening is
 * softer near the extremes than a pure linear overlay.
 */
(function () {
  "use strict";

  var LAYER_ID = "nebula-ui-dynamic-brightness-layer";
  var timer = null;

  function readOpt(key, fallback) {
    try {
      if (typeof opts !== "undefined" && opts && opts[key] !== undefined && opts[key] !== null) return opts[key];
    } catch (e) {}
    try {
      if (window.opts && window.opts[key] !== undefined && window.opts[key] !== null) return window.opts[key];
    } catch (e2) {}
    var root = document.getElementById("setting_" + key);
    if (root) {
      var input = root.querySelector('input[type="range"]') || root.querySelector("input");
      if (input) {
        var n = parseFloat(input.value);
        if (isFinite(n)) return n;
      }
    }
    return fallback;
  }

  /**
   * Same mult curve as before at L≈0.35 (typical dark UI mid-tone):
   * darkening softens relative to linear; brightening softens for “already bright”.
   */
  function multiplierFor(slider, L) {
    var t = (slider - 50) / 50;
    if (t < -1) t = -1;
    if (t > 1) t = 1;
    if (Math.abs(t) < 0.01) return 1;
    L = Math.max(0, Math.min(1, L));
    if (t < 0) return 1 + t * (0.12 + 0.48 * L);
    return 1 + t * (0.48 - 0.36 * L);
  }

  function ensureLayer() {
    var layer = document.getElementById(LAYER_ID);
    if (!layer) {
      layer = document.createElement("div");
      layer.id = LAYER_ID;
      layer.setAttribute("aria-hidden", "true");
      document.documentElement.appendChild(layer);
    }
    return layer;
  }

  function clearLegacyFilters() {
    document.querySelectorAll("[data-nebula-dyn-bright]").forEach(function (el) {
      el.style.removeProperty("filter");
      el.removeAttribute("data-nebula-dyn-bright");
    });
  }

  function apply() {
    clearLegacyFilters();
    var slider = parseFloat(readOpt("nebula_ui_dynamic_brightness", 50));
    if (!isFinite(slider)) slider = 50;

    var layer = ensureLayer();
    layer.style.pointerEvents = "none";
    layer.style.position = "fixed";
    layer.style.inset = "0";
    layer.style.zIndex = "99991"; // just above linear UI brightness layer (99990)
    layer.style.transition = "opacity 0.12s ease";

    if (Math.abs(slider - 50) < 0.5) {
      layer.style.opacity = "0";
      layer.style.display = "none";
      return;
    }

    var mult = multiplierFor(slider, 0.35);
    layer.style.display = "block";

    if (mult < 1) {
      layer.style.background = "#000000";
      layer.style.mixBlendMode = "normal";
      layer.style.opacity = String(Math.max(0, Math.min(0.65, 1 - mult)));
    } else {
      layer.style.background = "#ffffff";
      layer.style.mixBlendMode = "soft-light";
      layer.style.opacity = String(Math.max(0, Math.min(0.7, (mult - 1) / 0.45 * 0.55)));
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(apply, 40);
  }

  function boot() {
    apply();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(boot);
  } catch (e) {}
  try {
    onUiUpdate(schedule);
  } catch (e2) {}
  try {
    onOptionsChanged(schedule);
  } catch (e3) {}

  document.addEventListener(
    "input",
    function (e) {
      var t = e.target;
      if (!t) return;
      var id = (t.id || "") + " " + ((t.closest && t.closest("[id]") && t.closest("[id]").id) || "");
      if (/nebula_ui_dynamic_brightness/i.test(id)) schedule();
    },
    true
  );
  document.addEventListener(
    "change",
    function (e) {
      var t = e.target;
      if (!t) return;
      var id = (t.id || "") + " " + ((t.closest && t.closest("[id]") && t.closest("[id]").id) || "");
      if (/nebula_ui_dynamic_brightness/i.test(id)) schedule();
    },
    true
  );

  setInterval(function () {
    var v = parseFloat(readOpt("nebula_ui_dynamic_brightness", 50));
    if (isFinite(v) && Math.abs(v - 50) >= 0.5) apply();
  }, 3000);
})();
