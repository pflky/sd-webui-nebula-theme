/**
 * Nebula — LoRA chips under the prompt
 * Supports negative weights. Step from settings (default 0.1).
 * Optional: hide tags in textarea while keeping them for generation.
 */
(function () {
  "use strict";

  // Capture optional minus sign on weight
  var LORA_RE = /<lora:([^:>]+)(?::(-?[0-9]*\.?[0-9]+))?>/gi;
  var SYNCING = { txt2img: false, img2img: false };
  var HIDDEN_STORE = { txt2img: "", img2img: "" };

  function settings() {
    return (
      window.nebulaChipSettings || {
        enabled: true,
        hideTags: false,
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

  function promptTextarea(prefix) {
    return (
      $("#" + prefix + "_prompt textarea") ||
      $("#" + prefix + "_prompt input") ||
      null
    );
  }

  function promptRoot(prefix) {
    return $("#" + prefix + "_prompt") || $("#" + prefix + "_prompt_container") || null;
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
      if (m[2] !== undefined && m[2] !== "") {
        w = parseFloat(m[2]);
      }
      if (!isFinite(w)) w = 1.0;
      var key = name.toLowerCase();
      if (seen[key]) {
        for (var i = 0; i < out.length; i++) {
          if (out[i].name.toLowerCase() === key) {
            out[i].weight = w;
            break;
          }
        }
      } else {
        seen[key] = true;
        out.push({ name: name, weight: w });
      }
    }
    return out;
  }

  function stripLoras(text) {
    // Remove only <lora:...> tags. Do NOT trim or collapse spaces — that
    // steals spacebar input and trailing spaces while typing.
    return (text || "").replace(LORA_RE, "");
  }

  function formatWeight(w) {
    if (!isFinite(w)) w = 1.0;
    // keep up to 3 decimals, preserve sign
    var r = Math.round(w * 1000) / 1000;
    return String(r);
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

  function readLorasFromChips(prefix) {
    var host = $("#nebula-lora-chips-" + prefix);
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

  function syncPromptFromChips(prefix) {
    var ta = promptTextarea(prefix);
    if (!ta) return;
    var loras = readLorasFromChips(prefix);
    var tagStr = buildLoraString(loras);
    var hide = !!settings().hideTags;

    SYNCING[prefix] = true;
    var base = stripLoras(ta.value || "");
    if (hide) {
      HIDDEN_STORE[prefix] = tagStr;
      // Visible prompt without tags
      if (ta.value !== base) setPromptValue(ta, base);
      // Keep a data attribute for generate inject
      ta.setAttribute("data-nebula-lora-tags", tagStr);
    } else {
      HIDDEN_STORE[prefix] = "";
      ta.removeAttribute("data-nebula-lora-tags");
      var next = base;
      if (tagStr) next = base ? base + " " + tagStr : tagStr;
      if (ta.value !== next) setPromptValue(ta, next);
    }
    setTimeout(function () {
      SYNCING[prefix] = false;
    }, 80);
    syncHiddenBridge(prefix);
  }


  function bridgeField(prefix) {
    var id = "nebula_lora_tags_" + prefix;
    var root = document.getElementById(id);
    if (!root) {
      root = document.querySelector('[id="' + id + '"]');
    }
    if (!root) return null;
    return (
      root.querySelector("textarea") ||
      root.querySelector("input") ||
      (root.tagName === "TEXTAREA" || root.tagName === "INPUT" ? root : null)
    );
  }

  /** Keep hidden Gradio field in sync for Python process() — never touch visible prompt for tags */
  function syncHiddenBridge(prefix) {
    var tags = buildLoraString(readLorasFromChips(prefix));
    if (!tags) {
      var ta = promptTextarea(prefix);
      tags = (ta && ta.getAttribute("data-nebula-lora-tags")) || HIDDEN_STORE[prefix] || "";
    }
    HIDDEN_STORE[prefix] = tags || "";
    var ta = promptTextarea(prefix);
    if (ta) {
      if (tags) ta.setAttribute("data-nebula-lora-tags", tags);
      else ta.removeAttribute("data-nebula-lora-tags");
    }
    var field = bridgeField(prefix);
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

  function injectHiddenTags(prefix) {
    // Server-side bridge applies tags — only sync the hidden field
    syncHiddenBridge(prefix);
  }


  function renderChips(prefix, loras) {
    var host = ensureHost(prefix);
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
      return;
    }
    host.classList.remove("nebula-lora-empty");
    loras.forEach(function (L) {
      host.appendChild(makeChip(prefix, L.name, L.weight));
    });
    syncHiddenBridge(prefix);
  }

  function makeChip(prefix, name, weight) {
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
      syncPromptFromChips(prefix);
      // Re-read after sync to ensure chip not dropped for negatives
      var ta = promptTextarea(prefix);
      if (ta && settings().hideTags) {
        // chips remain; tags stored
      }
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
      syncPromptFromChips(prefix);
      var host = $("#nebula-lora-chips-" + prefix);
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

  function ensureHost(prefix) {
    var id = "nebula-lora-chips-" + prefix;
    var existing = $("#" + id);
    var root = promptRoot(prefix);
    var ta = promptTextarea(prefix);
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
    host.setAttribute("data-prefix", prefix);
    mount.appendChild(host);
    return host;
  }

  function fullTextForParse(prefix, ta) {
    var visible = (ta && ta.value) || "";
    if (settings().hideTags) {
      var hidden = ta.getAttribute("data-nebula-lora-tags") || HIDDEN_STORE[prefix] || "";
      // Prefer chips-driven hidden tags; merge parse sources
      return visible + " " + hidden;
    }
    return visible;
  }

  function refreshFromPrompt(prefix) {
    if (SYNCING[prefix]) return;
    if (!settings().enabled) {
      var host = ensureHost(prefix);
      if (host) {
        host.innerHTML = "";
        host.classList.add("nebula-lora-empty");
        host.style.display = "none";
      }
      return;
    }
    var ta = promptTextarea(prefix);
    if (!ta) return;
    var loras = parseLoras(fullTextForParse(prefix, ta));
    // If hideTags, strip visible tags once
    if (settings().hideTags && !SYNCING[prefix]) {
      var tags = buildLoraString(loras);
      var raw = ta.value || "";
      // Only strip when a lora tag is actually present in the visible field
      if (LORA_RE.test(raw)) {
        LORA_RE.lastIndex = 0;
        var base = stripLoras(raw);
        if (tags) {
          HIDDEN_STORE[prefix] = tags;
          ta.setAttribute("data-nebula-lora-tags", tags);
        }
        if (raw !== base) {
          SYNCING[prefix] = true;
          setPromptValue(ta, base);
          setTimeout(function () {
            SYNCING[prefix] = false;
          }, 80);
        }
      } else if (tags) {
        HIDDEN_STORE[prefix] = tags;
        ta.setAttribute("data-nebula-lora-tags", tags);
      }
      LORA_RE.lastIndex = 0;
    }
    renderChips(prefix, loras);
  }

  function bindPrompt(prefix) {
    var ta = promptTextarea(prefix);
    if (!ta || ta.dataset.nebulaLoraBound) return;
    ta.dataset.nebulaLoraBound = "1";
    ta.addEventListener("input", function () {
      refreshFromPrompt(prefix);
    });
    ta.addEventListener("change", function () {
      refreshFromPrompt(prefix);
    });
  }

  function bindGenerate(prefix) {
    var btn = document.getElementById(prefix + "_generate");
    if (!btn || btn.dataset.nebulaLoraGen) return;
    btn.dataset.nebulaLoraGen = "1";
    btn.addEventListener(
      "click",
      function () {
        injectHiddenTags(prefix);
      },
      true
    );
  }

  function boot() {
    ["txt2img", "img2img"].forEach(function (prefix) {
      ensureHost(prefix);
      bindPrompt(prefix);
      bindGenerate(prefix);
      refreshFromPrompt(prefix);
    });
  }

  setInterval(function () {
    ["txt2img", "img2img"].forEach(function (prefix) {
      ensureHost(prefix);
      bindGenerate(prefix);
      refreshFromPrompt(prefix);
      syncHiddenBridge(prefix);
    });
  }, 900);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(boot);
  } catch (e) {}
  try {
    onUiUpdate(function () {
      ["txt2img", "img2img"].forEach(function (prefix) {
        bindPrompt(prefix);
        bindGenerate(prefix);
        ensureHost(prefix);
      });
    });
  } catch (e2) {}
})();
