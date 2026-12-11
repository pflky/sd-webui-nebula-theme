/**
 * Nebula image brightness — two independent controls:
 *
 * 1) Quicksetting / opts "nebula_img_brightness" — linear filter on galleries,
 *    img2img inputs, PNG Info, fullscreen, etc.
 *
 * 2) Under-gallery strip (☾ ── ☀) — dynamic luminance-based curve, only on
 *    that tab's gallery images; does not drive the quicksetting.
 */
(function () {
  "use strict";

  var PAIRS = [
    { gallery: "txt2img_gallery", host: "nebula-img-bright-host-txt2img", local: 50 },
    { gallery: "img2img_gallery", host: "nebula-img-bright-host-img2img", local: 50 },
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

  var lumCache = {};
  var localValues = { txt2img_gallery: 50, img2img_gallery: 50 };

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
    var n = parseFloat(readOpt("nebula_img_brightness_offset_y", -10));
    return isFinite(n) ? n : 0;
  }

  function quicksettingValue() {
    var n = parseFloat(readOpt("nebula_img_brightness", 50));
    if (!isFinite(n)) n = 50;
    return Math.max(0, Math.min(100, n));
  }

  /** Linear curve for quicksetting */
  function linearFactor(v) {
    var n = parseFloat(v);
    if (!isFinite(n)) n = 50;
    return 0.4 + (n / 100) * 1.2;
  }

  /** Dynamic curve (same as UI Dynamic Brightness) for under-gallery slider */
  function dynamicMultiplier(slider, L) {
    var t = (slider - 50) / 50;
    if (t < -1) t = -1;
    if (t > 1) t = 1;
    if (Math.abs(t) < 0.01) return 1;
    L = Math.max(0, Math.min(1, L));
    if (t < 0) return 1 + t * (0.12 + 0.48 * L);
    return 1 + t * (0.48 - 0.36 * L);
  }

  function linChannel(u) {
    u /= 255;
    return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
  }

  function sampleImageLuminance(img) {
    var key = img.currentSrc || img.src || "";
    if (key && lumCache[key] !== undefined) return lumCache[key];
    var L = 0.35;
    try {
      if (!img.complete || img.naturalWidth < 1) return L;
      var w = Math.min(64, img.naturalWidth);
      var h = Math.min(64, img.naturalHeight);
      var canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return L;
      ctx.drawImage(img, 0, 0, w, h);
      var data = ctx.getImageData(0, 0, w, h).data;
      var sum = 0;
      var n = 0;
      for (var i = 0; i < data.length; i += 16) {
        if (data[i + 3] < 16) continue;
        sum += 0.2126 * linChannel(data[i]) + 0.7152 * linChannel(data[i + 1]) + 0.0722 * linChannel(data[i + 2]);
        n++;
      }
      if (n > 0) L = sum / n;
    } catch (e) {
      L = 0.35;
    }
    if (key) lumCache[key] = L;
    return L;
  }

  function composeFilter(linearSlider, dynamicSlider, img) {
    var parts = [];
    if (Math.abs(linearSlider - 50) >= 0.5) {
      parts.push("brightness(" + linearFactor(linearSlider).toFixed(4) + ")");
    }
    if (Math.abs(dynamicSlider - 50) >= 0.5) {
      var L = sampleImageLuminance(img);
      parts.push("brightness(" + dynamicMultiplier(dynamicSlider, L).toFixed(4) + ")");
    }
    return parts.length ? parts.join(" ") : "";
  }

  function paintImg(img, linearSlider, dynamicSlider) {
    if (!img || img.tagName !== "IMG") return;
    var r = img.getBoundingClientRect();
    if (r.width > 0 && r.width < 32 && r.height < 32) return;

    var filter = composeFilter(linearSlider, dynamicSlider, img);
    if (!filter) {
      img.style.removeProperty("filter");
      img.removeAttribute("data-nebula-img-bright");
      return;
    }
    img.style.setProperty("filter", filter, "important");
    img.setAttribute("data-nebula-img-bright", "1");

    if (!img.complete) {
      img.addEventListener(
        "load",
        function onLoad() {
          img.removeEventListener("load", onLoad);
          var src = img.currentSrc || img.src || "";
          if (src) delete lumCache[src];
          // re-apply for this gallery context
          applyAll();
        },
        { once: true }
      );
    }
  }

  function galleryKey(galleryId) {
    return galleryId;
  }

  function dynamicForGallery(galleryId) {
    var v = localValues[galleryId];
    if (!isFinite(v)) v = 50;
    return v;
  }

  function applyLinearEverywhere() {
    var linear = quicksettingValue();
    IMAGE_ROOTS.forEach(function (sel) {
      try {
        document.querySelectorAll(sel).forEach(function (el) {
          var imgs = el.tagName === "IMG" ? [el] : el.querySelectorAll("img");
          imgs.forEach(function (img) {
            // Gallery imgs may also have dynamic — handled in applyGalleryDynamic
            var inTxt = img.closest("#txt2img_gallery, #txt2img_gallery_container");
            var inImg = img.closest("#img2img_gallery, #img2img_gallery_container");
            var dyn = 50;
            if (inTxt) dyn = dynamicForGallery("txt2img_gallery");
            else if (inImg) dyn = dynamicForGallery("img2img_gallery");
            paintImg(img, linear, dyn);
          });
        });
      } catch (e) {}
    });
    document
      .querySelectorAll(
        "body > .lightbox, body > [class*='lightbox'], body > [id*='lightbox'], #lightboxModal, .modal img, dialog img"
      )
      .forEach(function (el) {
        if (el.tagName === "IMG") paintImg(el, linear, 50);
        else el.querySelectorAll("img").forEach(function (img) {
          paintImg(img, linear, 50);
        });
      });
  }

  function applyGalleryDynamic(galleryId) {
    var gallery = document.getElementById(galleryId);
    if (!gallery) return;
    var linear = quicksettingValue();
    var dyn = dynamicForGallery(galleryId);
    gallery.querySelectorAll("img").forEach(function (img) {
      paintImg(img, linear, dyn);
    });
  }

  function applyAll() {
    applyLinearEverywhere();
    applyGalleryDynamic("txt2img_gallery");
    applyGalleryDynamic("img2img_gallery");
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
      left.title = "Darker (dynamic)";

      var input = document.createElement("input");
      input.type = "range";
      input.min = "0";
      input.max = "100";
      input.step = "1";
      input.value = String(localValues[pair.gallery] || 50);
      input.className = "nebula-img-bright-slider";
      input.title = "Gallery image brightness (dynamic, independent of Quicksettings)";

      var right = document.createElement("span");
      right.className = "nebula-img-bright-icon";
      right.textContent = "☀";
      right.title = "Brighter (dynamic)";

      host.appendChild(left);
      host.appendChild(input);
      host.appendChild(right);

      if (gallery.parentNode) gallery.parentNode.insertBefore(host, gallery.nextSibling);

      input.addEventListener("input", function () {
        localValues[pair.gallery] = parseFloat(input.value) || 50;
        applyGalleryDynamic(pair.gallery);
      });
    } else if (host.previousElementSibling !== gallery && gallery.parentNode) {
      gallery.parentNode.insertBefore(host, gallery.nextSibling);
    }

    host.style.display = "";
    host.style.position = "relative";
    host.style.top = offsetY() + "px";
    var inputEl = host.querySelector("input");
    if (inputEl && String(inputEl.value) !== String(localValues[pair.gallery])) {
      // keep strip position; don't yank from quicksetting
      inputEl.value = String(localValues[pair.gallery] || 50);
    }
  }

  function boot() {
    PAIRS.forEach(ensure);
    applyAll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(boot);
  } catch (e) {}
  try {
    onUiUpdate(boot);
  } catch (e2) {}
  try {
    onOptionsChanged(function () {
      applyAll();
      boot();
    });
  } catch (e3) {}

  document.addEventListener(
    "input",
    function (e) {
      var t = e.target;
      if (!t) return;
      var id = (t.id || "") + " " + ((t.closest && t.closest("[id]") && t.closest("[id]").id) || "");
      // Only quicksetting — do not treat under-gallery slider as nebula_img_brightness
      if (/setting_nebula_img_brightness[^_]|nebula_img_brightness"/i.test(id) || t.closest("#setting_nebula_img_brightness")) {
        applyAll();
      }
      if (/nebula_img_brightness_slider_enabled|nebula_img_brightness_offset/i.test(id)) boot();
    },
    true
  );

  document.addEventListener(
    "click",
    function () {
      applyAll();
      requestAnimationFrame(applyAll);
      setTimeout(applyAll, 50);
    },
    true
  );

  setInterval(boot, 2000);
})();
