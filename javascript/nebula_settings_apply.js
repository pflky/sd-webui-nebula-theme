/**
 * Nebula settings: accents, custom CSS, UI brightness (UI chrome only), chip flags.
 * Glow color may be hex from ColorPicker — converted to rgba for box-shadow.
 */
(function () {
  "use strict";

  var DEFAULTS = {
    nebula_color_generate: "#167e92",
    nebula_color_generate_hover: "#1a9bb0",
    nebula_color_generate_glow: "rgba(34, 211, 238, 0.35)",
    nebula_color_slider_thumb: "#7dd3e8",
    nebula_color_slider_track: "#2a2a38",
    nebula_color_tab_selected: "#22d3ee",
    nebula_color_chip_text: "#22d3ee",
    nebula_color_progress: "#0891b2",
    nebula_color_progress_end: "#22d3ee",
    nebula_color_dropdown_hover: "rgba(34, 211, 238, 0.15)",
    nebula_color_dropdown_selected: "rgba(34, 211, 238, 0.12)",
    nebula_color_dropdown_selected_text: "#22d3ee",
    nebula_ui_brightness: 50,
    nebula_chips_enabled: true,
    nebula_chips_hide_tags: false,
    nebula_chips_step: 0.1,
    nebula_chips_scale: 100,
    nebula_chips_offset_y: 0,
    nebula_minimalist_fullscreen: true,
    nebula_creators_touch: false,
    nebula_custom_css_enabled: false,
    nebula_custom_css: "",
  };

  function hexToRgba(hex, alpha) {
    if (alpha === undefined || alpha === null) alpha = 0.35;
    if (!hex) return "rgba(34, 211, 238, " + alpha + ")";
    var h = String(hex).trim();
    if (/^rgba?\(/i.test(h)) return h;
    if (h[0] === "#") h = h.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length === 8) {
      // #RRGGBBAA
      alpha = Math.round((parseInt(h.slice(6, 8), 16) / 255) * 1000) / 1000;
      h = h.slice(0, 6);
    }
    if (h.length !== 6) return "rgba(34, 211, 238, " + alpha + ")";
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    if (![r, g, b].every(isFinite)) return "rgba(34, 211, 238, " + alpha + ")";
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }

  function readFromOpts(key) {
    try {
      if (typeof opts !== "undefined" && opts && opts[key] !== undefined && opts[key] !== null && opts[key] !== "")
        return opts[key];
    } catch (e) {}
    try {
      if (window.opts && window.opts[key] !== undefined && window.opts[key] !== null && window.opts[key] !== "")
        return window.opts[key];
    } catch (e2) {}
    return undefined;
  }

  function readFromDom(key) {
    var root = document.getElementById("setting_" + key);
    if (!root) {
      // quicksettings sometimes uses different ids
      root =
        document.getElementById(key) ||
        document.querySelector('[id*="setting_' + key + '"]') ||
        document.querySelector('[id*="' + key + '"]');
    }
    if (!root) return undefined;
    var input = null;
    if (root.matches && (root.matches("input") || root.matches("textarea"))) input = root;
    else {
      input =
        root.querySelector('input[type="range"]') ||
        root.querySelector('input[type="number"]') ||
        root.querySelector('input[type="color"]') ||
        root.querySelector('input[type="text"]') ||
        root.querySelector("input") ||
        root.querySelector("textarea");
    }
    if (!input) return undefined;
    if (input.type === "checkbox") return !!input.checked;
    if (input.type === "range" || input.type === "number") {
      var n = parseFloat(input.value);
      return isFinite(n) ? n : undefined;
    }
    return input.value;
  }

  function getOpt(key) {
    var v = readFromOpts(key);
    if (v === undefined) v = readFromDom(key);
    if (v === undefined || v === null || v === "") v = DEFAULTS[key];
    return v;
  }

  function ensureStyle(id) {
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      (document.head || document.documentElement).appendChild(el);
    }
    return el;
  }

  function brightnessFactor(v) {
    var n = parseFloat(v);
    if (!isFinite(n)) n = 50;
    n = Math.max(0, Math.min(100, n));
    // 0 → 0.55, 50 → 1.0, 100 → 1.45
    return 0.55 + (n / 100) * 0.9;
  }

  /**
   * UI brightness without dimming generated / uploaded images:
   * filter cannot be undone on children, so we target chrome roots that
   * do not contain the gallery / image editors.
   */
  var BRIGHT_SELECTORS = [
    "#quicksettings",
    "#tabs > .tab-nav",
    "#txt2img_settings",
    "#img2img_settings",
    "#txt2img_results .generating",
    ".toprow",
    "#txt2img_toprow",
    "#img2img_toprow",
    "#txt2img_actions_column",
    "#img2img_actions_column",
    "#txt2img_generate_box",
    "#img2img_generate_box",
    "#txt2img_tools",
    "#img2img_tools",
    "#txt2img_script_container",
    "#img2img_script_container",
    "#settings",
    "#settings_content",
    "footer",
    ".footer",
  ];

  var IMAGE_ZONE_SELECTORS = [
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
    "#txt2img_gallery_container",
    ".image-container",
    ".gradio-gallery",
    "#nebula-img-bright-host-txt2img",
    "#nebula-img-bright-host-img2img",
  ];

  function clearBrightnessFilters() {
    document.querySelectorAll("[data-nebula-bright]").forEach(function (el) {
      el.style.removeProperty("filter");
      el.removeAttribute("data-nebula-bright");
    });
  }

  function applyUiBrightness(factor) {
    clearBrightnessFilters();
    if (Math.abs(factor - 1) < 0.01) return;

    // Prefer left settings columns when present
    var extra = [];
    ["txt2img", "img2img"].forEach(function (prefix) {
      var settings = document.getElementById(prefix + "_settings");
      if (settings) extra.push(settings);
      // prompt column parent without gallery
      var prompt = document.getElementById(prefix + "_prompt");
      if (prompt) {
        var col = prompt.closest(".column, .gr-column, [class*='column']");
        if (col && !col.querySelector("#" + prefix + "_gallery")) extra.push(col);
      }
    });

    var seen = new Set();
    function paint(el) {
      if (!el || seen.has(el)) return;
      // Skip if this node IS or CONTAINS an image zone
      for (var i = 0; i < IMAGE_ZONE_SELECTORS.length; i++) {
        try {
          if (el.matches && el.matches(IMAGE_ZONE_SELECTORS[i])) return;
          if (el.querySelector && el.querySelector(IMAGE_ZONE_SELECTORS[i])) {
            // If it contains gallery, don't filter the whole thing — filter safe children only
            Array.prototype.forEach.call(el.children || [], function (ch) {
              var safe = true;
              for (var j = 0; j < IMAGE_ZONE_SELECTORS.length; j++) {
                if (
                  (ch.matches && ch.matches(IMAGE_ZONE_SELECTORS[j])) ||
                  (ch.querySelector && ch.querySelector(IMAGE_ZONE_SELECTORS[j]))
                ) {
                  safe = false;
                  break;
                }
              }
              if (safe) paint(ch);
            });
            return;
          }
        } catch (e) {}
      }
      seen.add(el);
      el.style.setProperty("filter", "brightness(" + factor + ")");
      el.setAttribute("data-nebula-bright", "1");
    }

    BRIGHT_SELECTORS.forEach(function (sel) {
      try {
        document.querySelectorAll(sel).forEach(paint);
      } catch (e) {}
    });
    extra.forEach(paint);

    // Broad pass: top-level main columns that aren't image-only
    try {
      var main = document.querySelector(".gradio-container") || document.body;
      if (main) {
        Array.prototype.forEach.call(main.children, function (ch) {
          paint(ch);
        });
      }
    } catch (e3) {}
  }

  function apply() {
    var gen = String(getOpt("nebula_color_generate") || DEFAULTS.nebula_color_generate);
    var genH = String(getOpt("nebula_color_generate_hover") || DEFAULTS.nebula_color_generate_hover);
    var glow = hexToRgba(String(getOpt("nebula_color_generate_glow") || DEFAULTS.nebula_color_generate_glow), 0.35);
    var thumb = String(getOpt("nebula_color_slider_thumb") || DEFAULTS.nebula_color_slider_thumb);
    var track = String(getOpt("nebula_color_slider_track") || DEFAULTS.nebula_color_slider_track);
    var tab = String(getOpt("nebula_color_tab_selected") || DEFAULTS.nebula_color_tab_selected);
    var chipText = String(getOpt("nebula_color_chip_text") || DEFAULTS.nebula_color_chip_text);
    var progressStart = String(getOpt("nebula_color_progress") || DEFAULTS.nebula_color_progress);
    var progressEnd = String(getOpt("nebula_color_progress_end") || DEFAULTS.nebula_color_progress_end);
    var ddHover = String(getOpt("nebula_color_dropdown_hover") || DEFAULTS.nebula_color_dropdown_hover);
    var ddSel = String(getOpt("nebula_color_dropdown_selected") || DEFAULTS.nebula_color_dropdown_selected);
    var ddSelText = String(getOpt("nebula_color_dropdown_selected_text") || DEFAULTS.nebula_color_dropdown_selected_text);
    var chipScalePct = parseFloat(getOpt("nebula_chips_scale"));
    if (!isFinite(chipScalePct)) chipScalePct = 100;
    var chipScale = Math.max(0.5, Math.min(2, chipScalePct / 100));
    var chipOff = parseFloat(getOpt("nebula_chips_offset_y"));
    if (!isFinite(chipOff)) chipOff = 0;
    var bright = getOpt("nebula_ui_brightness");
    var bf = brightnessFactor(bright);

    var accentCss =
      ":root, .dark, .gradio-container, .gradio-container.dark {\n" +
      "  --nb-btn-primary: " + gen + " !important;\n" +
      "  --nb-btn-primary-hover: " + genH + " !important;\n" +
      "  --nb-accent-glow: " + glow + " !important;\n" +
      "  --nb-thumb: " + thumb + " !important;\n" +
      "  --nb-track: " + track + " !important;\n" +
      "  --nb-accent: " + tab + " !important;\n" +
      "  --nb-chip-text: " + chipText + " !important;\n" +
      "  --slider-color: " + thumb + " !important;\n" +
      "  --slider-color-dark: " + thumb + " !important;\n" +
      "  --color-accent: " + tab + " !important;\n" +
      "  --nebula-ui-bright: " + bf + ";\n" +
      "}\n" +
      "#txt2img_generate, #img2img_generate, button#txt2img_generate, button#img2img_generate,\n" +
      ".gradio-button.primary, button.primary {\n" +
      "  background: " + gen + " !important;\n" +
      "  background-color: " + gen + " !important;\n" +
      "}\n" +
      "#txt2img_generate:hover, #img2img_generate:hover,\n" +
      ".gradio-button.primary:hover, button.primary:hover {\n" +
      "  background: " + genH + " !important;\n" +
      "  background-color: " + genH + " !important;\n" +
      "  box-shadow: 0 0 20px " + glow + ", 0 2px 8px rgba(0,0,0,0.35) !important;\n" +
      "}\n" +
      "input[type=range]::-webkit-slider-runnable-track { background: " + track + " !important; }\n" +
      "input[type=range]::-moz-range-track { background: " + track + " !important; }\n" +
      "input[type=range]::-webkit-slider-thumb { background: " + thumb + " !important; }\n" +
      "input[type=range]::-moz-range-thumb { background: " + thumb + " !important; }\n" +
      ".tabs > .tab-nav button.selected, .gradio-tabs > .tab-nav button.selected,\n" +
      '.tabs > .tab-nav button[aria-selected="true"] {\n' +
      "  color: " + tab + " !important;\n" +
      "  border-bottom-color: " + tab + " !important;\n" +
      "}\n" +
      ".progress, .progressDiv .progress, div.progress {\n" +
      "  background: linear-gradient(90deg, " + progressStart + ", " + progressEnd + ") !important;\n" +
      "  background-color: " + progressEnd + " !important;\n" +
      "}\n" +
      ".gradio-dropdown ul.options li:hover, .gradio-dropdown .options .item:hover,\n" +
      '.gradio-dropdown [role="option"]:hover {\n' +
      "  background: " + ddHover + " !important;\n" +
      "}\n" +
      '.gradio-dropdown ul.options li[aria-selected="true"], .gradio-dropdown .options .item.selected,\n' +
      '.gradio-dropdown [role="option"][aria-selected="true"] {\n' +
      "  background: " + ddSel + " !important;\n" +
      "  color: " + ddSelText + " !important;\n" +
      "}\n" +
      "html body .nebula-lora-name, html body span.nebula-lora-name {\n" +
      "  color: " + chipText + " !important;\n" +
      "}\n" +
      "html body .nebula-lora-chips, html body div.nebula-lora-chips {\n" +
      (chipOff
        ? "  position: relative !important;\n  top: " + chipOff + "px !important;\n"
        : "  position: static !important;\n  top: auto !important;\n") +
      "}\n" +
      "html body .nebula-lora-chip, html body div.nebula-lora-chip {\n" +
      "  font-size: calc(0.85rem * " + chipScale + ") !important;\n" +
      "  padding: calc(4px * " + chipScale + ") calc(6px * " + chipScale + ") calc(4px * " + chipScale + ") calc(10px * " + chipScale + ") !important;\n" +
      "  gap: calc(6px * " + chipScale + ") !important;\n" +
      "  border-width: 1px !important;\n" +
      "  border-style: solid !important;\n" +
      "}\n" +
      "html body .nebula-lora-name {\n" +
      "  max-width: calc(14rem * " + chipScale + ") !important;\n" +
      "  font-size: inherit !important;\n" +
      "}\n" +
      "html body .nebula-lora-btn, html body button.nebula-lora-btn {\n" +
      "  width: calc(22px * " + chipScale + ") !important;\n" +
      "  height: calc(22px * " + chipScale + ") !important;\n" +
      "  min-width: calc(22px * " + chipScale + ") !important;\n" +
      "  min-height: calc(22px * " + chipScale + ") !important;\n" +
      "  font-size: calc(1.05rem * " + chipScale + ") !important;\n" +
      "}\n" +
      "html body .nebula-lora-weight, html body input.nebula-lora-weight {\n" +
      "  width: calc(3.8rem * " + chipScale + ") !important;\n" +
      "  min-width: calc(3.8rem * " + chipScale + ") !important;\n" +
      "  height: calc(22px * " + chipScale + ") !important;\n" +
      "  font-size: calc(0.8rem * " + chipScale + ") !important;\n" +
      "}\n" +
      "html body .nebula-lora-remove, html body button.nebula-lora-remove {\n" +
      "  width: calc(22px * " + chipScale + ") !important;\n" +
      "  height: calc(22px * " + chipScale + ") !important;\n" +
      "  font-size: calc(1rem * " + chipScale + ") !important;\n" +
      "}\n";
ensureStyle("nebula-accent-overrides").textContent = accentCss;
    // Direct paint — Gradio sometimes sets inline/muted styles on this span only
    // Direct DOM apply so scale wins over extension stylesheet order
    document.querySelectorAll(".nebula-lora-chips").forEach(function (host) {
      if (chipOff) {
        host.style.setProperty("position", "relative", "important");
        host.style.setProperty("top", chipOff + "px", "important");
      } else {
        host.style.removeProperty("position");
        host.style.removeProperty("top");
      }
    });
    document.querySelectorAll(".nebula-lora-chip").forEach(function (chip) {
      chip.style.setProperty("font-size", "calc(0.85rem * " + chipScale + ")", "important");
      chip.style.setProperty(
        "padding",
        "calc(4px * " + chipScale + ") calc(6px * " + chipScale + ") calc(4px * " + chipScale + ") calc(10px * " + chipScale + ")",
        "important"
      );
      chip.style.setProperty("gap", "calc(6px * " + chipScale + ")", "important");
      chip.style.setProperty("border-width", "1px", "important");
    });
    document.querySelectorAll(".nebula-lora-btn").forEach(function (btn) {
      btn.style.setProperty("width", "calc(22px * " + chipScale + ")", "important");
      btn.style.setProperty("height", "calc(22px * " + chipScale + ")", "important");
      btn.style.setProperty("font-size", "calc(1.05rem * " + chipScale + ")", "important");
    });
    document.querySelectorAll(".nebula-lora-weight").forEach(function (inp) {
      inp.style.setProperty("width", "calc(3.8rem * " + chipScale + ")", "important");
      inp.style.setProperty("min-width", "calc(3.8rem * " + chipScale + ")", "important");
      inp.style.setProperty("height", "calc(22px * " + chipScale + ")", "important");
      inp.style.setProperty("font-size", "calc(0.8rem * " + chipScale + ")", "important");
    });
    document.querySelectorAll(".nebula-lora-remove").forEach(function (btn) {
      btn.style.setProperty("width", "calc(22px * " + chipScale + ")", "important");
      btn.style.setProperty("height", "calc(22px * " + chipScale + ")", "important");
      btn.style.setProperty("font-size", "calc(1rem * " + chipScale + ")", "important");
    });
    document.querySelectorAll(".nebula-lora-name").forEach(function (el) {
      el.style.setProperty("color", chipText, "important");
      el.style.setProperty("max-width", "calc(14rem * " + chipScale + ")", "important");
    });
    applyUiBrightness(bf);

    // Optional feature CSS (Custom CSS is applied last so it can override these)
    var miniOn = getOpt("nebula_minimalist_fullscreen");
    var miniEnabled = !(miniOn === false || miniOn === "false" || miniOn === 0 || miniOn === "0");
    ensureStyle("nebula-minimalist-fullscreen").textContent = miniEnabled ? "\n.modalClose:hover,\n.modalClose:focus,\n.modalSave:hover,\n.modalSave:focus,\n.modalZoom:hover,\n.modalZoom:focus {\n  color: var(--colorFillSecondary) !important;\n  visibility: hidden;\n}\n.modalPrev,\n.modalNext {\n  transform: scale(1);\n}\n.modalPrev {\n  margin-left: 12px;\n}\n.modalNext {\n  margin-right: 19px;\n}\n#modalImage {\n  position: relative;\n  height: 100vh;\n  transform: scale(1) !important;\n}\n.modalTileImage,\n.modalClose,\n.modalSave,\n.modalZoom,\n.modalPrev,\n.modalNext {\n  transform: scale(1) !important;\n  color: transparent !important;\n  visibility: hidden;\n}\n.modalClose:hover,\n.modalSave:hover,\n.modalZoom:hover,\n.modalTileImage:hover,\n.modalPrev:hover,\n.modalNext:hover {\n  color: white !important;\n  visibility: hidden;\n}\n.modalZoom {\n  display: none;\n}\n#modal_save {\n  display: none !important;\n}\n#modal_toggle_live_preview {\n  display: none !important;\n}\n.modalTileImage {\n  transform: scale(1) !important;\n  z-index: 999;\n}\n.modalClose {\n  z-index: 999;\n}\n#lightboxModal {\n  background-color: black !important;\n}\n#lightboxModal .gradio-container {\n  background: transparent !important;\n}\n" : "";

    var touchOn = getOpt("nebula_creators_touch");
    var touchEnabled = touchOn === true || touchOn === "true" || touchOn === 1 || touchOn === "1";
    ensureStyle("nebula-creators-touch").textContent = touchEnabled ? "\n#html_log_txt2img > div > p.time,\n#html_log_img2img > div > p.time,\n#html_log_txt2img > div > p.vram,\n#html_log_img2img > div > p.vram {\n  font-size: 1.5em;\n}\n#html_info_txt2img,\n#html_info_img2img {\n  display: none;\n}\n\n#html_log_txt2img > div > div > div,\n#html_log_img2img > div > div > div {\n  font-size: 1.5em;\n}\n#image_buttons_txt2img {\n  display: none;\n}\n#image_buttons_img2img {\n  display: none;\n}\n#paste {\n  display: none;\n}\n#txt2img_clear_prompt {\n  display: none;\n}\n#txt2img_style_apply {\n  display: none;\n}\n#txt2img_styles_edit_button {\n  display: none;\n}\ninput.svelte-1f354aw,\ntextarea.svelte-1f354aw,\n.gradio-textbox input,\n.gradio-textbox textarea {\n  font-size: 1.5em !important;\n}\n.gradio-dropdown ul.options {\n  font-size: 1.2em !important;\n}\n#forge_ui_dtype {\n  display: none;\n}\n" : "";

    var customOn = getOpt("nebula_custom_css_enabled");
    var custom = getOpt("nebula_custom_css");
    if (customOn === true || customOn === "true" || customOn === 1 || customOn === "1") {
      ensureStyle("nebula-custom-css").textContent = String(custom || "");
    } else {
      ensureStyle("nebula-custom-css").textContent = "";
    }

    var en = getOpt("nebula_chips_enabled");
    var ht = getOpt("nebula_chips_hide_tags");
    window.nebulaChipSettings = {
      enabled: !(en === false || en === "false" || en === 0 || en === "0"),
      hideTags: ht === true || ht === "true" || ht === 1 || ht === "1",
      step: parseFloat(getOpt("nebula_chips_step")) || 0.1,
    };
  }

  window.nebulaApplySettings = apply;

  function boot() {
    apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(function () {
      apply();
      setTimeout(apply, 400);
      setTimeout(apply, 1500);
    });
  } catch (e) {}
  try {
    onOptionsChanged(apply);
  } catch (e2) {}

  document.addEventListener(
    "input",
    function (e) {
      var t = e.target;
      if (!t) return;
      var id = (t.id || "") + " " + ((t.closest && t.closest("[id]") && t.closest("[id]").id) || "");
      if (/nebula_/i.test(id) || /setting_nebula/i.test(id)) apply();
    },
    true
  );
  document.addEventListener(
    "change",
    function (e) {
      var t = e.target;
      if (!t) return;
      var id = (t.id || "") + " " + ((t.closest && t.closest("[id]") && t.closest("[id]").id) || "");
      if (/nebula_/i.test(id) || /setting_nebula/i.test(id)) apply();
    },
    true
  );
  setInterval(apply, 2500);
})();
