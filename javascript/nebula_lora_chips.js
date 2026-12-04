/**
 * Nebula — LoRA chips under the prompt
 * Mounted INSIDE the prompt component so styles / other rows stay aligned.
 */
(function () {
  "use strict";

  var LORA_RE = /<lora:([^:>]+)(?::([0-9]*\.?[0-9]+))?>/gi;
  var STEP = 0.05;
  var SYNCING = { txt2img: false, img2img: false };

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
    return (
      $("#" + prefix + "_prompt") ||
      $("#" + prefix + "_prompt_container") ||
      null
    );
  }

  function parseLoras(text) {
    var out = [];
    var seen = {};
    var m;
    LORA_RE.lastIndex = 0;
    while ((m = LORA_RE.exec(text)) !== null) {
      var name = m[1].trim();
      var w = m[2] !== undefined && m[2] !== "" ? parseFloat(m[2]) : 1.0;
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
    return text
      .replace(LORA_RE, "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/  +/g, " ")
      .trim();
  }

  function buildLoraString(loras) {
    return loras
      .map(function (L) {
        var w = Math.round(L.weight * 1000) / 1000;
        return "<lora:" + L.name + ":" + w + ">";
      })
      .join(" ");
  }

  function setPromptKeepingCaret(ta, newVal) {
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

  function syncPromptFromChips(prefix) {
    var ta = promptTextarea(prefix);
    if (!ta) return;
    var host = $("#nebula-lora-chips-" + prefix);
    if (!host) return;
    var loras = [];
    host.querySelectorAll(".nebula-lora-chip").forEach(function (chip) {
      var name = chip.getAttribute("data-name");
      var w = parseFloat(chip.querySelector(".nebula-lora-weight").value);
      if (!name) return;
      if (!isFinite(w)) w = 1.0;
      loras.push({ name: name, weight: w });
    });
    SYNCING[prefix] = true;
    var base = stripLoras(ta.value || "");
    var tagStr = buildLoraString(loras);
    var next = base;
    if (tagStr) next = base ? base + " " + tagStr : tagStr;
    if (ta.value !== next) setPromptKeepingCaret(ta, next);
    setTimeout(function () {
      SYNCING[prefix] = false;
    }, 50);
  }

  function renderChips(prefix, loras) {
    var host = ensureHost(prefix);
    if (!host) return;
    host.innerHTML = "";
    if (!loras.length) {
      host.classList.add("nebula-lora-empty");
      return;
    }
    host.classList.remove("nebula-lora-empty");
    loras.forEach(function (L) {
      host.appendChild(makeChip(prefix, L.name, L.weight));
    });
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
    input.value = String(Math.round(weight * 1000) / 1000);
    input.title = "LoRA strength";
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
      w = Math.round(w * 1000) / 1000;
      input.value = String(w);
      syncPromptFromChips(prefix);
    }

    down.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      applyWeight(parseFloat(input.value) - STEP);
    });
    up.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      applyWeight(parseFloat(input.value) + STEP);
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

  /**
   * Mount chips as the last child of the prompt component itself.
   * That keeps them under the textarea and does not touch styles_row layout.
   */
  function ensureHost(prefix) {
    var id = "nebula-lora-chips-" + prefix;
    var existing = $("#" + id);
    var root = promptRoot(prefix);
    var ta = promptTextarea(prefix);

    // Prefer the Gradio block that owns the textarea
    var mount = root;
    if (!mount && ta) {
      // climb to a block/form sized container under the tab
      var el = ta.parentElement;
      for (var i = 0; i < 6 && el; i++) {
        if (el.classList && (el.classList.contains("block") || el.classList.contains("form") || el.id)) {
          mount = el;
          break;
        }
        el = el.parentElement;
      }
      if (!mount) mount = ta.parentElement;
    }
    if (!mount) return existing || null;

    if (existing) {
      if (existing.parentElement !== mount) {
        mount.appendChild(existing);
      }
      return existing;
    }

    var host = document.createElement("div");
    host.id = id;
    host.className = "nebula-lora-chips nebula-lora-empty";
    host.setAttribute("data-prefix", prefix);
    mount.appendChild(host);
    return host;
  }

  function refreshFromPrompt(prefix) {
    if (SYNCING[prefix]) return;
    var ta = promptTextarea(prefix);
    if (!ta) return;
    var loras = parseLoras(ta.value || "");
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

  function boot() {
    ["txt2img", "img2img"].forEach(function (prefix) {
      ensureHost(prefix);
      bindPrompt(prefix);
      refreshFromPrompt(prefix);
    });
  }

  setInterval(function () {
    ["txt2img", "img2img"].forEach(function (prefix) {
      ensureHost(prefix);
      refreshFromPrompt(prefix);
    });
  }, 800);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  try {
    onUiLoaded(boot);
  } catch (e) {}
  try {
    onUiUpdate(function () {
      ["txt2img", "img2img"].forEach(function (prefix) {
        bindPrompt(prefix);
        ensureHost(prefix);
      });
    });
  } catch (e2) {}
})();
