/**
 * Nebula — LoRA chips under positive AND negative prompts.
 * - Editable strength, hide tags via bridge
 * - Multi-LoRA merge when adding
 * - Toggle off via Extra Networks card (fuzzy name match)
 * - Removes activation/trigger text on remove when known
 */
(function () {
  "use strict";

  var LORA_RE = /<lora:([^:>]+)(?::(-?[0-9]*\.?[0-9]+))?>/gi;
  var SYNCING = {};
  var HIDDEN_STORE = {};
  /** key -> { normalizedName: activationText } */
  var ACTIVATION_STORE = {};
  /** key -> { normalizedAlias: canonicalTagName } */
  var ALIAS_STORE = {};

  var SLOTS = [
    { tab: "txt2img", which: "pos", key: "txt2img" },
    { tab: "txt2img", which: "neg", key: "txt2img_neg" },
    { tab: "img2img", which: "pos", key: "img2img" },
    { tab: "img2img", which: "neg", key: "img2img_neg" },
  ];

  /** Active generation tab (txt2img | img2img) — never infer from shared Extra Networks alone. */
  function activeMainTab() {
    try {
      var imgTab = document.getElementById("tab_img2img");
      var txtTab = document.getElementById("tab_txt2img");
      function tabLooksActive(el) {
        if (!el) return false;
        if (el.classList && (el.classList.contains("active") || el.classList.contains("selected")))
          return true;
        try {
          var st = window.getComputedStyle(el);
          if (st.display === "none" || st.visibility === "hidden") return false;
          // Selected Gradio tab panels typically have non-zero layout size
          if (el.offsetWidth > 0 && el.offsetHeight > 0) return true;
        } catch (e) {}
        return false;
      }
      // Prefer explicit active class on the main tabs row
      var nav = document.querySelectorAll(
        "#tabs > .tab-nav button, #tabs > div.tab-nav button, #tabs .tab-nav button"
      );
      for (var i = 0; i < nav.length; i++) {
        var b = nav[i];
        var label = (b.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        var sel =
          b.classList.contains("selected") ||
          b.classList.contains("active") ||
          b.getAttribute("aria-selected") === "true";
        if (!sel) continue;
        if (label.indexOf("img2img") >= 0) return "img2img";
        if (label.indexOf("txt2img") >= 0 || label.indexOf("text to image") >= 0) return "txt2img";
      }
      if (tabLooksActive(imgTab) && !tabLooksActive(txtTab)) return "img2img";
      if (tabLooksActive(txtTab) && !tabLooksActive(imgTab)) return "txt2img";
      if (tabLooksActive(imgTab)) return "img2img";
    } catch (e2) {}
    return "txt2img";
  }

  function tabNameFromKey(key) {
    return key && key.indexOf("img2img") === 0 ? "img2img" : "txt2img";
  }

  function tabRootForKey(key) {
    var tab = tabNameFromKey(key);
    return (
      document.getElementById("tab_" + tab) ||
      document.getElementById(tab + "_script_container") ||
      document.getElementById(tab + "_extra_networks") ||
      document.body
    );
  }

  /** Keys belonging only to the same generation tab as `key`. */
  function siblingKeys(key) {
    var tab = tabNameFromKey(key);
    return [tab, tab + "_neg"];
  }

  /** Keys belonging to the *other* generation tab. */
  function otherTabKeys(key) {
    var tab = tabNameFromKey(key);
    var other = tab === "img2img" ? "txt2img" : "img2img";
    return [other, other + "_neg"];
  }

  /** Re-push the other tab's stores into their bridge fields so Gradio cannot mix values. */
  function reassertOtherTabBridges(key) {
    otherTabKeys(key).forEach(function (k) {
      try {
        // Do not rebuild from chips of the wrong tab — only force-write existing store
        var tags = HIDDEN_STORE[k] || "";
        var ta = promptTextarea(k);
        if (ta) {
          if (tags) ta.setAttribute("data-nebula-lora-tags", tags);
          else ta.removeAttribute("data-nebula-lora-tags");
        }
        var field = bridgeField(k);
        if (!field) return;
        if (field.value !== tags) {
          field.value = tags;
          try {
            field.dispatchEvent(new Event("input", { bubbles: true }));
            field.dispatchEvent(new Event("change", { bubbles: true }));
          } catch (e) {}
          try {
            if (window.updateInput) window.updateInput(field);
          } catch (e2) {}
        }
      } catch (e3) {}
    });
  }

  function settings() {
    return (
      window.nebulaChipSettings || {
        enabled: true,
        hideTags: true,
        step: 0.1,
      }
    );
  }

  function step() {
    var s = parseFloat(settings().step);
    return isFinite(s) && s > 0 ? s : 0.1;
  }

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function promptTextarea(key) {
    if (key === "txt2img" || key === "img2img") {
      return $("#" + key + "_prompt textarea") || $("#" + key + "_prompt input") || null;
    }
    if (key === "txt2img_neg" || key === "img2img_neg") {
      var tab = key.replace("_neg", "");
      return (
        $("#" + tab + "_neg_prompt textarea") ||
        $("#" + tab + "_neg_prompt input") ||
        $("#" + tab + "_negative_prompt textarea") ||
        null
      );
    }
    return null;
  }

  function promptRoot(key) {
    if (key === "txt2img" || key === "img2img") {
      return $("#" + key + "_prompt") || $("#" + key + "_prompt_container") || null;
    }
    if (key === "txt2img_neg" || key === "img2img_neg") {
      var tab = key.replace("_neg", "");
      return (
        $("#" + tab + "_neg_prompt") ||
        $("#" + tab + "_negative_prompt") ||
        $("#" + tab + "_neg_prompt_container") ||
        null
      );
    }
    return null;
  }

  function parseLoras(text) {
    var out = [];
    var seen = {};
    var m;
    LORA_RE.lastIndex = 0;
    var src = text || "";
    while ((m = LORA_RE.exec(src)) !== null) {
      var name = m[1].trim();
      var w = 1.0;
      if (m[2] !== undefined && m[2] !== "") w = parseFloat(m[2]);
      if (!isFinite(w)) w = 1.0;
      var k = name.toLowerCase();
      if (seen[k]) {
        for (var i = 0; i < out.length; i++) {
          if (out[i].name.toLowerCase() === k) {
            out[i].weight = w;
            break;
          }
        }
      } else {
        seen[k] = true;
        out.push({ name: name, weight: w });
      }
    }
    return out;
  }

  function stripLoras(text) {
    return (text || "").replace(LORA_RE, "");
  }

  function normalizeLoraName(n) {
    n = String(n || "").trim().replace(/\\/g, "/");
    var parts = n.split("/");
    n = parts[parts.length - 1];
    n = n.replace(/\.(safetensors|pt|ckpt|bin)$/i, "");
    n = n.toLowerCase().replace(/[\s\-]+/g, "_");
    return n;
  }

  function namesMatch(a, b) {
    var na = normalizeLoraName(a);
    var nb = normalizeLoraName(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    // Path suffix only: "folder/foo_v1" vs "foo_v1" — require full segment equality
    var pa = na.split("/");
    var pb = nb.split("/");
    if (pa[pa.length - 1] === pb[pb.length - 1] && pa[pa.length - 1].length >= 2) return true;
    return false;
  }

  function getActivationMap(key) {
    if (!ACTIVATION_STORE[key]) ACTIVATION_STORE[key] = {};
    return ACTIVATION_STORE[key];
  }

  /**
   * Track the exact activation/trigger instance added for a LoRA.
   * Stores text + start index in the prompt at capture time.
   * Removal only happens if that same span is still intact; if the user
   * deleted or edited it, we forget it and do not touch other matches.
   */
  function setActivation(key, loraName, text, promptSnapshot) {
    var t = String(text || "").replace(LORA_RE, "").replace(/^[,;\s]+|[,;\s]+$/g, "").trim();
    if (!t || !loraName) return;
    var snap = promptSnapshot != null ? String(promptSnapshot) : "";
    var index = -1;
    if (snap) {
      index = snap.lastIndexOf(t);
    }
    getActivationMap(key)[normalizeLoraName(loraName)] = {
      text: t,
      index: index,
      length: t.length,
    };
  }

  function takeActivation(key, loraName) {
    var map = getActivationMap(key);
    var k = normalizeLoraName(loraName);
    var rec = map[k] || null;
    if (!rec) {
      Object.keys(map).forEach(function (mk) {
        if (!rec && namesMatch(mk, k)) rec = map[mk];
      });
    }
    if (rec) {
      Object.keys(map).forEach(function (mk) {
        if (mk === k || namesMatch(mk, k)) delete map[mk];
      });
    }
    // Legacy string entries
    if (typeof rec === "string") {
      return { text: rec, index: -1, length: rec.length };
    }
    return rec || null;
  }

  function getAliasMap(key) {
    if (!ALIAS_STORE[key]) ALIAS_STORE[key] = {};
    return ALIAS_STORE[key];
  }

  function registerAliases(key, canonicalName, aliasList) {
    if (!canonicalName) return;
    var map = getAliasMap(key);
    var canon = String(canonicalName).trim();
    map[normalizeLoraName(canon)] = canon;
    (aliasList || []).forEach(function (a) {
      var n = normalizeLoraName(a);
      if (n) map[n] = canon;
    });
  }

  function resolveCanonicalFromAliases(key, name) {
    var map = getAliasMap(key);
    var n = normalizeLoraName(name);
    if (map[n]) return map[n];
    // Only exact normalized alias keys (output name ↔ filename registered on add)
    return null;
  }

  function clearAliasesForLora(key, name) {
    var map = getAliasMap(key);
    Object.keys(map).forEach(function (k) {
      if (namesMatch(map[k], name) || namesMatch(k, name)) delete map[k];
    });
  }

  function removeActivationText(ta, rec) {
    if (!ta || !rec) return;
    if (typeof rec === "string") {
      rec = { text: rec, index: -1, length: String(rec).length };
    }
    var t = String(rec.text || "").trim();
    if (!t) return;
    var v = ta.value || "";
    var idx = typeof rec.index === "number" ? rec.index : -1;
    var len = rec.length || t.length;

    // Only remove the exact tracked instance. If the user deleted or edited it,
    // forget it — do not search the rest of the prompt for matching text.
    if (idx < 0 || idx + len > v.length) return;

    if (v.slice(idx, idx + len) === t) {
      var next = (v.slice(0, idx) + v.slice(idx + len))
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\s*,\s*,+/g, ",")
        .replace(/^\s*,\s*|\s*,\s*$/g, "")
        .trim();
      if (next !== v) setPromptValue(ta, next);
      return;
    }

    // Slight shift from edits elsewhere before the span: exact text only, near index
    var windowStart = Math.max(0, idx - 40);
    var windowEnd = Math.min(v.length, idx + len + 40);
    var window = v.slice(windowStart, windowEnd);
    var local = window.indexOf(t);
    if (local >= 0) {
      var abs = windowStart + local;
      var next2 = (v.slice(0, abs) + v.slice(abs + t.length))
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\s*,\s*,+/g, ",")
        .replace(/^\s*,\s*|\s*,\s*$/g, "")
        .trim();
      if (next2 !== v) setPromptValue(ta, next2);
    }
    // Edited or gone — leave the prompt alone
  }

  function cardDisplayNames(card) {
    var names = [];
    var seen = {};
    function add(x) {
      x = String(x || "").trim();
      if (!x) return;
      // Skip generic UI tokens that appear on every card
      var low = x.toLowerCase();
      if (
        low === "true" ||
        low === "false" ||
        low === "txt2img" ||
        low === "img2img" ||
        low === "null" ||
        low === "undefined" ||
        low === "lora" ||
        low === "lyco" ||
        /^[\d.]+$/.test(x)
      ) {
        return;
      }
      var variants = [x, x.replace(/\.(safetensors|pt|ckpt|bin)$/i, "")];
      var base = x.replace(/\\/g, "/").split("/").pop();
      if (base) {
        variants.push(base);
        variants.push(base.replace(/\.(safetensors|pt|ckpt|bin)$/i, ""));
      }
      variants.forEach(function (v) {
        v = String(v || "").trim();
        if (!v || v.length < 2) return;
        var k = v.toLowerCase();
        if (seen[k]) return;
        seen[k] = true;
        names.push(v);
      });
    }
    [
      "data-name",
      "data-sort-name",
      "data-filename",
      "data-path",
      "data-output-name",
      "data-outputname",
    ].forEach(function (attr) {
      add(card.getAttribute(attr));
    });
    card.querySelectorAll(".name, .label, .card-name, span.name").forEach(function (el) {
      add(el.textContent);
    });
    // Only pull real LoRA identities from onclick, not every quoted argument
    var oc = card.getAttribute("onclick") || "";
    LORA_RE.lastIndex = 0;
    var lm;
    while ((lm = LORA_RE.exec(oc)) !== null) {
      add(lm[1]);
    }
    LORA_RE.lastIndex = 0;
    var sm = oc.match(/['"]([^'"]+\.safetensors)['"]/i);
    if (sm) add(sm[1]);
    return names;
  }

  function extractActivationFromCard(card) {
    if (!card) return "";
    var attrs = ["data-activation-text", "data-activationtext", "data-prompt", "data-preferred-prompt"];
    for (var i = 0; i < attrs.length; i++) {
      var v = card.getAttribute(attrs[i]);
      if (v && String(v).trim()) return String(v).replace(LORA_RE, "").trim();
    }
    var oc = card.getAttribute("onclick") || "";
    var m = oc.match(/cardClicked\s*\(\s*['"][^'"]+['"]\s*,\s*['"]([^'"]*)['"]/);
    if (m && m[1]) {
      return m[1].replace(LORA_RE, "").replace(/\\n/g, "\n").trim();
    }
    return "";
  }

  function findCardForLora(loraName) {
    var cards = document.querySelectorAll(".extra-network-cards .card");
    for (var i = 0; i < cards.length; i++) {
      var names = cardDisplayNames(cards[i]);
      for (var n = 0; n < names.length; n++) {
        if (namesMatch(names[n], loraName)) return cards[i];
      }
    }
    return null;
  }

  function formatWeight(w) {
    if (!isFinite(w)) w = 1.0;
    return String(Math.round(w * 1000) / 1000);
  }

  function buildLoraString(loras) {
    return loras
      .map(function (L) {
        return "<lora:" + L.name + ":" + formatWeight(L.weight) + ">";
      })
      .join(" ");
  }

  function setPromptValue(ta, newVal) {
    if (!ta) return;
    var start = ta.selectionStart;
    var end = ta.selectionEnd;
    ta.value = newVal;
    try {
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      ta.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (e) {}
    try {
      if (window.updateInput) window.updateInput(ta);
    } catch (e2) {}
    try {
      if (typeof start === "number") {
        ta.setSelectionRange(Math.min(start, newVal.length), Math.min(end, newVal.length));
      }
    } catch (e3) {}
  }

  function readLorasFromChips(key) {
    var host = $("#nebula-lora-chips-" + key);
    var loras = [];
    if (!host) return loras;
    host.querySelectorAll(".nebula-lora-chip").forEach(function (chip) {
      var name = chip.getAttribute("data-name");
      var input = chip.querySelector(".nebula-lora-weight");
      var w = input ? parseFloat(input.value) : 1.0;
      if (!name) return;
      if (!isFinite(w)) w = 1.0;
      loras.push({ name: name, weight: w });
    });
    return loras;
  }

  function bridgeField(key) {
    var id = "nebula_lora_tags_" + key;
    var scope = tabRootForKey(key);
    var root = null;
    try {
      // Prefer field inside the matching tab panel (prevents cross-tab Gradio id collisions)
      if (scope && scope.querySelector) {
        root = scope.querySelector('[id="' + id + '"]');
      }
    } catch (e) {
      try {
        root = scope.querySelector('[id="' + id + '"]');
      } catch (e2) {}
    }
    if (!root) {
      // Fallback: scan all matches and pick one inside the correct tab root
      var all = document.querySelectorAll('[id="' + id + '"]');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (scope && scope !== document.body && scope.contains(el)) {
          root = el;
          break;
        }
      }
      if (!root && all.length) root = all[0];
    }
    if (!root) root = document.getElementById(id);
    if (!root) return null;
    return root.querySelector("textarea") || root.querySelector("input") || root;
  }

  function syncHiddenBridge(key) {
    var host = $("#nebula-lora-chips-" + key);
    var fromChips = buildLoraString(readLorasFromChips(key));
    var tags;
    // When the chip host exists, chips are authoritative — including an empty list
    // after the user removes the last chip (do NOT revive tags from the attribute).
    if (host && settings().enabled) {
      tags = fromChips;
    } else {
      tags = fromChips;
      if (!tags) {
        var ta0 = promptTextarea(key);
        tags = (ta0 && ta0.getAttribute("data-nebula-lora-tags")) || HIDDEN_STORE[key] || "";
      }
    }
    tags = tags || "";
    HIDDEN_STORE[key] = tags;
    var ta = promptTextarea(key);
    if (ta) {
      if (tags) ta.setAttribute("data-nebula-lora-tags", tags);
      else ta.removeAttribute("data-nebula-lora-tags");
    }
    var field = bridgeField(key);
    if (!field) return tags;
    // Always force Gradio hidden field to match (generate path depends on this)
    if (field.value !== tags) {
      field.value = tags;
      try {
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      } catch (e) {}
      try {
        if (window.updateInput) window.updateInput(field);
      } catch (e2) {}
    } else {
      // Same string — still nudge Gradio in case internal state drifted
      try {
        if (window.updateInput) window.updateInput(field);
      } catch (e3) {}
    }
    return tags;
  }

  function syncPromptFromChips(key) {
    var ta = promptTextarea(key);
    if (!ta) return;
    var loras = readLorasFromChips(key);
    var tagStr = buildLoraString(loras);
    var hide = !!settings().hideTags;

    SYNCING[key] = true;
    var base = stripLoras(ta.value || "");
    if (hide) {
      HIDDEN_STORE[key] = tagStr;
      if (ta.value !== base) setPromptValue(ta, base);
      if (tagStr) ta.setAttribute("data-nebula-lora-tags", tagStr);
      else ta.removeAttribute("data-nebula-lora-tags");
    } else {
      HIDDEN_STORE[key] = "";
      ta.removeAttribute("data-nebula-lora-tags");
      var next = base;
      if (tagStr) next = base ? base + " " + tagStr : tagStr;
      if (ta.value !== next) setPromptValue(ta, next);
    }
    setTimeout(function () {
      SYNCING[key] = false;
    }, 80);
    syncHiddenBridge(key);
  }

  function makeChip(key, name, weight) {
    var chip = document.createElement("div");
    chip.className = "nebula-lora-chip";
    chip.setAttribute("data-name", name);

    var label = document.createElement("span");
    label.className = "nebula-lora-name";
    label.textContent = name;
    label.title = name;

    var controls = document.createElement("div");
    controls.className = "nebula-lora-controls";

    var down = document.createElement("button");
    down.type = "button";
    down.className = "nebula-lora-btn";
    down.textContent = "▾";
    down.title = "Decrease strength";

    var input = document.createElement("input");
    input.type = "text";
    input.className = "nebula-lora-weight";
    input.value = formatWeight(weight);
    input.title = "LoRA strength (supports negative; up to 3 digits)";
    input.inputMode = "decimal";
    // Font size only — prevent browser default flash on re-render
    input.style.setProperty("font-size", "0.8rem", "important");
    input.addEventListener("blur", function () {
      var v = parseFloat(input.value);
      input.value = formatWeight(isFinite(v) ? v : 1.0);
    });
    input.addEventListener("input", function () {
      var t = input.value;
      // Allow leading -, digits, one dot; max 3 digit characters
      t = t.replace(/[^0-9.\-]/g, "");
      if (t.indexOf("-") > 0) t = t.replace(/-/g, "");
      var parts = t.match(/^(-?)(\d*)(\.?\d*)/);
      if (parts) {
        var sign = parts[1] || "";
        var a = parts[2] || "";
        var b = parts[3] || "";
        var digits = (a + b).replace(/\./g, "");
        if (digits.length > 3) {
          // Trim excess digits from the end
          var keep = 0;
          var out = "";
          var raw = a + b;
          for (var i = 0; i < raw.length; i++) {
            var ch = raw.charAt(i);
            if (ch >= "0" && ch <= "9") {
              if (keep >= 3) continue;
              keep++;
            }
            out += ch;
          }
          t = sign + out;
        } else {
          t = sign + a + b;
        }
      }
      if (input.value !== t) input.value = t;
    });

    var up = document.createElement("button");
    up.type = "button";
    up.className = "nebula-lora-btn";
    up.textContent = "▴";
    up.title = "Increase strength";

    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "nebula-lora-remove";
    remove.textContent = "×";
    remove.title = "Remove LoRA";

    function applyWeight(w) {
      if (!isFinite(w)) w = 1.0;
      input.value = formatWeight(w);
      syncPromptFromChips(key);
    }

    down.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      applyWeight(parseFloat(input.value) - step());
    });
    up.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      applyWeight(parseFloat(input.value) + step());
    });
    input.addEventListener("input", function (e) {
      e.stopPropagation();
    });
    input.addEventListener("change", function (e) {
      e.stopPropagation();
      applyWeight(parseFloat(input.value));
    });
    input.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        applyWeight(parseFloat(input.value));
        input.blur();
      }
    });
    input.addEventListener("click", function (e) {
      e.stopPropagation();
    });
    input.addEventListener("focus", function (e) {
      e.stopPropagation();
    });
    remove.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      // Block refreshFromPrompt while we mutate prompt (setPromptValue fires input)
      SYNCING[key] = true;
      var act = takeActivation(key, name);
      if (!act) {
        var card = findCardForLora(name);
        var rawAct = extractActivationFromCard(card);
        if (rawAct) act = { text: rawAct, index: -1, length: rawAct.length };
      }
      // Remove chip + tag from store FIRST so any prompt input handler cannot recreate it
      var remaining = readLorasFromChips(key).filter(function (L) {
        return !namesMatch(L.name, name);
      });
      var tagStr = buildLoraString(remaining);
      HIDDEN_STORE[key] = tagStr;
      clearAliasesForLora(key, name);
      var ta = promptTextarea(key);
      if (ta) {
        if (tagStr) ta.setAttribute("data-nebula-lora-tags", tagStr);
        else ta.removeAttribute("data-nebula-lora-tags");
      }
      chip.remove();
      renderChips(key, remaining);
      syncHiddenBridge(key);
      if (ta && act) removeActivationText(ta, act);
      setTimeout(function () {
        SYNCING[key] = false;
      }, 120);
    });

    controls.appendChild(down);
    controls.appendChild(input);
    controls.appendChild(up);
    chip.appendChild(label);
    chip.appendChild(controls);
    chip.appendChild(remove);
    return chip;
  }

  function ensureHost(key) {
    var id = "nebula-lora-chips-" + key;
    var existing = $("#" + id);
    var root = promptRoot(key);
    var ta = promptTextarea(key);
    var mount = root;
    if (!mount && ta) {
      var el = ta.parentElement;
      for (var i = 0; i < 6 && el; i++) {
        if (el.classList && (el.classList.contains("block") || el.id)) {
          mount = el;
          break;
        }
        el = el.parentElement;
      }
      if (!mount) mount = ta.parentElement;
    }
    if (!mount) return existing || null;
    if (existing) {
      if (existing.parentElement !== mount) mount.appendChild(existing);
      return existing;
    }
    var host = document.createElement("div");
    host.id = id;
    host.className = "nebula-lora-chips nebula-lora-empty";
    host.setAttribute("data-key", key);
    if (key.indexOf("_neg") >= 0) host.classList.add("nebula-lora-chips-neg");
    mount.appendChild(host);
    return host;
  }

  function renderChips(key, loras) {
    var host = ensureHost(key);
    if (!host) return;
    var ae = document.activeElement;
    if (ae && host.contains(ae) && ae.classList && ae.classList.contains("nebula-lora-weight")) {
      return;
    }
    if (!settings().enabled) {
      host.innerHTML = "";
      host.classList.add("nebula-lora-empty");
      host.style.display = "none";
      return;
    }
    host.style.display = "";
    host.innerHTML = "";
    if (!loras.length) {
      host.classList.add("nebula-lora-empty");
      syncHiddenBridge(key);
      return;
    }
    host.classList.remove("nebula-lora-empty");
    loras.forEach(function (L) {
      host.appendChild(makeChip(key, L.name, L.weight));
    });
    syncHiddenBridge(key);
  }

  function mergeLoraLists(base, extra) {
    var out = [];
    var idx = {};
    function upsert(L) {
      if (!L || !L.name) return;
      var k = L.name.toLowerCase();
      if (idx[k] !== undefined) {
        out[idx[k]].weight = L.weight;
        out[idx[k]].name = L.name;
      } else {
        idx[k] = out.length;
        out.push({ name: L.name, weight: L.weight });
      }
    }
    (base || []).forEach(upsert);
    (extra || []).forEach(upsert);
    return out;
  }

  function fullTextForParse(key, ta) {
    var visible = (ta && ta.value) || "";
    if (settings().hideTags) {
      var hidden = (ta && ta.getAttribute("data-nebula-lora-tags")) || HIDDEN_STORE[key] || "";
      return visible + " " + hidden;
    }
    return visible;
  }

  function refreshFromPrompt(key) {
    if (SYNCING[key]) return;
    var hostCheck = document.getElementById("nebula-lora-chips-" + key);
    if (hostCheck) {
      var ae = document.activeElement;
      if (ae && hostCheck.contains(ae) && ae.classList && ae.classList.contains("nebula-lora-weight")) {
        return;
      }
    }
    if (!settings().enabled) {
      var host = ensureHost(key);
      if (host) {
        host.innerHTML = "";
        host.classList.add("nebula-lora-empty");
        host.style.display = "none";
      }
      return;
    }
    var ta = promptTextarea(key);
    if (!ta) return;
    var raw = ta.value || "";
    var loras;

    if (settings().hideTags && !SYNCING[key]) {
      LORA_RE.lastIndex = 0;
      var hasLiveTags = LORA_RE.test(raw);
      LORA_RE.lastIndex = 0;

      var storeStr = ta.getAttribute("data-nebula-lora-tags") || HIDDEN_STORE[key] || "";
      var stored = mergeLoraLists(
        parseLoras(storeStr),
        readLorasFromChips(key)
      );
      var visible = hasLiveTags ? parseLoras(raw) : [];

      if (hasLiveTags) {
        // Always union store/chips with newly appeared live tags (multi-LoRA)
        loras = mergeLoraLists(stored, visible);
        var tags = buildLoraString(loras);
        HIDDEN_STORE[key] = tags;
        if (tags) ta.setAttribute("data-nebula-lora-tags", tags);
        else ta.removeAttribute("data-nebula-lora-tags");
        var base = stripLoras(raw);
        if (raw !== base) {
          SYNCING[key] = true;
          setPromptValue(ta, base);
          setTimeout(function () {
            SYNCING[key] = false;
          }, 80);
        }
      } else {
        loras = stored;
        var tags2 = buildLoraString(loras);
        HIDDEN_STORE[key] = tags2;
        if (tags2) ta.setAttribute("data-nebula-lora-tags", tags2);
        else ta.removeAttribute("data-nebula-lora-tags");
      }
    } else {
      loras = parseLoras(fullTextForParse(key, ta));
    }
    renderChips(key, loras);
  }

  function bindPrompt(key) {
    var ta = promptTextarea(key);
    if (!ta || ta.dataset.nebulaLoraBound) return;
    ta.dataset.nebulaLoraBound = "1";
    ta.addEventListener("input", function () {
      refreshFromPrompt(key);
    });
    ta.addEventListener("change", function () {
      refreshFromPrompt(key);
    });
  }

  function flushLoraBridgeForTab(tab) {
    // Only this generation tab's pos+neg bridges — never the other tab
    try {
      syncHiddenBridge(tab);
      syncHiddenBridge(tab + "_neg");
    } catch (e) {}
    try {
      syncHiddenBridge(tab);
      syncHiddenBridge(tab + "_neg");
    } catch (e2) {}
    // Keep the other tab's Gradio fields aligned with their own stores (no bleed)
    try {
      reassertOtherTabBridges(tab);
    } catch (e3) {}
  }

  function bindGenerate(tab) {
    var btn = document.getElementById(tab + "_generate");
    if (!btn || btn.dataset.nebulaLoraGen) return;
    btn.dataset.nebulaLoraGen = "1";
    // Capture phase on mousedown + click so tags are in the bridge before Gradio submit
    var flush = function () {
      flushLoraBridgeForTab(tab);
    };
    btn.addEventListener("mousedown", flush, true);
    btn.addEventListener("click", flush, true);
    // Keyboard submit (Enter on button)
    btn.addEventListener(
      "keydown",
      function (e) {
        if (e.key === "Enter" || e.keyCode === 13) flush();
      },
      true
    );
  }

  function allKeys() {
    return SLOTS.map(function (s) {
      return s.key;
    });
  }

  window.nebulaRefreshLoraChips = function (tab) {
    [tab, tab + "_neg"].forEach(function (key) {
      try {
        refreshFromPrompt(key);
      } catch (e) {}
    });
  };

  window.nebulaSetLoraTags = function (tab, tagStr) {
    var key = tab;
    tagStr = tagStr || "";
    HIDDEN_STORE[key] = tagStr;
    var ta = promptTextarea(key);
    if (ta) {
      if (tagStr) ta.setAttribute("data-nebula-lora-tags", tagStr);
      else ta.removeAttribute("data-nebula-lora-tags");
      // Always keep visible prompt free of tags when hideTags is on (PNG Info Send, paste, etc.)
      if (settings().hideTags) {
        var cleaned = stripLoras(ta.value || "")
          .replace(/[ \t]{2,}/g, " ")
          .replace(/\s*,\s*,+/g, ",")
          .trim();
        if (ta.value !== cleaned) {
          SYNCING[key] = true;
          setPromptValue(ta, cleaned);
          setTimeout(function () {
            SYNCING[key] = false;
          }, 80);
        }
      }
    }
    renderChips(key, parseLoras(tagStr));
    syncHiddenBridge(key);
  };

  /**
   * Apply LoRAs from structured list without ever leaving tags in the visible prompt.
   * Used by PNG Info Send and similar paths.
   */
  window.nebulaApplyLorasDirect = function (tab, loras) {
    loras = loras || [];
    var key = tab;
    var tagStr = buildLoraString(loras);
    var cfg = settings();
    HIDDEN_STORE[key] = tagStr;
    var ta = promptTextarea(key);
    if (ta) {
      if (tagStr) ta.setAttribute("data-nebula-lora-tags", tagStr);
      else ta.removeAttribute("data-nebula-lora-tags");
      if (cfg.hideTags || cfg.enabled) {
        var cleaned = stripLoras(ta.value || "")
          .replace(/[ \t]{2,}/g, " ")
          .replace(/\s*,\s*,+/g, ",")
          .trim();
        if (ta.value !== cleaned) {
          SYNCING[key] = true;
          setPromptValue(ta, cleaned);
          setTimeout(function () {
            SYNCING[key] = false;
          }, 80);
        }
      }
    }
    if (cfg.enabled) {
      renderChips(key, loras);
    }
    syncHiddenBridge(key);
  };

  window.nebulaClearLoraStore = function (tab) {
    [tab, tab + "_neg"].forEach(function (key) {
      HIDDEN_STORE[key] = "";
      ACTIVATION_STORE[key] = {};
      ALIAS_STORE[key] = {};
      SYNCING[key] = false;
      var host = document.getElementById("nebula-lora-chips-" + key);
      if (host) {
        host.innerHTML = "";
        host.classList.add("nebula-lora-empty");
      }
      var ta = promptTextarea(key);
      if (ta) {
        ta.removeAttribute("data-nebula-lora-tags");
        var cleaned = stripLoras(ta.value || "");
        if (ta.value !== cleaned) setPromptValue(ta, cleaned);
      }
      syncHiddenBridge(key);
    });
  };

  function removeLoraEverywhere(key, name, card) {
    var ta = promptTextarea(key);
    var act = takeActivation(key, name);
    if (!act && card) act = extractActivationFromCard(card);
    if (!act) {
      var c2 = findCardForLora(name);
      if (c2) act = extractActivationFromCard(c2);
    }
    if (act && ta) removeActivationText(ta, act);

    // Drop matching chips / store entries (fuzzy)
    var remaining = readLorasFromChips(key).filter(function (L) {
      return !namesMatch(L.name, name);
    });
    // Also filter stored string in case chips were stale
    var storeParsed = parseLoras(HIDDEN_STORE[key] || "");
    remaining = mergeLoraLists(
      remaining,
      storeParsed.filter(function (L) {
        return !namesMatch(L.name, name);
      })
    );
    // Dedup: only those not matching name
    remaining = remaining.filter(function (L) {
      return !namesMatch(L.name, name);
    });

    var tags = buildLoraString(remaining);
    HIDDEN_STORE[key] = tags;
    if (ta) {
      var raw = ta.value || "";
      // Remove only this LoRA's live tags
      var cleaned = raw.replace(LORA_RE, function (full, n) {
        return namesMatch(n, name) ? "" : full;
      });
      cleaned = cleaned
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\s*,\s*,+/g, ",")
        .replace(/^\s*,\s*|\s*,\s*$/g, "")
        .trim();
      if (settings().hideTags) {
        // Tags stay in the store, not the visible prompt
        cleaned = stripLoras(cleaned);
        if (tags) ta.setAttribute("data-nebula-lora-tags", tags);
        else ta.removeAttribute("data-nebula-lora-tags");
      } else {
        // Visible prompt keeps remaining tags
        if (tags && cleaned.indexOf("<lora:") < 0) {
          cleaned = cleaned ? cleaned + " " + tags : tags;
        }
        ta.removeAttribute("data-nebula-lora-tags");
      }
      SYNCING[key] = true;
      if (ta.value !== cleaned) setPromptValue(ta, cleaned);
      setTimeout(function () {
        SYNCING[key] = false;
      }, 80);
    }
    clearAliasesForLora(key, name);
    renderChips(key, remaining);
    syncHiddenBridge(key);
    reassertOtherTabBridges(key);
  }


  function resolveKeyFromCardClick(tabname, allowNegativePrompt) {
    var tab;
    if (tabname === "img2img" || tabname === "txt2img") tab = tabname;
    else tab = activeMainTab();
    // Match Forge: negative if neg field focused, else positive
    try {
      var ae = document.activeElement;
      if (ae && (ae.tagName === "TEXTAREA" || ae.tagName === "INPUT")) {
        var id = (ae.id || "") + " " + (ae.getAttribute("data-testid") || "");
        var parent = ae.closest("[id]");
        var pid = parent ? parent.id || "" : "";
        if (
          /neg/i.test(id) ||
          /neg/i.test(pid) ||
          ae.closest("#" + tab + "_neg_prompt, #" + tab + "_negative_prompt")
        ) {
          return tab + "_neg";
        }
      }
    } catch (e) {}
    return tab;
  }

  /**
   * Bypass: never let <lora:...> hit the visible prompt when hideTags is on.
   * Tags go straight to HIDDEN_STORE + chips + Python bridge; only trigger words
   * are passed through to stock cardClicked for insertion into the prompt.
   */
  function wrapCardClicked() {
    if (typeof window.cardClicked !== "function") return;
    if (window.cardClicked.__nebulaWrapped) return;
    var orig = window.cardClicked;
    function wrapped(tabname, textToAdd, allowNegativePrompt) {
      var cfg = settings();
      textToAdd = textToAdd == null ? "" : String(textToAdd);

      if (!cfg.enabled || !cfg.hideTags) {
        return orig.call(this, tabname, textToAdd, allowNegativePrompt);
      }

      var loras = parseLoras(textToAdd);
      var activation = stripLoras(textToAdd)
        .replace(/^[,;\s]+|[,;\s]+$/g, "")
        .trim();

      if (!loras.length) {
        // Not a LoRA card insert — pass through unchanged
        return orig.call(this, tabname, textToAdd, allowNegativePrompt);
      }

      var key = resolveKeyFromCardClick(tabname, allowNegativePrompt);
      var ta = promptTextarea(key);
      var existing = mergeLoraLists(
        parseLoras(HIDDEN_STORE[key] || ""),
        readLorasFromChips(key)
      );

      // Merge new tags into hidden store (never into visible prompt)
      var merged = mergeLoraLists(existing, loras);
      var tags = buildLoraString(merged);
      HIDDEN_STORE[key] = tags;
      if (ta) {
        if (tags) ta.setAttribute("data-nebula-lora-tags", tags);
        else ta.removeAttribute("data-nebula-lora-tags");
        // Ensure no live tags remain if any slipped in
        var raw = ta.value || "";
        if (LORA_RE.test(raw)) {
          LORA_RE.lastIndex = 0;
          SYNCING[key] = true;
          setPromptValue(ta, stripLoras(raw).replace(/[ \t]{2,}/g, " ").trim());
          setTimeout(function () {
            SYNCING[key] = false;
          }, 80);
        }
      }
      renderChips(key, merged);
      syncHiddenBridge(key);
      reassertOtherTabBridges(key);

      loras.forEach(function (L) {
        if (activation) {
          setActivation(key, L.name, activation, (ta && ta.value) || "");
        }
        registerAliases(key, L.name, [L.name, tabname]);
      });

      // Only trigger words go through stock insert (no <lora:...> flash)
      if (activation) {
        return orig.call(this, tabname, activation, allowNegativePrompt);
      }
      return;
    }
    wrapped.__nebulaWrapped = true;
    window.cardClicked = wrapped;
  }

  function armExtraNetworksToggle() {
    if (document.documentElement.dataset.nebulaEnLora) return;
    document.documentElement.dataset.nebulaEnLora = "1";

    document.addEventListener(
      "click",
      function (e) {
        if (!settings().enabled) return;
        var card = e.target && e.target.closest && e.target.closest(".extra-network-cards .card");
        if (!card) return;

        var names = cardDisplayNames(card);
        if (!names.length) return;
        var primaryName = names[0].replace(/\.(safetensors|pt|ckpt)$/i, "");

        // Shared Extra Networks drawers are common — always prefer the active main tab
        var tab = activeMainTab();
        try {
          if (card.closest("#tab_img2img, #img2img_extra_networks, #img2img_lora, #img2img_extra_tabs")) {
            tab = "img2img";
          } else if (card.closest("#tab_txt2img, #txt2img_extra_networks, #txt2img_lora, #txt2img_extra_tabs")) {
            tab = "txt2img";
          }
        } catch (err) {}
        var key = tab;
        var ta = promptTextarea(key);

        // Active set = chips + hidden store (authoritative when tags are hidden)
        var existing = mergeLoraLists(
          readLorasFromChips(key),
          parseLoras(HIDDEN_STORE[key] || (ta && ta.getAttribute("data-nebula-lora-tags")) || "")
        );

        var foundName = null;
        // 1) Exact alias: card output-name was registered → tag filename on add
        for (var n = 0; n < names.length && !foundName; n++) {
          var canon = resolveCanonicalFromAliases(key, names[n]);
          if (!canon) continue;
          for (var i = 0; i < existing.length; i++) {
            if (namesMatch(existing[i].name, canon)) {
              foundName = existing[i].name;
              break;
            }
          }
        }
        // 2) Strict name match card label ↔ active tag name
        for (var i2 = 0; i2 < existing.length && !foundName; i2++) {
          for (var n2 = 0; n2 < names.length; n2++) {
            if (namesMatch(existing[i2].name, names[n2])) {
              foundName = existing[i2].name;
              break;
            }
          }
        }

        // Already active → remove tag, chip, and trigger words (do not let Forge re-add)
        if (foundName) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          removeLoraEverywhere(key, foundName, card);
          return;
        }

        // Not active → let Forge add tag + triggers; then merge into chips and record activation
        if (!ta) return;
        var before = stripLoras(ta.value || "").trim();
        var existingSnap = existing.slice();

        function afterAddCapture() {
          if (SYNCING[key]) {
            setTimeout(afterAddCapture, 50);
            return;
          }
          var after = stripLoras(ta.value || "").trim();
          var activation = "";
          if (after && after !== before) {
            if (before && after.indexOf(before) >= 0) {
              activation = after.replace(before, "").trim();
            } else if (!before) {
              activation = after;
            }
          }
          var fromCard = extractActivationFromCard(card);
          if (fromCard && (!activation || activation.length > 300)) activation = fromCard;
          activation = (activation || "").replace(LORA_RE, "").replace(/^[,;\s]+|[,;\s]+$/g, "").trim();

          refreshFromPrompt(key);

          var now = mergeLoraLists(
            readLorasFromChips(key),
            parseLoras(HIDDEN_STORE[key] || "")
          );
          var newOnes = now.filter(function (L) {
            return !existingSnap.some(function (E) {
              return namesMatch(E.name, L.name);
            });
          });
          // Map card output-name / labels → actual tag filename used in chips
          if (newOnes.length) {
            newOnes.forEach(function (L) {
              registerAliases(key, L.name, names.concat([primaryName]));
              if (activation) setActivation(key, L.name, activation, after);
            });
          } else {
            // Re-clicked matching failed but Forge may have updated weight — still alias
            now.forEach(function (L) {
              registerAliases(key, L.name, names.concat([primaryName]));
            });
            if (activation) setActivation(key, primaryName, activation, after);
          }
        }
        setTimeout(afterAddCapture, 150);
      },
      true
    );
  }

  function armPngInfoSendClear() {
    if (document.documentElement.dataset.nebulaPngSend) return;
    document.documentElement.dataset.nebulaPngSend = "1";
    document.addEventListener(
      "click",
      function (e) {
        var btn = e.target && e.target.closest && e.target.closest("button");
        if (!btn) return;
        var tabPng = document.getElementById("tab_pnginfo");
        if (!tabPng || !tabPng.contains(btn)) return;
        var label = (btn.textContent || btn.value || "").replace(/\s+/g, " ").trim().toLowerCase();
        var target = null;
        if (label.indexOf("send to txt2img") >= 0 || label.indexOf("send to text") >= 0) target = "txt2img";
        else if (label.indexOf("send to img2img") >= 0) target = "img2img";
        if (!target) return;
        window.nebulaClearLoraStore(target);
      },
      true
    );
  }

  function boot() {
    allKeys().forEach(function (key) {
      ensureHost(key);
      bindPrompt(key);
      refreshFromPrompt(key);
      syncHiddenBridge(key);
    });
    ["txt2img", "img2img"].forEach(bindGenerate);
    wrapCardClicked();
    armExtraNetworksToggle();
    armPngInfoSendClear();
  }

  // Light maintenance only: re-bind late-loaded DOM. Do NOT refreshFromPrompt on a timer
  // (that fought typing and caused chip/font flicker). Refreshes are event-driven:
  // prompt input/change, chip edits, Extra Networks card click, Generate mousedown/click.
  setInterval(function () {
    try {
      wrapCardClicked();
      allKeys().forEach(function (key) {
        ensureHost(key);
        bindPrompt(key);
      });
      ["txt2img", "img2img"].forEach(bindGenerate);
    } catch (eMaint) {}
  }, 5000);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(function(){ wrapCardClicked(); boot(); });
  } catch (e) {}
  try {
    onUiUpdate(function () {
      allKeys().forEach(function (key) {
        bindPrompt(key);
        ensureHost(key);
      });
      ["txt2img", "img2img"].forEach(bindGenerate);
    });
  } catch (e2) {}
})();
