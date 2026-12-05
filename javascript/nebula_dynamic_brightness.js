/**
 * Nebula UI Dynamic Brightness
 * Non-linear per-element brightness from computed color luminance:
 *  - When darkening: darker elements change less, lighter elements dim more
 *  - When brightening: lighter elements change less, darker elements brighten more
 * Skips images / galleries / media (same idea as linear UI brightness).
 */
(function () {
  "use strict";

  var ATTR = "data-nebula-dyn-bright";
  var timer = null;

  var SKIP_SEL = [
    "img",
    "video",
    "canvas",
    "svg",
    "#txt2img_gallery",
    "#img2img_gallery",
    "#txt2img_gallery_container",
    "#img2img_gallery_container",
    "#img2img_image",
    "#img2img_sketch",
    "#img2maskimg",
    "#pnginfo_image",
    "#extras_image",
    "#lightboxModal",
    ".lightbox",
    ".gradio-gallery",
    ".image-container",
    "#nebula-img-bright-host-txt2img",
    "#nebula-img-bright-host-img2img",
  ].join(",");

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

  function parseColor(str) {
    if (!str || str === "transparent" || str === "rgba(0, 0, 0, 0)") return null;
    var m = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (m) return { r: +m[1], g: +m[2], b: +m[3] };
    if (str[0] === "#" && (str.length === 7 || str.length === 4)) {
      var h = str.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
    }
    return null;
  }

  function luminance(c) {
    // sRGB relative luminance
    function lin(u) {
      u /= 255;
      return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  }

  function elementLuminance(el) {
    var st = window.getComputedStyle(el);
    var bg = parseColor(st.backgroundColor);
    var fg = parseColor(st.color);
    // Prefer background when opaque-ish
    if (bg) {
      var aMatch = st.backgroundColor.match(/rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)/i);
      var a = aMatch ? parseFloat(aMatch[1]) : 1;
      if (a >= 0.15) return luminance(bg);
    }
    if (fg) return luminance(fg);
    return 0.25; // neutral dark-ui default
  }

  /**
   * slider 0..100, L 0..1 → brightness multiplier
   * t = (slider-50)/50 in [-1,1]
   * darkening (t<0): mult = 1 + t * (0.12 + 0.48 * L)   // low L → small change
   * brightening (t>0): mult = 1 + t * (0.48 - 0.36 * L) // high L → small change
   */
  function multiplierFor(slider, L) {
    var t = (slider - 50) / 50;
    if (t < -1) t = -1;
    if (t > 1) t = 1;
    if (Math.abs(t) < 0.01) return 1;
    L = Math.max(0, Math.min(1, L));
    if (t < 0) {
      return 1 + t * (0.12 + 0.48 * L);
    }
    return 1 + t * (0.48 - 0.36 * L);
  }

  function shouldSkip(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.closest && el.closest(SKIP_SEL)) return true;
    if (el.matches && el.matches(SKIP_SEL)) return true;
    return false;
  }

  function clearAll() {
    document.querySelectorAll("[" + ATTR + "]").forEach(function (el) {
      el.style.removeProperty("filter");
      el.removeAttribute(ATTR);
    });
  }

  function apply() {
    var slider = parseFloat(readOpt("nebula_ui_dynamic_brightness", 50));
    if (!isFinite(slider)) slider = 50;

    clearAll();
    if (Math.abs(slider - 50) < 0.5) return;

    var root = document.querySelector(".gradio-container") || document.body;
    if (!root) return;

    // Candidates: elements that define a visible surface or text block
    var nodes = root.querySelectorAll(
      "button, input, select, textarea, label, .block, .form, .panel, .tabitem, " +
        ".gradio-column, .gradio-row, .wrap, .wrap-inner, .token, " +
        ".tabs, .tab-nav, footer, #quicksettings, #txt2img_settings, #img2img_settings, " +
        "#txt2img_results, #img2img_results, .svelte-frame, [class*='block']"
    );

    var seen = new Set();
    nodes.forEach(function (el) {
      if (shouldSkip(el)) return;
      if (seen.has(el)) return;
      // Skip if any ancestor already got a dyn filter (avoid compounding)
      var p = el.parentElement;
      var skip = false;
      while (p && p !== root) {
        if (p.hasAttribute && p.hasAttribute(ATTR)) {
          skip = true;
          break;
        }
        p = p.parentElement;
      }
      if (skip) return;

      var r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;

      var L = elementLuminance(el);
      var mult = multiplierFor(slider, L);
      if (Math.abs(mult - 1) < 0.01) return;

      el.style.setProperty("filter", "brightness(" + mult.toFixed(4) + ")");
      el.setAttribute(ATTR, String(mult.toFixed(3)));
      seen.add(el);
    });
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(apply, 50);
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
