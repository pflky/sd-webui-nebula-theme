/**
 * Nebula — LoRA chips under positive AND negative prompts.
 * Supports negative weights. Step from settings (default 0.1).
 * Optional: hide tags in textareas; Python bridge applies them on generate.
 */
(function () {
  "use strict";

  var LORA_RE = /<lora:([^:>]+)(?::(-?[0-9]*\.?[0-9]+))?>/gi;
  // Keys: txt2img, txt2img_neg, img2img, img2img_neg
  var SYNCING = {};
  var HIDDEN_STORE = {};

  var SLOTS = [
    { tab: "txt2img", which: "pos", key: "txt2img" },
    { tab: "txt2img", which: "neg", key: "txt2img_neg" },
    { tab: "img2img", which: "pos", key: "img2img" },
    { tab: "img2img", which: "neg", key: "img2img_neg" },
  ];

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
      return (
        $("#" + key + "_prompt textarea") ||
        $("#" + key + "_prompt input") ||
        null
      );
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
    var root = document.getElementById(id) || document.querySelector('[id="' + id + '"]');
    if (!root) return null;
    return (
      root.querySelector("textarea") ||
      root.querySelector("input") ||
      (root.tagName === "TEXTAREA" || root.tagName === "INPUT" ? root : null)
    );
  }

  function syncHiddenBridge(key) {
    var tags = buildLoraString(readLorasFromChips(key));
    if (!tags) {
      var ta = promptTextarea(key);
      tags = (ta && ta.getAttribute("data-nebula-lora-tags")) || HIDDEN_STORE[key] || "";
    }
    HIDDEN_STORE[key] = tags || "";
    var ta = promptTextarea(key);
    if (ta) {
      if (tags) ta.setAttribute("data-nebula-lora-tags", tags);
      else ta.removeAttribute("data-nebula-lora-tags");
    }
    var field = bridgeField(key);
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

  function injectHiddenTags(key) {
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
    input.title = "LoRA strength (supports negative)";
    input.inputMode = "decimal";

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
    input.addEventListener("change", function () {
      applyWeight(parseFloat(input.value));
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        applyWeight(parseFloat(input.value));
        input.blur();
      }
    });
    remove.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      chip.remove();
      syncPromptFromChips(key);
      var host = $("#nebula-lora-chips-" + key);
      if (host && !host.querySelector(".nebula-lora-chip")) host.classList.add("nebula-lora-empty");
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
    var loras = parseLoras(fullTextForParse(key, ta));
    if (settings().hideTags && !SYNCING[key]) {
      var tags = buildLoraString(loras);
      var raw = ta.value || "";
      if (LORA_RE.test(raw)) {
        LORA_RE.lastIndex = 0;
        var base = stripLoras(raw);
        if (tags) {
          HIDDEN_STORE[key] = tags;
          ta.setAttribute("data-nebula-lora-tags", tags);
        }
        if (raw !== base) {
          SYNCING[key] = true;
          setPromptValue(ta, base);
          setTimeout(function () {
            SYNCING[key] = false;
          }, 80);
        }
      } else if (tags) {
        HIDDEN_STORE[key] = tags;
        ta.setAttribute("data-nebula-lora-tags", tags);
      }
      LORA_RE.lastIndex = 0;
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

  function bindGenerate(tab) {
    var btn = document.getElementById(tab + "_generate");
    if (!btn || btn.dataset.nebulaLoraGen) return;
    btn.dataset.nebulaLoraGen = "1";
    btn.addEventListener(
      "click",
      function () {
        injectHiddenTags(tab);
        injectHiddenTags(tab + "_neg");
      },
      true
    );
  }

  function allKeys() {
    return SLOTS.map(function (s) {
      return s.key;
    });
  }

  function boot() {
    allKeys().forEach(function (key) {
      ensureHost(key);
      bindPrompt(key);
      refreshFromPrompt(key);
      syncHiddenBridge(key);
    });
    ["txt2img", "img2img"].forEach(bindGenerate);
  }

  setInterval(function () {
    allKeys().forEach(function (key) {
      ensureHost(key);
      bindPrompt(key);
      refreshFromPrompt(key);
      syncHiddenBridge(key);
    });
    ["txt2img", "img2img"].forEach(bindGenerate);
  }, 900);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(boot);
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
