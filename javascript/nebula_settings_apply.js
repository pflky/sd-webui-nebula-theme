/**
 * Nebula settings: accents, custom CSS, UI brightness (UI chrome only), chip flags.
 * Glow color may be hex from ColorPicker — converted to rgba for box-shadow.
 */
(function () {
  "use strict";

  // Hide Nebula settings panel until its nav item is selected (prevents Paths bleed)
  try {
    var early = document.getElementById("nebula-hide-nebula-settings-early");
    if (!early) {
      early = document.createElement("style");
      early.id = "nebula-hide-nebula-settings-early";
      early.textContent =
        "#settings_nebula_theme:not(.nebula-settings-visible){display:none!important;}";
      (document.head || document.documentElement).appendChild(early);
    }
  } catch (eEarly) {}

  // Apply extension/settings style flags ASAP so first paint can use CSS rules
  try {
    document.documentElement.classList.add("nebula-style-extensions");
    document.documentElement.classList.add("nebula-style-other-settings");
  } catch (eBoot) {}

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
    nebula_ui_dynamic_brightness: 50,
    nebula_img_brightness: 50,
    nebula_img_brightness_slider_enabled: true,
    nebula_img_brightness_offset_y: -10,
    nebula_chips_enabled: true,
    nebula_chips_hide_tags: true,
    nebula_chips_step: 0.1,
    nebula_chips_scale: 100,
    nebula_chips_offset_y: 0,
    nebula_fullscreen_viewer_auto: false,
    nebula_minimalist_fullscreen: true,
    nebula_hide_diffusion_low_bits: false,
    nebula_hide_styles_tools_buttons: false,
    nebula_hide_image_buttons: false,
    nebula_minimalist_gen_info: false,
    nebula_creators_touch: false,
    nebula_style_other_settings: true,
    nebula_style_extensions: true,
    nebula_checkpoint_refresh_icon: "🔄",
    nebula_checkpoint_refresh_icon_size: 0,
    nebula_checkpoint_refresh_icon_color: "#22d3ee",
    nebula_hide_footer: false,
    nebula_pnginfo_preview_size: true,
    nebula_pnginfo_accent_bar: false,
    nebula_pnginfo_cards: true,
    nebula_pnginfo_comfy: true,
    nebula_pnginfo_accent: "#22d3ee",
    nebula_pnginfo_title_color: "#22d3ee",
    nebula_font_prompt: 0,
    nebula_font_size_sampler_dd: 0,
    nebula_font_styles_chip: 0,
    nebula_font_styles_dropdown_list: 0,
    nebula_prompt_min_height: 0,
    nebula_sampler_text_margin_y: 0,
    nebula_styles_chip_stylize: false,
    nebula_styles_chip_color_text: "#22d3ee",
    nebula_styles_chip_color_border: "#2e2e3c",
    nebula_styles_chip_color_bg: "#12121a",
    nebula_forge_toolbar_scale: 100,
    nebula_reload_screen: true,
    nebula_welcome_screen: true,
    nebula_welcome_every_launch: false,
    nebula_grid_gallery: true,
    nebula_grid_gallery_accent: "#22d3ee",
    nebula_grid_gallery_fill: true,
    nebula_grid_gallery_fit_all: true,
    nebula_hide_bg_gradient: false,
    nebula_restore_all_defaults: false,
    nebula_colors_restore_defaults: false,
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
      root =
        document.getElementById(key) ||
        document.querySelector('[id="setting_' + key + '"]');
    }
    if (!root) return undefined;
    var input = null;
    if (root.matches && (root.matches("input") || root.matches("textarea") || root.matches("select"))) {
      input = root;
    } else if (/color/i.test(key)) {
      input =
        root.querySelector('input[type="color"]') ||
        root.querySelector('input[type="text"]') ||
        root.querySelector("input");
    } else {
      // Prefer checked radio (Radio components) before range/checkbox
      input =
        root.querySelector('input[type="radio"]:checked') ||
        root.querySelector('input[type="checkbox"]') ||
        root.querySelector('input[type="range"]') ||
        root.querySelector('input[type="number"]') ||
        root.querySelector("select") ||
        root.querySelector('input[type="text"]') ||
        root.querySelector("input") ||
        root.querySelector("textarea");
    }
    if (!input) return undefined;
    if (input.type === "checkbox") return !!input.checked;
    if (input.type === "radio") return input.value;
    if (input.type === "range" || input.type === "number") {
      var n = parseFloat(input.value);
      return isFinite(n) ? n : undefined;
    }
    return input.value;
  }

  function getOpt(key) {
    var v = readFromOpts(key);
    var dom = readFromDom(key);
    if (typeof dom === "boolean") {
      v = dom;
    } else if (typeof dom === "number" && isFinite(dom)) {
      v = dom;
    } else if (dom !== undefined && dom !== null && dom !== "") {
      v = dom;
    } else if (v === undefined || v === null || v === "") {
      v = DEFAULTS[key];
    }
    return v;
  }


  /** Visual section cards inside Settings → Nebula Theme (single page). */
  var NEBULA_SETTING_GROUPS = [
    {
      title: "LoRA chips",
      keys: [
        "nebula_chips_enabled",
        "nebula_chips_hide_tags",
        "nebula_chips_step",
        "nebula_chips_scale",
        "nebula_chips_offset_y",
        "nebula_color_chip_text",
      ],
    },
    {
      title: "Brightness",
      keys: [
        "nebula_ui_brightness",
        "nebula_ui_dynamic_brightness",
        "nebula_img_brightness",
        "nebula_img_brightness_slider_enabled",
        "nebula_img_brightness_offset_y",
      ],
    },
    {
      title: "Colors",
      keys: [
        "nebula_color_generate",
        "nebula_color_generate_hover",
        "nebula_color_generate_glow",
        "nebula_color_slider_thumb",
        "nebula_color_slider_track",
        "nebula_color_tab_selected",
        "nebula_color_progress",
        "nebula_color_progress_end",
        "nebula_color_dropdown_hover",
        "nebula_color_dropdown_selected",
        "nebula_color_dropdown_selected_text",
        "nebula_colors_restore_defaults",
      ],
    },
    {
      title: "Typography",
      keys: ["nebula_font_prompt", "nebula_font_size_sampler_dd", "nebula_font_styles_chip", "nebula_font_styles_dropdown_list", "nebula_prompt_min_height", "nebula_sampler_text_margin_y"],
    },
    {
      title: "Styles chips",
      keys: [
        "nebula_styles_chip_stylize",
        "nebula_styles_chip_color_text",
        "nebula_styles_chip_color_border",
        "nebula_styles_chip_color_bg",
      ],
    },
    {
      title: "PNG Info",
      keys: [
        "nebula_pnginfo_cards",
        "nebula_pnginfo_comfy",
        "nebula_pnginfo_accent_bar",
        "nebula_pnginfo_accent",
        "nebula_pnginfo_title_color",
        "nebula_pnginfo_preview_size",
      ],
    },
    {
      title: "Interface",
      keys: [
        "nebula_forge_toolbar_scale",
        "nebula_reload_screen",
        "nebula_welcome_screen",
        "nebula_welcome_every_launch",
        "nebula_grid_gallery",
        "nebula_grid_gallery_accent",
        "nebula_grid_gallery_fill",
        "nebula_grid_gallery_fit_all",
        "nebula_hide_bg_gradient",
        "nebula_fullscreen_viewer_auto",
        "nebula_minimalist_fullscreen",
        "nebula_hide_footer",
        "nebula_style_other_settings",
        "nebula_style_extensions",
        "nebula_checkpoint_refresh_icon",
        "nebula_checkpoint_refresh_icon_size",
        "nebula_checkpoint_refresh_icon_color",
        "nebula_hide_diffusion_low_bits",
        "nebula_hide_styles_tools_buttons",
        "nebula_hide_image_buttons",
        "nebula_minimalist_gen_info",
        "nebula_creators_touch",
      ],
    },
    {
      title: "Advanced",
      keys: ["nebula_custom_css_enabled", "nebula_custom_css", "nebula_restore_all_defaults"],
    },
  ];


  /**
   * Center #settings_nebula_theme in the full Settings view (left nav + content),
   * not only within the right-hand pane.
   */
  /**
   * Optical center of Nebula settings relative to the full Settings page
   * (left category list + content). Content-only centering sits too far right;
   * shift left by ~half the nav width.
   */
  /**
   * True screen centering for Nebula Theme settings.
   * Aligns the settings block to the viewport center so the left Settings
   * category list and any outer chrome left/right of the Settings tab are
   * all taken into account — not merely centering inside the right pane.
   */
  function isSettingsContentPanel(el) {
    if (!el || !el.id || el.id.indexOf("settings_") !== 0) return false;
    // Never touch top-level chrome / nav / action bars
    if (el.id === "settings" || el.id === "tab_settings") return false;
    if (/show_all|search|submit|save|reload|apply/i.test(el.id)) return false;
    // Content panels hold one or more individual setting_* controls
    if (!el.querySelector || !el.querySelector('[id^="setting_"]')) return false;
    // Left category list often has many text links but no setting_ options — already excluded
    // Skip panels that are clearly the settings menu (role/tablist)
    if (el.getAttribute("role") === "tablist") return false;
    if (el.classList && (el.classList.contains("tabs") || el.classList.contains("tab-nav"))) return false;
    // Apply / Reload button rows: contain those buttons, few or no setting rows in a thin bar
    var text = (el.textContent || "").slice(0, 200);
    if (/Apply settings/i.test(text) && /Reload UI/i.test(text) && el.querySelectorAll('[id^="setting_"]').length < 3) {
      return false;
    }
    return true;
  }

  function clearSettingsPanelLayout(el) {
    if (!el || !el.style) return;
    el.style.removeProperty("transform");
    el.style.removeProperty("max-width");
    el.style.removeProperty("width");
    el.style.removeProperty("margin-left");
    el.style.removeProperty("margin-right");
    el.style.removeProperty("position");
    el.style.removeProperty("left");
    el.classList.remove("nebula-settings-panel");
  }




  function styleExtensionsBackupRefresh() {
    var tab = document.getElementById("tab_extensions");
    if (!tab) return;
    tab.querySelectorAll("button, .gr-button").forEach(function (btn) {
      var id = (btn.id || "").toLowerCase();
      var label = (btn.textContent || "").replace(/\s+/g, " ").trim();
      var nearConfig =
        (btn.closest && btn.closest(".form, .block, .row")) ||
        btn.parentElement;
      var hasDropdown = nearConfig && nearConfig.querySelector && nearConfig.querySelector(".gradio-dropdown");
      var isRefresh =
        /^🔄$|^🔃$|^refresh$/i.test(label) ||
        /refresh/.test(id) && /config|saved|backup|extension/.test(id);
      if (!(isRefresh && hasDropdown)) return;
      if (/apply and restart|check for updates|^Refresh$/i.test(label) && label.length > 3) {
        // the Installed tab "Refresh" text button — skip
        if (/^Refresh$/i.test(label)) return;
      }
      btn.classList.add("nebula-ext-config-refresh");
      btn.style.setProperty("width", "36px", "important");
      btn.style.setProperty("min-width", "36px", "important");
      btn.style.setProperty("max-width", "36px", "important");
      btn.style.setProperty("height", "36px", "important");
      btn.style.setProperty("min-height", "36px", "important");
      btn.style.setProperty("padding", "0", "important");
      btn.style.setProperty("border-radius", "8px", "important");
      btn.style.setProperty("flex", "0 0 36px", "important");
      if (nearConfig && nearConfig.style) {
        nearConfig.style.setProperty("display", "flex", "important");
        nearConfig.style.setProperty("flex-wrap", "nowrap", "important");
        nearConfig.style.setProperty("align-items", "center", "important");
        nearConfig.style.setProperty("gap", "8px", "important");
      }
    });
  }

  function styleExtensionsActionButtons() {
    var tab = document.getElementById("tab_extensions");
    if (!tab) return;
    var on = window.__nebulaStyleExtensions;
    if (on === undefined) on = true;
    tab.querySelectorAll("button, .gr-button").forEach(function (btn) {
      var label = (btn.textContent || "").replace(/\s+/g, " ").trim();
      if (/^Refresh$/i.test(label)) {
        if (on) btn.classList.add("nebula-ext-refresh");
        else btn.classList.remove("nebula-ext-refresh");
      } else {
        btn.classList.remove("nebula-ext-refresh");
        btn.classList.remove("nebula-ext-primary-action");
      }
    });
    if (on) styleExtensionsBackupRefresh();
  }

  function tagExtensionsPanels() {
    var tab = document.getElementById("tab_extensions");
    if (!tab) return false;

    var on = window.__nebulaStyleExtensions;
    if (on === undefined) on = true;

    // Always clear previous tags first
    tab.querySelectorAll(".nebula-extensions-panel").forEach(function (el) {
      el.classList.remove("nebula-extensions-panel");
      el.style.removeProperty("transform");
      el.style.removeProperty("max-width");
      el.style.removeProperty("width");
      el.style.removeProperty("margin-left");
      el.style.removeProperty("margin-right");
      el.style.removeProperty("position");
      el.style.removeProperty("left");
      delete el.dataset.nebulaExtCentered;
    });

    if (!on) {
      tab.classList.remove("nebula-extensions-styled");
      document.documentElement.classList.remove("nebula-style-extensions");
      return false;
    }

    document.documentElement.classList.add("nebula-style-extensions");
    tab.classList.add("nebula-extensions-styled");

    // Only outermost content shells — not every form/gap (that padded buttons and stretched height)
    var shells = [];
    tab.querySelectorAll(":scope > div, :scope > .tabs").forEach(function (el) {
      if (el.classList && el.classList.contains("tab-nav")) return;
      if (el.getAttribute && el.getAttribute("role") === "tablist") return;
      // Skip pure button rows (Apply and restart, etc.)
      var buttons = el.querySelectorAll("button, .gr-button");
      var settingsLike = el.querySelectorAll("table, input, textarea, select, .tabitem, .tabs");
      if (buttons.length && settingsLike.length === 0 && el.getBoundingClientRect().height < 120) {
        return;
      }
      shells.push(el);
    });

    // Prefer a single main .tabs wrapper if present
    var mainTabs = tab.querySelector(":scope > .tabs");
    if (mainTabs) shells = [mainTabs];

    shells.forEach(function (el) {
      el.classList.add("nebula-extensions-panel");
      el.style.removeProperty("transform");
      el.style.removeProperty("left");
      el.style.removeProperty("position");
      el.style.removeProperty("margin-left");
      el.style.removeProperty("margin-right");
      el.style.removeProperty("max-width");
      el.style.removeProperty("width");
      el.dataset.nebulaExtCentered = "css";
    });
    return true;
  }

  function centerExtensionsTab(force) {
    // Always tag (works hidden). No delayed measure — prevents left→center jump on first open.
    tagExtensionsPanels();
    try {
      styleExtensionsActionButtons();
    } catch (e) {}
  }

  function centerSettingsPanel(root) {
    if (!root || !root.id) return;
    if (!isSettingsContentPanel(root) && root.id !== "settings_nebula_theme") return;

    root.classList.add("nebula-settings-panel");

    // CSS-only centering for all settings panels (no visibility measurement → no bleed)
    root.style.removeProperty("transform");
    root.style.removeProperty("left");
    root.style.removeProperty("margin-left");
    root.style.removeProperty("margin-right");
    root.style.removeProperty("width");
    root.style.removeProperty("max-width");
    root.style.removeProperty("position");
    if (root.id === "settings_nebula_theme") {
      root.dataset.nebulaCentered = "css";
    }
  }

  function centerNebulaSettingsInPage() {
    // Always center Nebula Theme content panel only
    var nebula =
      document.getElementById("settings_nebula_theme") ||
      document.querySelector('[id="settings_nebula_theme"]');
    if (nebula && isSettingsContentPanel(nebula)) centerSettingsPanel(nebula);
    else if (nebula) {
      // Nebula panel always gets centering even if heuristic is strict
      nebula.classList.add("nebula-settings-panel");
      centerSettingsPanel(nebula);
    }

    var styleOthers = window.__nebulaStyleOtherSettings;
    if (styleOthers === undefined) styleOthers = true;

    document.querySelectorAll('[id^="settings_"]').forEach(function (el) {
      if (el.id === "settings_nebula_theme") return;
      if (!styleOthers || !isSettingsContentPanel(el)) {
        clearSettingsPanelLayout(el);
        return;
      }
      if (el.offsetParent === null) return;
      centerSettingsPanel(el);
    });
  }


  function showNebulaSettingsPanel() {
    var nebula = document.getElementById("settings_nebula_theme");
    if (!nebula) return;
    nebula.classList.add("nebula-settings-visible");
    nebula.style.setProperty("display", "block", "important");
    nebula.style.setProperty("visibility", "visible", "important");
    try {
      organizeNebulaSettingsCards();
    } catch (e) {}
    try {
      centerSettingsPanel(nebula);
    } catch (e2) {}
  }

  function hideNebulaSettingsPanel() {
    var nebula = document.getElementById("settings_nebula_theme");
    if (!nebula) return;
    nebula.classList.remove("nebula-settings-visible");
    nebula.style.setProperty("display", "none", "important");
  }

  function isNebulaSettingsNavActive() {
    try {
      var nodes = document.querySelectorAll(
        "#settings button, #settings .tab-nav button, #settings a, #settings label, #settings li, #tab_settings button, #tab_settings a"
      );
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var t = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (t !== "Nebula Theme") continue;
        if (
          el.classList.contains("selected") ||
          el.classList.contains("active") ||
          el.getAttribute("aria-selected") === "true" ||
          el.getAttribute("aria-current") === "page"
        ) {
          return true;
        }
        if (el.closest && el.closest(".selected, .active, [aria-selected='true']")) return true;
      }
    } catch (e) {}
    return !!window.__nebulaSettingsForceShow;
  }

  function hideNebulaSettingsUnlessActive() {
    if (isNebulaSettingsNavActive() || window.__nebulaSettingsForceShow) {
      showNebulaSettingsPanel();
    } else {
      hideNebulaSettingsPanel();
    }
  }

  function prewarmUiChrome(done) {
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      window.__nebulaUiChromeReady = true;
      if (typeof done === "function") {
        try {
          done();
        } catch (e) {}
      }
    }
    try {
      var styleOthers = window.__nebulaStyleOtherSettings;
      if (styleOthers === undefined) styleOthers = true;
      var styleExt = window.__nebulaStyleExtensions;
      if (styleExt === undefined) styleExt = true;
      document.documentElement.classList.toggle("nebula-style-other-settings", !!styleOthers);
      document.documentElement.classList.toggle("nebula-style-extensions", !!styleExt);

      document.querySelectorAll('[id^="settings_"]').forEach(function (el) {
        if (el.id === "settings_nebula_theme") {
          el.classList.add("nebula-settings-panel");
          return;
        }
        if (!styleOthers) {
          clearSettingsPanelLayout(el);
          return;
        }
        if (isSettingsContentPanel(el)) {
          el.classList.add("nebula-settings-panel");
          centerSettingsPanel(el);
        }
      });

      try {
        organizeNebulaSettingsCards();
      } catch (e1) {}

      var nebula = document.getElementById("settings_nebula_theme");
      if (nebula) {
        nebula.classList.add("nebula-settings-panel");
        // Never flash on Paths: keep hidden unless user selected Nebula Theme
        if (!window.__nebulaSettingsForceShow) {
          hideNebulaSettingsPanel();
        }
      }

      if (styleExt) {
        try {
          tagExtensionsPanels();
          styleExtensionsActionButtons();
        } catch (e3) {}
      }
    } catch (e) {}

    try {
      hideNebulaSettingsUnlessActive();
    } catch (eHide) {}

    requestAnimationFrame(function () {
      try {
        hideNebulaSettingsUnlessActive();
      } catch (eH2) {}
      requestAnimationFrame(finish);
    });
    setTimeout(function () {
      try {
        hideNebulaSettingsUnlessActive();
      } catch (eH3) {}
      finish();
    }, 400);
  }

  window.nebulaPrewarmUiChrome = prewarmUiChrome;

  function organizeNebulaSettingsCards() {
    var root =
      document.getElementById("settings_nebula_theme") ||
      document.querySelector('[id="settings_nebula_theme"]');
    if (!root) return;
    if (root.querySelector(".nebula-settings-card")) return; // already organized

    var host = document.createElement("div");
    host.className = "nebula-settings-cards";
    host.id = "nebula-settings-cards";

    NEBULA_SETTING_GROUPS.forEach(function (g) {
      var card = document.createElement("div");
      card.className = "nebula-settings-card";
      var h = document.createElement("div");
      h.className = "nebula-settings-card-title";
      h.textContent = g.title;
      card.appendChild(h);
      var body = document.createElement("div");
      body.className = "nebula-settings-card-body";
      g.keys.forEach(function (key) {
        var el =
          document.getElementById("setting_" + key) ||
          root.querySelector('[id="setting_' + key + '"]');
        if (el) body.appendChild(el);
      });
      if (body.children.length) {
        card.appendChild(body);
        host.appendChild(card);
      }
    });

    // Remaining settings → "Other" card, inserted *before* Advanced
    var leftover = [];
    root.querySelectorAll('[id^="setting_nebula_"]').forEach(function (el) {
      if (!host.contains(el)) leftover.push(el);
    });
    if (leftover.length) {
      var otherCard = document.createElement("div");
      otherCard.className = "nebula-settings-card";
      var oh = document.createElement("div");
      oh.className = "nebula-settings-card-title";
      oh.textContent = "Other";
      otherCard.appendChild(oh);
      var obody = document.createElement("div");
      obody.className = "nebula-settings-card-body";
      leftover.forEach(function (el) {
        obody.appendChild(el);
      });
      otherCard.appendChild(obody);
      var advancedCard = null;
      for (var ci = 0; ci < host.children.length; ci++) {
        var titleEl = host.children[ci].querySelector(".nebula-settings-card-title");
        if (titleEl && (titleEl.textContent || "").trim() === "Advanced") {
          advancedCard = host.children[ci];
          break;
        }
      }
      if (advancedCard) host.insertBefore(otherCard, advancedCard);
      else host.appendChild(otherCard);
    }

    root.insertBefore(host, root.firstChild);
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
   * UI brightness via a fixed full-viewport overlay (not CSS filter on DOM nodes).
   * filter on ancestors breaks Gradio dropdown positioning; an overlay does not.
   * Galleries / image editors sit above the overlay so previews stay unaffected.
   */
  function ensureBrightnessLayer() {
    var layer = document.getElementById("nebula-ui-brightness-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "nebula-ui-brightness-layer";
      layer.setAttribute("aria-hidden", "true");
      document.documentElement.appendChild(layer);
    }
    return layer;
  }

  function clearBrightnessFilters() {
    // legacy leaf filters from older versions
    document.querySelectorAll("[data-nebula-bright]").forEach(function (el) {
      el.style.removeProperty("filter");
      el.removeAttribute("data-nebula-bright");
    });
    var layer = document.getElementById("nebula-ui-brightness-layer");
    if (layer) {
      layer.style.opacity = "0";
      layer.style.display = "none";
    }
  }

  function applyUiBrightness(factor) {
    clearBrightnessFilters();
    var layer = ensureBrightnessLayer();
    if (Math.abs(factor - 1) < 0.01) {
      layer.style.opacity = "0";
      layer.style.display = "none";
      return;
    }
    layer.style.display = "block";
    layer.style.pointerEvents = "none";
    layer.style.position = "fixed";
    layer.style.inset = "0";
    layer.style.zIndex = "99990";
    layer.style.transition = "opacity 0.12s ease";
    if (factor < 1) {
      // Dim: black veil — darker UI, dropdowns still position correctly
      layer.style.background = "#000000";
      layer.style.mixBlendMode = "normal";
      layer.style.opacity = String(Math.max(0, Math.min(0.65, 1 - factor)));
    } else {
      // Brighten: white veil with screen-ish blend
      layer.style.background = "#ffffff";
      layer.style.mixBlendMode = "soft-light";
      layer.style.opacity = String(Math.max(0, Math.min(0.7, (factor - 1) / 0.45 * 0.55)));
    }
  }


  function resolveChipColor(v, fallback) {
    v = String(v == null ? "" : v).trim();
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v)) return v;
    if (/^rgba?\(\s*[\d.\s,%]+\)$/i.test(v)) return v;
    return fallback;
  }

  function isStylesClearOrCloseControl(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.matches && el.matches("button, .close, .token-remove, [class*='remove'], [class*='close']")) return true;
    var al = ((el.getAttribute && (el.getAttribute("aria-label") || el.getAttribute("title"))) || "") + "";
    if (/remove|clear|close|delete/i.test(al)) return true;
    var t = (el.textContent || "").replace(/\s+/g, "");
    if (t === "×" || t === "x" || t === "X" || t === "✕" || t === "✖") return true;
    return false;
  }

  function applyStylesChipStylizeDom() {
    // CSS-driven; this only clears bad inline overrides on close buttons
    ["txt2img_styles", "img2img_styles"].forEach(function (id) {
      var root = document.getElementById(id);
      if (!root) return;
      root.querySelectorAll(".token button, .token .close, .token-remove").forEach(function (x) {
        x.style.removeProperty("background");
        x.style.removeProperty("background-color");
        x.style.removeProperty("width");
        x.style.removeProperty("height");
        x.style.removeProperty("font-size");
        x.style.removeProperty("padding");
        x.style.removeProperty("opacity");
      });
    });
  }

  if (!window.__nebulaStylesChipObs) {
    window.__nebulaStylesChipObs = true;
    var obsTimer = null;
    try {
      var mo = new MutationObserver(function () {
        if (!window.__nebulaStylesChipStylize) return;
        clearTimeout(obsTimer);
        obsTimer = setTimeout(applyStylesChipStylizeDom, 30);
      });
      function armObs() {
        ["txt2img_styles", "img2img_styles"].forEach(function (id) {
          var root = document.getElementById(id);
          if (!root) return;
          if (!root.dataset.nebulaStyleObs) {
            root.dataset.nebulaStyleObs = "1";
            mo.observe(root, { childList: true, subtree: true, characterData: true });
          }
        });
      }
      setInterval(function () {
        armObs();
        if (window.__nebulaStylesChipStylize) applyStylesChipStylizeDom();
      }, 4000);
      setTimeout(armObs, 300);
      setTimeout(applyStylesChipStylizeDom, 600);
    } catch (e) {}
  }

  
  function setSettingDomValue(key, value) {
    var root = document.getElementById("setting_" + key);
    if (!root) return false;
    var input =
      root.querySelector('input[type="checkbox"]') ||
      root.querySelector('input[type="range"]') ||
      root.querySelector('input[type="number"]') ||
      root.querySelector('input[type="text"]') ||
      root.querySelector("textarea") ||
      root.querySelector("select") ||
      root.querySelector("input");
    if (!input) return false;
    try {
      if (input.type === "checkbox") {
        var on = value === true || value === "true" || value === 1 || value === "1";
        if (input.checked !== on) {
          input.checked = on;
          input.dispatchEvent(new Event("change", { bubbles: true }));
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }
      } else {
        var str = value == null ? "" : String(value);
        if (input.value !== str) {
          input.value = str;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
      try {
        if (window.updateInput) window.updateInput(input);
      } catch (eU) {}
      return true;
    } catch (e) {
      return false;
    }
  }

  function restoreAllNebulaDefaults() {
    var keys = Object.keys(DEFAULTS);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === "nebula_restore_all_defaults") continue;
      setSettingDomValue(k, DEFAULTS[k]);
      try {
        if (window.opts) window.opts[k] = DEFAULTS[k];
      } catch (eO) {}
    }
    setSettingDomValue("nebula_restore_all_defaults", false);
    try {
      if (window.opts) window.opts.nebula_restore_all_defaults = false;
    } catch (e2) {}
    try {
      apply();
    } catch (e3) {}
  }

  function injectRestoreDefaultsButton() {
    var panel =
      document.getElementById("settings_nebula_theme") ||
      document.querySelector("#nebula_theme, [id*='nebula_theme']");
    if (!panel || panel.querySelector(".nebula-restore-defaults-btn")) return;
    var bar = document.createElement("div");
    bar.className = "nebula-restore-defaults-bar";
    bar.style.cssText =
      "display:flex;justify-content:center;gap:10px;margin:12px 0 18px;flex-wrap:wrap;";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nebula-restore-defaults-btn";
    btn.textContent = "Restore all Nebula defaults";
    btn.title = "Reset every Nebula Theme setting to its base default";
    btn.style.cssText =
      "border:1px solid #2e2e3c;background:#12121a;color:#e4e4ed;border-radius:8px;" +
      "padding:8px 16px;cursor:pointer;letter-spacing:.04em;";
    btn.addEventListener("mouseenter", function () {
      btn.style.borderColor = "#22d3ee";
      btn.style.color = "#22d3ee";
    });
    btn.addEventListener("mouseleave", function () {
      btn.style.borderColor = "#2e2e3c";
      btn.style.color = "#e4e4ed";
    });
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (!window.confirm("Restore all Nebula Theme settings to defaults?")) return;
      restoreAllNebulaDefaults();
    });
    bar.appendChild(btn);
    panel.insertBefore(bar, panel.firstChild);
  }


  function apply() {
    if (window.__nebulaApplyRunning) return;
    window.__nebulaApplyRunning = true;
    try {

    try {
      organizeNebulaSettingsCards();
    } catch (eOrg) {}
    try {
      var hideGrad = getOpt("nebula_hide_bg_gradient");
      var hideGradOn =
        hideGrad === true ||
        hideGrad === "true" ||
        hideGrad === 1 ||
        hideGrad === "1";
      document.documentElement.classList.toggle("nebula-hide-bg-gradient", hideGradOn);
    } catch (eGrad) {}
    var styleOthersOpt = getOpt("nebula_style_other_settings");
    var styleOthersOn =
      !(styleOthersOpt === false || styleOthersOpt === "false" || styleOthersOpt === 0 || styleOthersOpt === "0");
    window.__nebulaStyleOtherSettings = styleOthersOn;
    document.documentElement.classList.toggle("nebula-style-other-settings", !!styleOthersOn);

    var styleExtOpt = getOpt("nebula_style_extensions");
    var styleExtOn =
      !(styleExtOpt === false || styleExtOpt === "false" || styleExtOpt === 0 || styleExtOpt === "0");
    window.__nebulaStyleExtensions = styleExtOn;
    document.documentElement.classList.toggle("nebula-style-extensions", !!styleExtOn);
    try {
      prewarmUiChrome();
    } catch (ePre) {
      try {
        centerNebulaSettingsInPage();
      } catch (eCtr) {}
      try {
        centerExtensionsTab();
        styleExtensionsActionButtons();
      } catch (eExt) {}
    }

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
    ensureStyle("nebula-creators-touch").textContent = touchEnabled ? "\n#html_log_txt2img > div > p.time,\n#html_log_img2img > div > p.time,\n#html_log_txt2img > div > p.vram,\n#html_log_img2img > div > p.vram {\n  font-size: 1.5em;\n}\n#html_info_txt2img,\n#html_info_img2img {\n  display: none;\n}\n\n#html_log_txt2img > div > div > div,\n#html_log_img2img > div > div > div {\n  font-size: 1.5em;\n}\n#image_buttons_txt2img {\n  display: none;\n}\n#image_buttons_img2img {\n  display: none;\n}\n#paste {\n  display: none;\n}\n#txt2img_clear_prompt {\n  display: none;\n}\n#txt2img_style_apply {\n  display: none;\n}\ninput.svelte-1f354aw:not(.nebula-lora-weight),\ntextarea.svelte-1f354aw,\n.gradio-textbox input:not(.nebula-lora-weight),\n.gradio-textbox textarea {\n  font-size: 1.5em !important;\n}\n.gradio-dropdown ul.options {\n  font-size: 1.2em !important;\n}\n" : "";

    var hideBits = getOpt("nebula_hide_diffusion_low_bits");
    var hideBitsOn = hideBits === true || hideBits === "true" || hideBits === 1 || hideBits === "1";
    ensureStyle("nebula-hide-diffusion-low-bits").textContent = hideBitsOn
      ? "\n#forge_ui_dtype,\n#setting_forge_ui_dtype,\n#quicksettings #forge_ui_dtype,\n#quicksettings [id*='forge_ui_dtype'],\n#quicksettings [id*='diffusion'] {\n  display: none !important;\n}\n"
      : "";

    var hideTools = getOpt("nebula_hide_styles_tools_buttons");
    var hideToolsOn = hideTools === true || hideTools === "true" || hideTools === 1 || hideTools === "1";
    ensureStyle("nebula-hide-styles-tools").textContent = hideToolsOn
      ? "\n#txt2img_styles_edit_button,\n#img2img_styles_edit_button,\n#txt2img_tools,\n#img2img_tools {\n  display: none !important;\n}\n"
      : "";

    var hideImgBtns = getOpt("nebula_hide_image_buttons");
    var hideImgBtnsOn =
      hideImgBtns === true ||
      hideImgBtns === "true" ||
      hideImgBtns === 1 ||
      hideImgBtns === "1";
    ensureStyle("nebula-hide-image-buttons").textContent = hideImgBtnsOn
      ? "\n#image_buttons_txt2img,\n#image_buttons_img2img {\n  display: none !important;\n}\n"
      : "";

    var miniGen = getOpt("nebula_minimalist_gen_info");
    var miniGenOn =
      miniGen === true || miniGen === "true" || miniGen === 1 || miniGen === "1";
    ensureStyle("nebula-minimalist-gen-info").textContent = miniGenOn
      ? "#html_log_txt2img > div > p.time,\n" +
        "#html_log_img2img > div > p.time,\n" +
        "#html_log_txt2img > div > p.vram,\n" +
        "#html_log_img2img > div > p.vram {\n" +
        "  font-size: 1.5em;\n" +
        "}\n" +
        "#html_info_txt2img,\n" +
        "#html_info_img2img {\n" +
        "  display: none;\n" +
        "}\n"
      : "";

    // Checkpoint refresh icon (#forge_refresh_checkpoint)
    var ckIcon = String(getOpt("nebula_checkpoint_refresh_icon") || "🔄").trim();
    if (!ckIcon || "🔄🔃↻↺⟳⟲".indexOf(ckIcon) < 0) {
      // Gradio Dropdown sometimes returns labeled string — keep first emoji-like char sequence
      var mIcon = ckIcon.match(/[🔄🔃↻↺⟳⟲]/);
      ckIcon = mIcon ? mIcon[0] : "🔄";
    }
    var ckSizeRaw = parseFloat(getOpt("nebula_checkpoint_refresh_icon_size"));
    if (!isFinite(ckSizeRaw) || ckSizeRaw <= 0) ckSizeRaw = 0;
    if (ckSizeRaw > 20) ckSizeRaw = 20;
    var ckSizePx = ckSizeRaw > 0 ? ckSizeRaw : 16;
    var ckScale = ckSizePx / 16;
    var ckColor = String(getOpt("nebula_checkpoint_refresh_icon_color") || "#22d3ee");
    var colorable = "↻↺⟳⟲".indexOf(ckIcon) >= 0;
    ensureStyle("nebula-checkpoint-refresh-icon").textContent =
      "#forge_refresh_checkpoint, button#forge_refresh_checkpoint,\n" +
      "[id='forge_refresh_checkpoint'] {\n" +
      "  transform-origin: top right !important;\n" +
      "  transform: scale(" + ckScale + ") !important;\n" +
      "  font-size: " + ckSizePx + "px !important;\n" +
      "  line-height: 1 !important;\n" +
      (colorable ? "  color: " + ckColor + " !important;\n" : "") +
      "}\n" +
      "#forge_refresh_checkpoint .nebula-ck-refresh-icon,\n" +
      "button#forge_refresh_checkpoint .nebula-ck-refresh-icon {\n" +
      "  font-size: " + ckSizePx + "px !important;\n" +
      "  line-height: 1 !important;\n" +
      (colorable ? "  color: " + ckColor + " !important;\n" : "") +
      "}\n";
    window.__nebulaCkRefreshIcon = ckIcon;
    window.__nebulaCkRefreshSize = ckSizePx;
    window.__nebulaCkRefreshColor = ckColor;
    function paintCheckpointRefreshIcon() {
      var btn =
        document.getElementById("forge_refresh_checkpoint") ||
        document.querySelector("button#forge_refresh_checkpoint") ||
        document.querySelector('[id*="refresh_checkpoint"]');
      if (!btn) return;
      var icon = window.__nebulaCkRefreshIcon || "🔄";
      var size = window.__nebulaCkRefreshSize || 16;
      var color = window.__nebulaCkRefreshColor || "#22d3ee";
      var canColor = "↻↺⟳⟲".indexOf(icon) >= 0;
      var span = btn.querySelector(".nebula-ck-refresh-icon");
      if (!span) {
        span = document.createElement("span");
        span.className = "nebula-ck-refresh-icon";
        // Clear existing text/emoji nodes so our icon is visible
        Array.prototype.slice.call(btn.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            btn.removeChild(n);
          } else if (n.nodeType === 1 && n !== span) {
            // Hide non-span children (e.g. SVG) without removing structure Gradio may need
            if (n.tagName === "SVG" || (n.className && String(n.className).indexOf("nebula-ck") < 0)) {
              n.style.display = "none";
            }
          }
        });
        btn.insertBefore(span, btn.firstChild);
      }
      span.textContent = icon;
      span.style.setProperty("display", "inline", "important");
      span.style.setProperty("font-size", size + "px", "important");
      span.style.setProperty("line-height", "1", "important");
      span.style.setProperty("visibility", "visible", "important");
      if (canColor) span.style.setProperty("color", color, "important");
      else span.style.removeProperty("color");
      btn.setAttribute("data-nebula-icon", icon);
      btn.style.setProperty("font-size", size + "px", "important");
      if (canColor) btn.style.setProperty("color", color, "important");
      else btn.style.removeProperty("color");
    }
    paintCheckpointRefreshIcon();
    // Retry shortly — button may mount after settings apply
    setTimeout(paintCheckpointRefreshIcon, 100);
    setTimeout(paintCheckpointRefreshIcon, 500);



    var hideFooter = getOpt("nebula_hide_footer");
    var hideFooterOn = hideFooter === true || hideFooter === "true" || hideFooter === 1 || hideFooter === "1";
    ensureStyle("nebula-hide-footer").textContent = hideFooterOn
      ? "\n#footer {\n  display: none !important;\n}\n"
      : "";

    var pngPreview = getOpt("nebula_pnginfo_preview_size");
    var pngPreviewOn = pngPreview === true || pngPreview === "true" || pngPreview === 1 || pngPreview === "1";
    ensureStyle("nebula-pnginfo-preview-size").textContent = pngPreviewOn
      ? "\ndiv#pnginfo_image.block {\n  height: 75vh !important;\n}\n"
      : "";


    // Font sizes — only override when > 0 (read DOM first so Apply Settings is immediate)
    var fontPrompt = parseFloat(getOpt("nebula_font_prompt"));
    if (!isFinite(fontPrompt)) fontPrompt = 0;
    var fontSamp = parseFloat(getOpt("nebula_font_size_sampler_dd"));
    if (!isFinite(fontSamp)) fontSamp = 0;
    var fontStyles = parseFloat(getOpt("nebula_font_styles_chip"));
    if (!isFinite(fontStyles)) fontStyles = 0;
    var fontStylesList = parseFloat(getOpt("nebula_font_styles_dropdown_list"));
    if (!isFinite(fontStylesList)) fontStylesList = 0;
    var promptMinH = parseFloat(getOpt("nebula_prompt_min_height"));
    if (!isFinite(promptMinH) || promptMinH < 0) promptMinH = 0;
    var fontCss = "";
    if (fontPrompt > 0) {
      fontCss +=
        "#txt2img_prompt textarea, #txt2img_prompt input,\n" +
        "#txt2img_prompt > label textarea, #txt2img_prompt label textarea,\n" +
        "#txt2img_neg_prompt textarea, #txt2img_neg_prompt input,\n" +
        "#txt2img_negative_prompt textarea, #txt2img_negative_prompt input,\n" +
        "#img2img_prompt textarea, #img2img_prompt input,\n" +
        "#img2img_prompt > label textarea, #img2img_prompt label textarea,\n" +
        "#img2img_neg_prompt textarea, #img2img_neg_prompt input,\n" +
        "#img2img_negative_prompt textarea, #img2img_negative_prompt input,\n" +
        "#txt2img_prompt textarea.scroll-hide, #img2img_prompt textarea.scroll-hide,\n" +
        ".prompt textarea, .neg-prompt textarea {\n" +
        "  font-size: " + fontPrompt + "px !important;\n" +
        "}\n";
    }
    if (fontSamp > 0) {
      fontCss +=
        "#txt2img_sampling input, #txt2img_scheduler input,\n" +
        "#img2img_sampling input, #img2img_scheduler input,\n" +
        "#txt2img_sampling .wrap-inner input, #txt2img_scheduler .wrap-inner input,\n" +
        "#img2img_sampling .wrap-inner input, #img2img_scheduler .wrap-inner input,\n" +
        "#txt2img_sampling .wrap-inner > div, #txt2img_scheduler .wrap-inner > div,\n" +
        "#img2img_sampling .wrap-inner > div, #img2img_scheduler .wrap-inner > div,\n" +
        "#txt2img_sampling .secondary-wrap, #txt2img_scheduler .secondary-wrap,\n" +
        "#img2img_sampling .secondary-wrap, #img2img_scheduler .secondary-wrap {\n" +
        "  font-size: " + fontSamp + "px !important;\n" +
        "}\n";
    }
    if (fontStyles > 0) {
      fontCss +=
        "#txt2img_styles .token, #img2img_styles .token,\n" +
        "#txt2img_styles .token span, #img2img_styles .token span,\n" +
        "#txt2img_styles [class*='token'], #img2img_styles [class*='token'],\n" +
        ".nebula-png-style-chip {\n" +
        "  font-size: " + fontStyles + "px !important;\n" +
        "}\n";
    }
    if (fontStylesList > 0) {
      fontCss +=
        "#txt2img_styles ul.options li,\n" +
        "#img2img_styles ul.options li,\n" +
        "#txt2img_styles .options li,\n" +
        "#img2img_styles .options li,\n" +
        "#txt2img_styles [role='listbox'] [role='option'],\n" +
        "#img2img_styles [role='listbox'] [role='option'],\n" +
        "#txt2img_styles ul.options,\n" +
        "#img2img_styles ul.options {\n" +
        "  font-size: " + fontStylesList + "px !important;\n" +
        "}\n";
    }
    if (promptMinH > 0) {
      fontCss +=
        "html body #txt2img_prompt textarea,\n" +
        "html body #txt2img_prompt > label textarea,\n" +
        "html body #txt2img_prompt label textarea,\n" +
        "html body #img2img_prompt textarea,\n" +
        "html body #img2img_prompt > label textarea,\n" +
        "html body #img2img_prompt label textarea {\n" +
        "  min-height: " + promptMinH + "px !important;\n" +
        "  height: auto !important;\n" +
        "}\n";
    }
    ensureStyle("nebula-font-sizes").textContent = fontCss;

    var sampMargin = parseFloat(getOpt("nebula_sampler_text_margin_y"));
    if (!isFinite(sampMargin)) sampMargin = 0;
    var sampMarginCss = "";
    if (sampMargin !== 0) {
      sampMarginCss =
        "#txt2img_sampling input, #txt2img_scheduler input,\n" +
        "#img2img_sampling input, #img2img_scheduler input,\n" +
        "#txt2img_sampling .wrap-inner input, #txt2img_scheduler .wrap-inner input,\n" +
        "#img2img_sampling .wrap-inner input, #img2img_scheduler .wrap-inner input,\n" +
        "#txt2img_sampling .wrap-inner > div, #txt2img_scheduler .wrap-inner > div,\n" +
        "#img2img_sampling .wrap-inner > div, #img2img_scheduler .wrap-inner > div {\n" +
        "  margin-top: " + sampMargin + "px !important;\n" +
        "  margin-bottom: " + sampMargin + "px !important;\n" +
        "}\n";
    }
    ensureStyle("nebula-sampler-text-margin").textContent = sampMarginCss;

    // Styles chip colors (PNG Info always; txt2img/img2img when stylize is on)
    var stylizeRaw = getOpt("nebula_styles_chip_stylize");
    // Also read checkbox directly — Gradio sometimes lags opts
    try {
      var stylizeEl = document.getElementById("setting_nebula_styles_chip_stylize");
      if (stylizeEl) {
        var cb = stylizeEl.querySelector('input[type="checkbox"]');
        if (cb) stylizeRaw = cb.checked;
      }
    } catch (eCb) {}
    var stylizeOn =
      stylizeRaw === true ||
      stylizeRaw === "true" ||
      stylizeRaw === 1 ||
      stylizeRaw === "1";
    var chipText = resolveChipColor(getOpt("nebula_styles_chip_color_text"), "#22d3ee");
    var chipBorder = resolveChipColor(getOpt("nebula_styles_chip_color_border"), "rgba(34, 211, 238, 0.55)");
    var chipBg = resolveChipColor(getOpt("nebula_styles_chip_color_bg"), "rgba(14, 58, 68, 0.95)");
    if (String(chipText).toLowerCase() === String(chipBg).toLowerCase()) {
      chipText = "#22d3ee";
      chipBg = "rgba(14, 58, 68, 0.95)";
    }

    var fontStylesPx = parseFloat(getOpt("nebula_font_styles_chip"));
    if (!isFinite(fontStylesPx) || fontStylesPx < 0) fontStylesPx = 0;
    var chipFontRule =
      fontStylesPx > 0
        ? ("  font-size: " + fontStylesPx + "px !important;\n")
        : "  font-size: 0.9em !important;\n";

    var stylizeCss =
      ":root {\n" +
      "  --nebula-style-chip-fg: " + chipText + ";\n" +
      "  --nebula-style-chip-border: " + chipBorder + ";\n" +
      "  --nebula-style-chip-bg: " + chipBg + ";\n" +
      "}\n" +
      ".nebula-png-style-chip {\n" +
      "  display: inline-flex !important;\n" +
      "  align-items: center !important;\n" +
      "  gap: 4px !important;\n" +
      "  padding: 3px 10px !important;\n" +
      "  border-radius: 6px !important;\n" +
      "  color: " + chipText + " !important;\n" +
      "  border: 1px solid " + chipBorder + " !important;\n" +
      "  background: " + chipBg + " !important;\n" +
      "  background-color: " + chipBg + " !important;\n" +
      chipFontRule +
      "  line-height: 1.35 !important;\n" +
      "  white-space: nowrap !important;\n" +
      "}\n";

    if (stylizeOn) {
      stylizeCss +=
        "#txt2img_styles .wrap-inner > .token,\n" +
        "#img2img_styles .wrap-inner > .token,\n" +
        "#txt2img_styles_row .wrap-inner > .token,\n" +
        "#img2img_styles_row .wrap-inner > .token,\n" +
        "#txt2img_styles .token,\n" +
        "#img2img_styles .token,\n" +
        "#txt2img_styles .gradio-dropdown .token,\n" +
        "#img2img_styles .gradio-dropdown .token,\n" +
        "#txt2img_styles .token.selected,\n" +
        "#img2img_styles .token.selected {\n" +
        "  display: inline-flex !important;\n" +
        "  align-items: center !important;\n" +
        "  gap: 4px !important;\n" +
        "  padding: 3px 8px !important;\n" +
        "  margin: 2px 3px !important;\n" +
        "  border-radius: 6px !important;\n" +
        "  color: " + chipText + " !important;\n" +
        "  border: 1px solid " + chipBorder + " !important;\n" +
        "  border-color: " + chipBorder + " !important;\n" +
        "  border-width: 1px !important;\n" +
        "  border-style: solid !important;\n" +
        "  background: " + chipBg + " !important;\n" +
        "  background-color: " + chipBg + " !important;\n" +
        "  background-image: none !important;\n" +
        "  box-shadow: none !important;\n" +
        chipFontRule +
        "  line-height: 1.35 !important;\n" +
        "}\n" +
        "#txt2img_styles .token > span,\n" +
        "#img2img_styles .token > span,\n" +
        "#txt2img_styles .wrap-inner > .token > span,\n" +
        "#img2img_styles .wrap-inner > .token > span {\n" +
        "  color: " + chipText + " !important;\n" +
        "  background: transparent !important;\n" +
        "  background-color: transparent !important;\n" +
        "  border: none !important;\n" +
        chipFontRule +
        "}\n" +
        "#txt2img_styles .token .close,\n" +
        "#img2img_styles .token .close,\n" +
        "#txt2img_styles .token button,\n" +
        "#img2img_styles .token button,\n" +
        "#txt2img_styles .token-remove,\n" +
        "#img2img_styles .token-remove {\n" +
        "  color: " + chipText + " !important;\n" +
        "  background: transparent !important;\n" +
        "  background-color: transparent !important;\n" +
        "  border: none !important;\n" +
        "  box-shadow: none !important;\n" +
        "  opacity: 0.85 !important;\n" +
        "  font-size: 12px !important;\n" +
        "  line-height: 1 !important;\n" +
        "  width: auto !important;\n" +
        "  min-width: 14px !important;\n" +
        "  height: auto !important;\n" +
        "  padding: 0 2px !important;\n" +
        "}\n";
    }

    ensureStyle("nebula-styles-chip-stylize").textContent = stylizeCss;
    window.__nebulaStylesChipStylize = stylizeOn;
    window.__nebulaStylesChipColors = { fg: chipText, border: chipBorder, bg: chipBg };
    try {
      applyStylesChipStylizeDom();
    } catch (eSt) {}

    // Shared styles-chip font size: txt2img/img2img tokens AND PNG Info chips
    var stylesChipFontCss = "";
    if (fontStylesPx > 0) {
      stylesChipFontCss =
        "#txt2img_styles .token,\n" +
        "#img2img_styles .token,\n" +
        "#txt2img_styles .wrap-inner > .token,\n" +
        "#img2img_styles .wrap-inner > .token,\n" +
        "#txt2img_styles_row .wrap-inner > .token,\n" +
        "#img2img_styles_row .wrap-inner > .token,\n" +
        "#txt2img_styles .token > span,\n" +
        "#img2img_styles .token > span,\n" +
        "#txt2img_styles .gradio-dropdown .token,\n" +
        "#img2img_styles .gradio-dropdown .token,\n" +
        ".nebula-png-style-chip,\n" +
        "span.nebula-png-style-chip,\n" +
        ".nebula-png-styles .nebula-png-style-chip {\n" +
        "  font-size: " + fontStylesPx + "px !important;\n" +
        "  line-height: 1.35 !important;\n" +
        "}\n";
    }
    ensureStyle("nebula-styles-chip-font").textContent = stylesChipFontCss;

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
  
    try { injectRestoreDefaultsButton(); } catch (eBtn2) {}
    } finally {
      window.__nebulaApplyRunning = false;
    }
  }

  window.nebulaApplySettings = apply;
  window.nebulaRestoreAllDefaults = restoreAllNebulaDefaults;

  function boot() {
    apply();
    try { injectRestoreDefaultsButton(); } catch (eBtn) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(function () {
      apply();
      setTimeout(function () {
        try {
          prewarmUiChrome();
        } catch (e) {}
      }, 200);
      setTimeout(function () {
        try {
          prewarmUiChrome();
        } catch (e2) {}
      }, 900);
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
  // Slow safety net — primary updates: onUiLoaded, settings clicks, input events
  setInterval(function () {
    try {
      apply();
    } catch (eInt) {}
  }, 15000);

  /* Font-size only lock for LoRA strength (no surface style changes) */
  if (!window.__nebulaLoraWeightGuard) {
    window.__nebulaLoraWeightGuard = true;
    function paintLoraWeightFonts() {
      try {
        var scale = 1;
        try {
          var pct = parseFloat(
            (window.opts && window.opts.nebula_chips_scale) ||
              (document.querySelector("#setting_nebula_chips_scale input") || {}).value ||
              100
          );
          if (isFinite(pct)) scale = Math.max(0.5, Math.min(2, pct / 100));
        } catch (eS) {}
        document.querySelectorAll("input.nebula-lora-weight, .nebula-lora-weight").forEach(function (inp) {
          inp.style.setProperty("font-size", "calc(0.8rem * " + scale + ")", "important");
        });
      } catch (eP) {}
    }
    window.__nebulaPaintLoraWeights = paintLoraWeightFonts;
    var mo = new MutationObserver(function () { paintLoraWeightFonts(); });
    function hookHosts() {
      document.querySelectorAll(".nebula-lora-chips, [id^='nebula-lora-chips']").forEach(function (host) {
        if (host.__nebulaWeightMo) return;
        host.__nebulaWeightMo = true;
        mo.observe(host, { childList: true, subtree: true });
      });
    }
    hookHosts();
    setInterval(hookHosts, 5000);
    /* font-size: MutationObserver only (no 1s poll) */
    document.addEventListener("DOMContentLoaded", paintLoraWeightFonts);
    if (document.readyState !== "loading") paintLoraWeightFonts();
  }


  if (!window.__nebulaSettingsCenterResize) {
    window.__nebulaSettingsCenterResize = true;
    window.addEventListener(
      "resize",
      function () {
        try {
          centerNebulaSettingsInPage();
          centerExtensionsTab();
        } catch (e) {}
      },
      { passive: true }
    );
    document.addEventListener(
      "click",
      function (e) {
        var t = e.target;
        if (!t) return;
        // Re-center when opening Nebula Theme in settings nav
        var label = (t.textContent || "").trim();
        if (t.closest && t.closest("#settings, #tab_settings")) {
          var wantNebula = /nebula theme/i.test(label);
          if (wantNebula) {
            window.__nebulaSettingsForceShow = true;
            try {
              showNebulaSettingsPanel();
            } catch (eShow) {}
          } else if (label && String(label).trim().length > 1) {
            window.__nebulaSettingsForceShow = false;
            try {
              hideNebulaSettingsPanel();
            } catch (eHide) {}
          }
          setTimeout(function () {
            try {
              if (window.__nebulaSettingsForceShow) showNebulaSettingsPanel();
              else hideNebulaSettingsUnlessActive();
            } catch (err) {}
          }, 50);
          setTimeout(function () {
            try {
              if (window.__nebulaSettingsForceShow) showNebulaSettingsPanel();
              else hideNebulaSettingsUnlessActive();
            } catch (err2) {}
          }, 200);
        }
        if (/^extensions$/i.test(label) || (t.closest && t.closest("#tab_extensions, #extensions"))) {
          try {
            tagExtensionsPanels();
            styleExtensionsActionButtons();
          } catch (err3) {}
        }
      },
      true
    );
  }

})();
