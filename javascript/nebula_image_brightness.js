/**
 * Nebula image brightness — galleries, img2img, PNG Info, fullscreen (instant).
 */
(function () {
  "use strict";

  var PAIRS = [
    { gallery: "txt2img_gallery", host: "nebula-img-bright-host-txt2img" },
    { gallery: "img2img_gallery", host: "nebula-img-bright-host-img2img" },
  ];

  var IMAGE_ROOTS = [
    "#txt2img_gallery",
    "#img2img_gallery",
    "#txt2img_gallery_container",
    "#img2img_gallery_container",
    "#img2img_image",
    "#img2img_sketch",
    "#img2maskimg",
    "#img_inpaint_base",
    "#img_inpaint_mask",
    "#pnginfo_image",
    "#extras_image",
    "#lightboxModal",
    ".lightbox",
    "[id*='lightbox']",
    "[class*='lightbox']",
    "[class*='fullscreen']",
  ];

  function readOpt(key, fallback) {
    try {
      if (typeof opts !== "undefined" && opts && opts[key] !== undefined && opts[key] !== null) return opts[key];
    } catch (e) {}
    try {
      if (window.opts && window.opts[key] !== undefined && window.opts[key] !== null) return window.opts[key];
    } catch (e2) {}
    var root = document.getElementById("setting_" + key);
    if (root) {
      var input =
        root.querySelector('input[type="range"]') ||
        root.querySelector('input[type="number"]') ||
        root.querySelector('input[type="checkbox"]') ||
        root.querySelector("input");
      if (input) {
        if (input.type === "checkbox") return !!input.checked;
        var n = parseFloat(input.value);
        if (isFinite(n)) return n;
        return input.value;
      }
    }
    return fallback;
  }

  function sliderEnabled() {
    var v = readOpt("nebula_img_brightness_slider_enabled", true);
    return !(v === false || v === "false" || v === 0 || v === "0");
  }

  function offsetY() {
    var n = parseFloat(readOpt("nebula_img_brightness_offset_y", 0));
    return isFinite(n) ? n : 0;
  }

  function globalValue() {
    var n = parseFloat(readOpt("nebula_img_brightness", 50));
    if (!isFinite(n)) n = 50;
    return Math.max(0, Math.min(100, n));
  }

  function factorFromValue(v) {
    var n = parseFloat(v);
    if (!isFinite(n)) n = 50;
    return 0.4 + (n / 100) * 1.2;
  }

  function paintImg(img, value) {
    if (!img || img.tagName !== "IMG") return;
    var r = img.getBoundingClientRect();
    // allow not-yet-laid-out fullscreen imgs (0 size briefly)
    if (r.width > 0 && r.width < 32 && r.height < 32) return;
    img.style.setProperty("filter", "brightness(" + factorFromValue(value) + ")", "important");
    img.setAttribute("data-nebula-img-bright", "1");
  }

  function applyFilterToImgs(root, value) {
    if (!root) return;
    if (root.tagName === "IMG") {
      paintImg(root, value);
      return;
    }
    root.querySelectorAll("img").forEach(function (img) {
      paintImg(img, value);
    });
  }

  function applyAll(value) {
    IMAGE_ROOTS.forEach(function (sel) {
      try {
        document.querySelectorAll(sel).forEach(function (el) {
          applyFilterToImgs(el, value);
        });
      } catch (e) {}
    });
    // Body-level fullscreen portals
    document
      .querySelectorAll(
        "body > .lightbox, body > [class*='lightbox'], body > [id*='lightbox'], #lightboxModal, .modal img, dialog img, body img[style*='max-width'], body .gradio-image img"
      )
      .forEach(function (el) {
        if (el.tagName === "IMG") paintImg(el, value);
        else applyFilterToImgs(el, value);
      });
    // Any img already marked or large centered preview
    document.querySelectorAll("img[data-nebula-img-bright]").forEach(function (img) {
      paintImg(img, value);
    });
    PAIRS.forEach(function (pair) {
      var host = document.getElementById(pair.host);
      if (host) {
        var input = host.querySelector("input");
        if (input && String(input.value) !== String(value)) input.value = String(value);
      }
    });
  }

  function ensure(pair) {
    var gallery = document.getElementById(pair.gallery);
    if (!gallery) return;

    var enabled = sliderEnabled();
    var host = document.getElementById(pair.host);

    if (!enabled) {
      if (host) host.style.display = "none";
      return;
    }

    if (!host) {
      host = document.createElement("div");
      host.id = pair.host;
      host.className = "nebula-img-bright-host";

      var left = document.createElement("span");
      left.className = "nebula-img-bright-icon";
      left.textContent = "☾";
      left.title = "Darker";

      var input = document.createElement("input");
      input.type = "range";
      input.min = "0";
      input.max = "100";
      input.step = "1";
      input.value = String(globalValue());
      input.className = "nebula-img-bright-slider";

      var right = document.createElement("span");
      right.className = "nebula-img-bright-icon";
      right.textContent = "☀";
      right.title = "Brighter";

      host.appendChild(left);
      host.appendChild(input);
      host.appendChild(right);

      if (gallery.parentNode) gallery.parentNode.insertBefore(host, gallery.nextSibling);

      input.addEventListener("input", function () {
        applyAll(input.value);
        try {
          if (window.opts) opts.nebula_img_brightness = parseFloat(input.value);
        } catch (e) {}
      });
    } else if (host.previousElementSibling !== gallery && gallery.parentNode) {
      gallery.parentNode.insertBefore(host, gallery.nextSibling);
    }

    host.style.display = "";
    host.style.position = "relative";
    host.style.top = offsetY() + "px";
  }

  function boot() {
    PAIRS.forEach(ensure);
    applyAll(globalValue());
  }

  // Instant fullscreen: observe DOM for lightbox / modal images
  function observeFullscreen() {
    if (document.documentElement.dataset.nebulaBrightObs) return;
    document.documentElement.dataset.nebulaBrightObs = "1";
    var obs = new MutationObserver(function (mutations) {
      var need = false;
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.addedNodes && m.addedNodes.length) need = true;
        if (m.type === "attributes" && m.target && m.target.tagName === "IMG") need = true;
        if (need) break;
      }
      if (need) applyAll(globalValue());
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src", "class", "style", "srcset"],
    });
  }

  // Capture clicks that open fullscreen
  document.addEventListener(
    "click",
    function () {
      applyAll(globalValue());
      requestAnimationFrame(function () {
        applyAll(globalValue());
      });
      setTimeout(function () {
        applyAll(globalValue());
      }, 0);
      setTimeout(function () {
        applyAll(globalValue());
      }, 50);
    },
    true
  );

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(function () {
      boot();
      observeFullscreen();
    });
  } catch (e) {
    observeFullscreen();
  }
  try {
    onUiUpdate(boot);
  } catch (e2) {}
  try {
    onOptionsChanged(boot);
  } catch (e3) {}

  document.addEventListener(
    "input",
    function (e) {
      var t = e.target;
      if (!t) return;
      var id = (t.id || "") + " " + ((t.closest && t.closest("[id]") && t.closest("[id]").id) || "");
      if (/nebula_img_brightness/i.test(id)) {
        var v = parseFloat(t.value);
        if (isFinite(v)) applyAll(v);
        boot();
      }
    },
    true
  );

  observeFullscreen();
  setInterval(boot, 2000);
})();
