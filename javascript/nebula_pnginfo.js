/**
 * Nebula — PNG Info card stack + ComfyUI → Forge metadata conversion (display/use)
 */
(function () {
  "use strict";

  var ROOT_ID = "nebula-pnginfo-cards";
  var applying = false;
  var lastFingerprint = "";
  var nebulaSendGeneration = 0;
  function simpleHash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }
  var debounceT = null;

  function featureEnabled() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_pnginfo_cards !== undefined) {
        var v = opts.nebula_pnginfo_cards;
        return !(v === false || v === "false" || v === 0 || v === "0");
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_pnginfo_cards !== undefined) {
        var v2 = window.opts.nebula_pnginfo_cards;
        return !(v2 === false || v2 === "false" || v2 === 0 || v2 === "0");
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_pnginfo_cards");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return true;
  }

  function comfyEnabled() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_pnginfo_comfy !== undefined) {
        var v = opts.nebula_pnginfo_comfy;
        return !(v === false || v === "false" || v === 0 || v === "0");
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_pnginfo_comfy !== undefined) {
        var v2 = window.opts.nebula_pnginfo_comfy;
        return !(v2 === false || v2 === "false" || v2 === 0 || v2 === "0");
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_pnginfo_comfy");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return true;
  }

  function readColorOpt(key, fallback) {
    try {
      if (typeof opts !== "undefined" && opts && opts[key]) return String(opts[key]);
    } catch (e) {}
    try {
      if (window.opts && window.opts[key]) return String(window.opts[key]);
    } catch (e2) {}
    return fallback;
  }

  function accentColor() {
    return readColorOpt("nebula_pnginfo_accent", "#22d3ee");
  }

  function titleColor() {
    return readColorOpt("nebula_pnginfo_title_color", "#22d3ee");
  }

  function accentBarEnabled() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_pnginfo_accent_bar !== undefined) {
        var v = opts.nebula_pnginfo_accent_bar;
        return !(v === false || v === "false" || v === 0 || v === "0");
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_pnginfo_accent_bar !== undefined) {
        var v2 = window.opts.nebula_pnginfo_accent_bar;
        return !(v2 === false || v2 === "false" || v2 === 0 || v2 === "0");
      }
    } catch (e2) {}
    return false;
  }

  function applyAccentVars() {
    var bar = accentColor() || "#22d3ee";
    var title = titleColor() || "#22d3ee";
    document.documentElement.style.setProperty("--nebula-pnginfo-accent", bar);
    document.documentElement.style.setProperty("--nebula-pnginfo-title", title);
    document.documentElement.classList.toggle("nebula-pnginfo-no-accent-bar", !accentBarEnabled());
  }

  /* —— ComfyUI → Forge —— */

  var COMFY_SAMPLER_MAP = {
    euler: "Euler",
    euler_ancestral: "Euler a",
    heun: "Heun",
    heunpp2: "Heun",
    dpm_2: "DPM2",
    dpm_2_ancestral: "DPM2 a",
    lms: "LMS",
    dpm_fast: "DPM fast",
    dpm_adaptive: "DPM adaptive",
    dpmpp_2s_ancestral: "DPM++ 2S a",
    dpmpp_sde: "DPM++ SDE",
    dpmpp_sde_gpu: "DPM++ SDE",
    dpmpp_2m: "DPM++ 2M",
    dpmpp_2m_sde: "DPM++ 2M SDE",
    dpmpp_2m_sde_gpu: "DPM++ 2M SDE",
    dpmpp_3m_sde: "DPM++ 3M SDE",
    dpmpp_3m_sde_gpu: "DPM++ 3M SDE",
    ddpm: "DDPM",
    ddim: "DDIM",
    uni_pc: "UniPC",
    uni_pc_bh2: "UniPC",
    lcm: "LCM",
    deis: "DEIS",
  };

  var COMFY_SCHEDULER_MAP = {
    normal: "Normal",
    karras: "Karras",
    exponential: "Exponential",
    sgm_uniform: "SGM Uniform",
    simple: "Simple",
    ddim_uniform: "DDIM",
    beta: "Beta",
    linear_quadratic: "Linear Quadratic",
    kl_optimal: "KL Optimal",
  };

  // Forge-facing names we will emit — if mapping fails, omit sampler/scheduler entirely
  var FORGE_SAMPLER_NAMES = {
    "Euler": 1,
    "Euler a": 1,
    "Heun": 1,
    "DPM2": 1,
    "DPM2 a": 1,
    "LMS": 1,
    "DPM fast": 1,
    "DPM adaptive": 1,
    "DPM++ 2S a": 1,
    "DPM++ SDE": 1,
    "DPM++ 2M": 1,
    "DPM++ 2M SDE": 1,
    "DPM++ 2M SDE Heun": 1,
    "DPM++ 3M SDE": 1,
    "DDPM": 1,
    "DDIM": 1,
    "UniPC": 1,
    "LCM": 1,
    "DEIS": 1,
    "Restart": 1,
    "PLMS": 1,
  };

  var FORGE_SCHEDULER_NAMES = {
    "Automatic": 1,
    "Uniform": 1,
    "Karras": 1,
    "Exponential": 1,
    "Polyexponential": 1,
    "SGM Uniform": 1,
    "Normal": 1,
    "Simple": 1,
    "DDIM": 1,
    "Beta": 1,
    "Linear Quadratic": 1,
    "KL Optimal": 1,
    "Align Your Steps": 1,
  };

  function tryParseJSON(str) {
    if (!str || typeof str !== "string") return null;
    var s = str.trim();
    if (s.charAt(0) !== "{" && s.charAt(0) !== "[") return null;
    try {
      return JSON.parse(s);
    } catch (e) {
      return null;
    }
  }

  function extractJSONObjects(text) {
    var found = [];
    if (!text) return found;
    // Whole text
    var whole = tryParseJSON(text);
    if (whole) found.push(whole);
    // Embedded JSON blobs
    var re = /\{[\s\S]*\}/g;
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m[0].length < 20) continue;
      var j = tryParseJSON(m[0]);
      if (j) found.push(j);
    }
    return found;
  }

  function isComfyWorkflow(obj) {
    if (!obj || typeof obj !== "object") return false;
    // prompt format: { "3": { class_type, inputs }, ... }
    var keys = Object.keys(obj);
    if (!keys.length) return false;
    var hit = 0;
    for (var i = 0; i < Math.min(keys.length, 30); i++) {
      var n = obj[keys[i]];
      if (n && typeof n === "object" && (n.class_type || n.classType)) hit++;
    }
    if (hit >= 1) return true;
    // wrapper { prompt: {...}, workflow: {...} }
    if (obj.prompt && isComfyWorkflow(obj.prompt)) return true;
    if (obj.workflow && (obj.workflow.nodes || isComfyWorkflow(obj.workflow))) return true;
    return false;
  }

  function getPromptGraph(obj) {
    if (!obj) return null;
    if (obj.prompt && typeof obj.prompt === "object" && isComfyWorkflow(obj.prompt)) return obj.prompt;
    if (isComfyWorkflow(obj) && !obj.nodes) return obj;
    return null;
  }

  function nodesList(graph) {
    var list = [];
    if (!graph) return list;
    if (Array.isArray(graph.nodes)) {
      graph.nodes.forEach(function (n) {
        list.push({
          id: String(n.id),
          class_type: n.type || n.class_type,
          inputs: n.inputs || {},
          widgets: n.widgets_values,
        });
      });
      return list;
    }
    Object.keys(graph).forEach(function (id) {
      var n = graph[id];
      if (!n || typeof n !== "object") return;
      list.push({
        id: String(id),
        class_type: n.class_type || n.classType || "",
        inputs: n.inputs || {},
        widgets: n.widgets_values,
      });
    });
    return list;
  }

  function inputVal(inputs, key) {
    if (!inputs || inputs[key] === undefined) return undefined;
    var v = inputs[key];
    // Comfy refs look like [nodeId, slot]
    if (Array.isArray(v) && v.length >= 1 && (typeof v[0] === "string" || typeof v[0] === "number")) {
      return null; // link, not literal
    }
    return v;
  }

  function findNodes(list, typePred) {
    return list.filter(function (n) {
      return typePred(String(n.class_type || ""));
    });
  }

  function mapSampler(name) {
    if (!name) return "";
    var k = String(name).toLowerCase().replace(/\s+/g, "_");
    var mapped = COMFY_SAMPLER_MAP[k];
    if (!mapped) {
      // Already a Forge-style label?
      if (FORGE_SAMPLER_NAMES[name]) return name;
      return ""; // unknown to Forge — omit
    }
    return FORGE_SAMPLER_NAMES[mapped] ? mapped : "";
  }

  function mapScheduler(name) {
    if (!name) return "";
    var k = String(name).toLowerCase().replace(/\s+/g, "_");
    var mapped = COMFY_SCHEDULER_MAP[k];
    if (!mapped) {
      if (FORGE_SCHEDULER_NAMES[name]) return name;
      return ""; // unknown to Forge — omit
    }
    return FORGE_SCHEDULER_NAMES[mapped] ? mapped : "";
  }

  function comfyToForge(graph) {
    var list = nodesList(graph);
    if (!list.length) return null;

    var pos = "";
    var neg = "";
    var steps = "";
    var cfg = "";
    var seed = "";
    var sampler = "";
    var scheduler = "";
    var width = "";
    var height = "";
    var model = "";
    var loras = [];

    // CLIP text encodes
    findNodes(list, function (t) {
      return /CLIPTextEncode/i.test(t);
    }).forEach(function (n) {
      var text = inputVal(n.inputs, "text");
      if (text == null && n.widgets && n.widgets.length) text = n.widgets[0];
      if (text == null) return;
      text = String(text);
      // Heuristic: first encode = positive if empty, or title hints
      var title = (n.inputs && n.inputs.title) || "";
      if (/neg/i.test(String(n.class_type + title)) || /negative/i.test(text.slice(0, 20))) {
        if (!neg) neg = text;
      } else if (!pos) pos = text;
      else if (!neg) neg = text;
    });

    // Sometimes two encodes: longer first is not reliable — prefer nodes named positive
    // Refine: if we assigned both from order, keep

    // KSampler family
    findNodes(list, function (t) {
      return /KSampler/i.test(t) || /SamplerCustom/i.test(t);
    }).forEach(function (n, idx) {
      if (idx > 0 && steps) return; // first sampler wins
      var inp = n.inputs || {};
      var s = inputVal(inp, "steps");
      var c = inputVal(inp, "cfg");
      var sd = inputVal(inp, "seed");
      if (sd == null) sd = inputVal(inp, "noise_seed");
      var sp = inputVal(inp, "sampler_name");
      var sch = inputVal(inp, "scheduler");
      if (s != null) steps = String(s);
      if (c != null) cfg = String(c);
      if (sd != null) seed = String(sd);
      if (sp != null) sampler = mapSampler(sp);
      if (sch != null) scheduler = mapScheduler(sch);
      // widgets_values order for KSampler: seed, steps, cfg, sampler_name, scheduler, denoise
      if (n.widgets && n.widgets.length >= 5) {
        if (seed === "" && n.widgets[0] != null) seed = String(n.widgets[0]);
        if (steps === "" && n.widgets[1] != null) steps = String(n.widgets[1]);
        if (cfg === "" && n.widgets[2] != null) cfg = String(n.widgets[2]);
        if (sampler === "" && n.widgets[3] != null) sampler = mapSampler(n.widgets[3]);
        if (scheduler === "" && n.widgets[4] != null) scheduler = mapScheduler(n.widgets[4]);
      }
    });

    // EmptyLatentImage / size — ignore hires/upscale nodes (not Forge-translated)
    findNodes(list, function (t) {
      if (/Upscale|Hires|UltimateSD|ImageScale|LatentUpscale/i.test(t)) return false;
      return /EmptyLatentImage/i.test(t) || /EmptySD3LatentImage/i.test(t);
    }).forEach(function (n, idx) {
      if (idx > 0 && width) return;
      var w = inputVal(n.inputs, "width");
      var h = inputVal(n.inputs, "height");
      if (w == null && n.widgets) w = n.widgets[0];
      if (h == null && n.widgets) h = n.widgets[1];
      if (w != null) width = String(w);
      if (h != null) height = String(h);
    });

    // Checkpoint
    findNodes(list, function (t) {
      return /CheckpointLoader/i.test(t);
    }).forEach(function (n, idx) {
      if (idx > 0 && model) return;
      var name = inputVal(n.inputs, "ckpt_name");
      if (name == null && n.widgets) name = n.widgets[0];
      if (name != null) model = String(name).replace(/\.safetensors$/i, "").replace(/\.ckpt$/i, "");
    });

    // LoRA
    findNodes(list, function (t) {
      return /LoraLoader/i.test(t);
    }).forEach(function (n) {
      var name = inputVal(n.inputs, "lora_name");
      var str = inputVal(n.inputs, "strength_model");
      if (name == null && n.widgets) name = n.widgets[0];
      if (str == null && n.widgets && n.widgets[1] != null) str = n.widgets[1];
      if (name == null) return;
      name = String(name).replace(/\.safetensors$/i, "");
      var w = str != null && isFinite(parseFloat(str)) ? parseFloat(str) : 1;
      loras.push({ name: name, weight: w });
      // inject into prompt as forge tags
      pos = (pos ? pos + " " : "") + "<lora:" + name + ":" + w + ">";
    });

    // Need at least something useful
    if (!pos && !neg && !steps && !model) return null;

    var size = width && height ? width + "x" + height : "";
    var parts = [];
    // Only emit sampler/scheduler when mapped to a known Forge value
    if (steps !== "") parts.push("Steps: " + steps);
    if (sampler) parts.push("Sampler: " + sampler);
    if (scheduler) parts.push("Schedule type: " + scheduler);
    if (cfg !== "") parts.push("CFG scale: " + cfg);
    if (seed !== "") parts.push("Seed: " + seed);
    if (size) parts.push("Size: " + size);
    if (model) parts.push("Model: " + model);
    // Intentionally omit Hires upscaler / hires steps / denoising from Comfy — not translated

    var out = pos || "";
    if (neg) out += "\nNegative prompt: " + neg;
    if (parts.length) out += "\n" + parts.join(", ");
    return out;
  }

  var LAST_COMFY_CONVERTED = false;

  function convertComfyIfNeeded(text) {
    LAST_COMFY_CONVERTED = false;
    if (!text) return text;
    if (!comfyEnabled()) return text;
    // Already Forge-style
    if (/Steps:\s*\d+/i.test(text) && /Negative prompt:/i.test(text)) return text;
    if (/Steps:\s*\d+/i.test(text) && !/class_type/i.test(text)) return text;

    var objs = extractJSONObjects(text);
    for (var i = 0; i < objs.length; i++) {
      var obj = objs[i];
      if (!isComfyWorkflow(obj)) continue;
      var graph = getPromptGraph(obj);
      if (!graph && obj.workflow) {
        // API format sometimes only workflow with nodes array — limited
        graph = obj.prompt || null;
      }
      if (!graph) continue;
      var forge = comfyToForge(graph);
      if (forge) {
        LAST_COMFY_CONVERTED = true;
        return forge;
      }
    }

    // Text mentions ComfyUI but JSON failed
    return text;
  }

  /* —— text sources —— */

  function getGenerationText() {
    var tab = document.getElementById("tab_pnginfo");
    if (!tab) return "";
    var candidates = [];

    ["pnginfo_html", "pnginfo_generation_info", "generation_info_pnginfo"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || (el.closest && el.closest("#" + ROOT_ID))) return;
      var t = el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el.value : el.innerText || el.textContent;
      if (t && t.trim()) candidates.push(t.trim());
    });

    tab.querySelectorAll("textarea").forEach(function (ta) {
      if (ta.closest("#" + ROOT_ID)) return;
      var v = (ta.value || "").trim();
      if (v && (/Steps:\s*/i.test(v) || /class_type/i.test(v) || /\{/.test(v))) candidates.push(v);
    });

    tab.querySelectorAll(".html-container, .prose, .gradio-html").forEach(function (el) {
      if (el.id === ROOT_ID || el.closest("#" + ROOT_ID)) return;
      if (el.querySelector && el.querySelector("#" + ROOT_ID)) return;
      var v = (el.innerText || "").trim();
      if (!v || /nebula-png-card/i.test(v)) return;
      if (/Steps:\s*/i.test(v) || /Negative prompt:/i.test(v) || /class_type/i.test(v) || /CheckpointLoader/i.test(v))
        candidates.push(v);
    });

    if (!candidates.length) return "";
    candidates.sort(function (a, b) {
      return b.length - a.length;
    });
    return convertComfyIfNeeded(candidates[0]);
  }

  function cleanLoraName(name) {
    return String(name || "")
      .trim()
      .replace(/^["']+|["']+$/g, "")
      .replace(/^["']+/, "")
      .trim();
  }


  var STYLE_CACHE = null;
  var STYLE_CACHE_TS = 0;

  function normalizeStyleText(s) {
    return String(s || "")
      .replace(/\/\*[\s\S]*?\*\//g, "") // crude comment strip
      .replace(/[ \t]+/g, " ")
      .trim();
  }

  /**
   * Mirror Forge modules/styles.py extract_style_text_from_prompt
   */
  function extractStyleTextFromPrompt(styleText, prompt) {
    var strippedPrompt = normalizeStyleText(prompt);
    var strippedStyle = normalizeStyleText(styleText);
    if (!strippedStyle) {
      // Empty style text always "matches" and leaves prompt unchanged (Forge behavior)
      return { ok: true, prompt: strippedPrompt };
    }
    if (strippedStyle.indexOf("{prompt}") >= 0) {
      var parts = strippedStyle.split("{prompt}");
      var left = parts[0] || "";
      var right = parts.slice(1).join("{prompt}") || "";
      if (strippedPrompt.indexOf(left) === 0 && strippedPrompt.slice(-right.length) === right) {
        var mid = strippedPrompt.slice(left.length, strippedPrompt.length - right.length);
        return { ok: true, prompt: mid };
      }
      return { ok: false, prompt: strippedPrompt };
    }
    if (strippedPrompt.length >= strippedStyle.length && strippedPrompt.slice(-strippedStyle.length) === strippedStyle) {
      var out = strippedPrompt.slice(0, strippedPrompt.length - strippedStyle.length);
      if (out.slice(-2) === ", ") out = out.slice(0, -2);
      else if (out.slice(-1) === ",") out = out.slice(0, -1);
      return { ok: true, prompt: out.trim() };
    }
    return { ok: false, prompt: strippedPrompt };
  }

  function extractOriginalPrompts(style, prompt, negative) {
    var sp = style.prompt != null ? style.prompt : style.text || "";
    var sn = style.negative_prompt != null ? style.negative_prompt : style.negative || "";
    if (!normalizeStyleText(sp) && !normalizeStyleText(sn)) {
      return { ok: false, prompt: prompt, negative: negative };
    }
    var pos = extractStyleTextFromPrompt(sp, prompt);
    if (!pos.ok) return { ok: false, prompt: prompt, negative: negative };
    var neg = extractStyleTextFromPrompt(sn, negative);
    if (!neg.ok) return { ok: false, prompt: prompt, negative: negative };
    return { ok: true, prompt: pos.prompt, negative: neg.prompt };
  }

  /**
   * Mirror StyleDatabase.extract_styles_from_prompt — repeatedly peel matching styles
   * from the ends of positive/negative prompts.
   */
  function extractStylesFromPrompt(styleList, prompt, negative) {
    var extracted = [];
    var applicable = (styleList || []).filter(function (st) {
      if (!st || !st.name) return false;
      var n = String(st.name);
      // Skip divider rows like "----- STYLES -----"
      if (/^-{3,}/.test(n) || n.indexOf("----") >= 0) return false;
      if (/^none$/i.test(n)) return false;
      return true;
    });
    var positive = normalizeStyleText(prompt);
    var neg = normalizeStyleText(negative);
    while (true) {
      var found = null;
      var foundIdx = -1;
      for (var i = 0; i < applicable.length; i++) {
        var r = extractOriginalPrompts(applicable[i], positive, neg);
        if (r.ok) {
          found = applicable[i];
          foundIdx = i;
          positive = r.prompt;
          neg = r.negative;
          break;
        }
      }
      if (!found) break;
      extracted.push(found.name);
      applicable.splice(foundIdx, 1);
    }
    return { styles: extracted.reverse(), prompt: positive, negative: neg };
  }

  function stylesFromUiDropdown() {
    var out = [];
    var seen = {};
    function add(name, prompt, neg) {
      name = String(name || "").trim();
      if (!name || seen[name.toLowerCase()]) return;
      seen[name.toLowerCase()] = true;
      out.push({ name: name, prompt: prompt || "", negative_prompt: neg || "" });
    }
    // Gradio dropdown option labels (names only — prompts unknown from DOM)
    document.querySelectorAll("#txt2img_styles ul.options li, #txt2img_styles .options .item, #txt2img_styles [role='option']").forEach(function (li) {
      add((li.textContent || "").trim(), "", "");
    });
    // Some builds expose styles on window
    try {
      if (window.opts && window.opts.prompt_styles) {
        // not standard
      }
    } catch (e) {}
    return out;
  }

  function fetchPromptStyles(cb) {
    var now = Date.now();
    if (STYLE_CACHE && now - STYLE_CACHE_TS < 15000) {
      cb(STYLE_CACHE);
      return;
    }
    var merged = [];
    var seen = {};
    function absorb(list) {
      (list || []).forEach(function (st) {
        if (!st || !st.name) return;
        var k = String(st.name).toLowerCase();
        if (seen[k]) return;
        seen[k] = true;
        merged.push({
          name: st.name,
          prompt: st.prompt != null ? st.prompt : st.text || "",
          negative_prompt: st.negative_prompt != null ? st.negative_prompt : st.negative || "",
        });
      });
    }
    function finish() {
      absorb(stylesFromUiDropdown());
      STYLE_CACHE = merged;
      STYLE_CACHE_TS = Date.now();
      cb(STYLE_CACHE);
    }
    // Prefer Nebula bridge (uses Forge shared.prompt_styles — has full prompt bodies)
    fetch("/nebula/prompt-styles")
      .then(function (r) {
        if (!r.ok) throw new Error("nebula styles");
        return r.json();
      })
      .then(function (data) {
        if (Array.isArray(data)) absorb(data);
        finish();
      })
      .catch(function () {
        // Fallback to stock API
        fetch("/sdapi/v1/prompt-styles")
          .then(function (r) {
            if (!r.ok) throw new Error("api");
            return r.json();
          })
          .then(function (data) {
            if (Array.isArray(data)) absorb(data);
            finish();
          })
          .catch(function () {
            finish();
          });
      });
  }

  /** Server-side extract using the exact Forge StyleDatabase logic */
  function extractStylesServer(prompt, negative, cb) {
    fetch("/nebula/extract-styles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: prompt || "", negative: negative || "" }),
    })
      .then(function (r) {
        if (!r.ok) throw new Error("extract");
        return r.json();
      })
      .then(function (data) {
        cb(data || { styles: [], prompt: prompt, negative: negative });
      })
      .catch(function () {
        // Client-side fallback with whatever style list we have
        fetchPromptStyles(function (list) {
          var r = extractStylesFromPrompt(list, prompt, negative);
          cb({ styles: r.styles, prompt: r.prompt, negative: r.negative });
        });
      });
  }

  function parseStylesParam(val) {
    if (!val) return [];
    var s = String(val).trim();
    if (s.length >= 2 && s.charAt(0) === '"' && s.charAt(s.length - 1) === '"') s = s.slice(1, -1);
    var out = [];
    var buf = "";
    var q = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '"') q = !q;
      else if (ch === "," && !q) {
        var bit = buf.trim().replace(/^["']|["']$/g, "");
        if (bit) out.push(bit);
        buf = "";
      } else buf += ch;
    }
    var last = buf.trim().replace(/^["']|["']$/g, "");
    if (last) out.push(last);
    return out;
  }

  function applyStyleDetection(data, styleList) {
    // Display-only detection using the same rules as Forge extract_styles_from_prompt.
    // Does not mutate geninfo used by Send.
    if (!data) return data;
    var named = parseStylesParam(
      data.params.Styles || data.params.Style || data.params.styles || data.params["Styles array"] || ""
    );
    var fromPrompt = extractStylesFromPrompt(styleList || [], data.prompt || "", data.negative || "");
    var found = [];
    var seen = {};
    function add(n) {
      n = String(n || "").trim();
      if (!n) return;
      var k = n.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      found.push(n);
    }
    named.forEach(add);
    (fromPrompt.styles || []).forEach(add);
    data.styles = found;
    // Optional display-only stripped prompts (cards only)
    if (fromPrompt.styles && fromPrompt.styles.length) {
      data.displayPrompt = fromPrompt.prompt;
      data.displayNegative = fromPrompt.negative;
    }
    return data;
  }

  function parseInfo(raw) {
    if (!raw || raw.length < 3) return null;
    if (/nebula-png-card/i.test(raw)) return null;

    var text = convertComfyIfNeeded(raw.replace(/\r\n/g, "\n").trim());
    text = text.replace(/^parameters\s*/i, "").trim();
    if (/^Prompt\s*$/im.test(text) && text.length < 40) return null;

    var negIdx = text.search(/\nNegative prompt:\s*/i);
    var paramsIdx = text.search(/\nSteps:\s*/i);

    var prompt = "";
    var negative = "";
    var paramsLine = "";

    if (paramsIdx >= 0) {
      paramsLine = text.slice(paramsIdx + 1).trim();
      var head = text.slice(0, paramsIdx);
      if (negIdx >= 0 && negIdx < paramsIdx) {
        prompt = head.slice(0, negIdx).trim();
        negative = head.slice(negIdx).replace(/^Negative prompt:\s*/i, "").trim();
      } else {
        prompt = head.trim();
      }
    } else if (negIdx >= 0) {
      prompt = text.slice(0, negIdx).trim();
      negative = text.slice(negIdx).replace(/^Negative prompt:\s*/i, "").trim();
    } else if (/^Steps:\s*/i.test(text)) {
      paramsLine = text;
    } else {
      prompt = text;
    }

    var params = {};
    if (paramsLine) {
      var pl = paramsLine;
      var parts = [];
      var buf = "";
      var depth = 0;
      var inQuotes = false;
      for (var i = 0; i < pl.length; i++) {
        var ch = pl[i];
        if (ch === '"' && (i === 0 || pl[i - 1] !== "\\")) inQuotes = !inQuotes;
        if (!inQuotes) {
          if (ch === "(" || ch === "[" || ch === "{") depth++;
          if (ch === ")" || ch === "]" || ch === "}") depth = Math.max(0, depth - 1);
        }
        // Do not split on commas inside quotes (Styles: "A, B") or parens
        if (ch === "," && depth === 0 && !inQuotes) {
          parts.push(buf.trim());
          buf = "";
        } else buf += ch;
      }
      if (buf.trim()) parts.push(buf.trim());
      parts.forEach(function (part) {
        var m = part.match(/^([^:]+):\s*(.*)$/);
        if (!m) return;
        var key = m[1].trim();
        if (/^Hires/i.test(key) || /upscaler/i.test(key)) return;
        var val = m[2].trim();
        // Unwrap surrounding quotes used by some exporters
        if (val.length >= 2 && val.charAt(0) === '"' && val.charAt(val.length - 1) === '"') {
          val = val.slice(1, -1);
        }
        params[key] = val;
      });
    }

    var loraRe = /<lora:([^:>]+)(?::(-?[0-9]*\.?[0-9]+))?>/gi;
    var loras = [];
    var seen = {};
    function addLora(name, w, fromTag) {
      name = cleanLoraName(name);
      if (!name) return;
      var k = name.toLowerCase();
      if (seen[k]) {
        if (fromTag) {
          for (var i = 0; i < loras.length; i++) {
            if (loras[i].name.toLowerCase() === k) {
              loras[i].weight = w;
              break;
            }
          }
        }
        return;
      }
      seen[k] = true;
      loras.push({ name: name, weight: w });
    }

    var blob = prompt + "\n" + negative;
    var lm;
    loraRe.lastIndex = 0;
    while ((lm = loraRe.exec(blob)) !== null) {
      var ww = lm[2] !== undefined && lm[2] !== "" ? parseFloat(lm[2]) : 1;
      if (!isFinite(ww)) ww = 1;
      addLora(lm[1], ww, true);
    }
    Object.keys(params).forEach(function (k) {
      if (!/lora/i.test(k) || !params[k]) return;
      String(params[k])
        .split(",")
        .forEach(function (bit) {
          var name = cleanLoraName(bit.split(":")[0]);
          if (name) addLora(name, 1, false);
        });
    });

    var stripLora = function (s) {
      return (s || "").replace(/<lora:[^>]+>/gi, "").replace(/[ \t]{2,}/g, " ").trim();
    };
    function stripParamsLabel(s) {
      return (s || "")
        .replace(/^parameters\s*/i, "")
        .replace(/^\s*parameters\s*$/im, "")
        .replace(/\nparameters\n/gi, "\n")
        .trim();
    }

    var negClean = stripParamsLabel(stripLora(negative));
    if (/^unknown$/i.test(negClean) || /^n\/?a$/i.test(negClean) || /^none$/i.test(negClean)) negClean = "";

    var dataOut = {
      prompt: stripParamsLabel(stripLora(prompt)),
      negative: negClean,
      loras: loras,
      params: params,
      styles: parseStylesParam(params.Styles || params.Style || params.styles || ""),
      forgeText: text,
      comfyConverted: !!LAST_COMFY_CONVERTED,
    };
    return dataOut;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null && text !== "") n.textContent = text;
    return n;
  }

  function card(title, bodyNode) {
    var c = el("div", "nebula-png-card");
    c.appendChild(el("div", "nebula-png-card-title", title));
    var body = el("div", "nebula-png-card-body");
    if (typeof bodyNode === "string") body.textContent = bodyNode;
    else if (bodyNode) body.appendChild(bodyNode);
    c.appendChild(body);
    return c;
  }

  function kvGrid(entries) {
    var grid = el("div", "nebula-png-kv");
    entries.forEach(function (pair) {
      if (pair[1] == null || pair[1] === "") return;
      var row = el("div", "nebula-png-kv-row");
      row.appendChild(el("div", "nebula-png-k", pair[0]));
      row.appendChild(el("div", "nebula-png-v", String(pair[1])));
      grid.appendChild(row);
    });
    return grid;
  }

  function loraChips(loras) {
    var wrap = el("div", "nebula-png-loras");
    if (!loras.length) {
      wrap.appendChild(el("span", "nebula-png-empty", "None detected"));
      return wrap;
    }
    loras.forEach(function (L) {
      var chip = el("span", "nebula-png-lora-chip");
      chip.appendChild(el("span", "nebula-png-lora-name", L.name));
      chip.appendChild(el("span", "nebula-png-lora-w", String(L.weight)));
      wrap.appendChild(chip);
    });
    return wrap;
  }

  function styleChips(styles) {
    var wrap = el("div", "nebula-png-styles");
    (styles || []).forEach(function (name) {
      var chip = el("span", "nebula-png-style-chip");
      chip.textContent = name;
      chip.title = name;
      wrap.appendChild(chip);
    });
    return wrap;
  }

  function pick(params, names) {
    for (var i = 0; i < names.length; i++) {
      if (params[names[i]] != null && params[names[i]] !== "") return params[names[i]];
    }
    return "";
  }

  function buildCards(data) {
    var root = el("div", "nebula-pnginfo-cards");
    root.id = ROOT_ID;
    root.setAttribute("data-nebula-pnginfo", "1");

    function meaningfulNegative(s) {
      if (s == null) return false;
      var t = String(s).replace(/^Negative prompt:\s*/i, "").trim();
      if (!t) return false;
      if (/^unknown$/i.test(t)) return false;
      if (/^n\/?a$/i.test(t)) return false;
      if (/^none$/i.test(t)) return false;
      return true;
    }

    var promptShow = data.displayPrompt != null ? data.displayPrompt : data.prompt;
    if (promptShow) root.appendChild(card("Prompt", promptShow));
    if (data.styles && data.styles.length) {
      root.appendChild(card("Styles", styleChips(data.styles)));
    }
    if (meaningfulNegative(data.negative)) {
      var negSrc = data.displayNegative != null ? data.displayNegative : data.negative;
      var negBody = String(negSrc).replace(/^Negative prompt:\s*/i, "").trim();
      root.appendChild(card("Negative prompt", negBody));
    }
    root.appendChild(card("LoRAs", loraChips(data.loras)));

    var samplerCard = kvGrid([
      ["Steps", pick(data.params, ["Steps"])],
      ["Sampler", pick(data.params, ["Sampler", "Sampler scheduler"])],
      ["Schedule", pick(data.params, ["Schedule type", "Schedule", "Scheduler"])],
      ["CFG scale", pick(data.params, ["CFG scale", "CFG Scale", "Guidance scale"])],
      ["Distilled CFG", pick(data.params, ["Distilled CFG Scale", "Distilled CFG"])],
      ["Shift", pick(data.params, ["Shift"])],
    ]);
    if (samplerCard.childNodes.length) root.appendChild(card("Sampler / Schedule", samplerCard));

    var sizeCard = kvGrid([
      ["Size", pick(data.params, ["Size"])],
      ["Seed", pick(data.params, ["Seed"])],
      ["Denoising", pick(data.params, ["Denoising strength"])],
      ["Clip skip", pick(data.params, ["Clip skip"])],
    ]);
    if (sizeCard.childNodes.length) root.appendChild(card("Size & Seed", sizeCard));

    var modelCard = kvGrid([
      ["Model", pick(data.params, ["Model"])],
      ["Model hash", pick(data.params, ["Model hash"])],
      ["Module 1", pick(data.params, ["Module 1", "Module1"])],
      ["Module 2", pick(data.params, ["Module 2", "Module2"])],
      ["VAE", pick(data.params, ["VAE", "VAE hash"])],
    ]);
    if (modelCard.childNodes.length) root.appendChild(card("Model / VAE", modelCard));

    var used = {
      Steps: 1,
      Sampler: 1,
      "Schedule type": 1,
      Schedule: 1,
      Scheduler: 1,
      "CFG scale": 1,
      "CFG Scale": 1,
      "Guidance scale": 1,
      "Distilled CFG Scale": 1,
      "Distilled CFG": 1,
      Shift: 1,
      Size: 1,
      Seed: 1,
      "Denoising strength": 1,
      "Clip skip": 1,
      Model: 1,
      "Model hash": 1,
      "Module 1": 1,
      Module1: 1,
      "Module 2": 1,
      Module2: 1,
      VAE: 1,
      "VAE hash": 1,
      Version: 1,
      Styles: 1,
      Style: 1,
      styles: 1,
    };
    var other = [];
    Object.keys(data.params).forEach(function (k) {
      if (used[k] || /lora/i.test(k)) return;
      other.push([k, data.params[k]]);
    });
    // Version at end of Other
    var ver = pick(data.params, ["Version"]);
    if (ver) other.push(["Version", ver]);
    if (other.length) root.appendChild(card("Other", kvGrid(other)));

    return root;
  }


  /**
   * Right column of PNG Info: generation info + Send buttons (not the image drop zone).
   */
  function findPngInfoRightColumn() {
    var tab = document.getElementById("tab_pnginfo");
    if (!tab) return null;

    var html =
      document.getElementById("pnginfo_html") ||
      document.getElementById("pnginfo_generation_info") ||
      document.getElementById("generation_info_pnginfo") ||
      tab.querySelector(".html-container, .prose, .gradio-html");

    // Image / upload side — never mount cards under these
    function isImageSide(el) {
      if (!el || !el.closest) return false;
      if (el.closest("#pnginfo_image, #pnginfo_image_container, [id*='pnginfo'][id*='image']")) return true;
      if (el.querySelector && el.querySelector("input[type='file'], .image-container, .upload-container, #pnginfo_image")) {
        // column that hosts the uploader
        if (!html || !el.contains(html)) return true;
      }
      return false;
    }

    // Prefer column that contains generation html
    if (html) {
      var col = html.parentElement;
      // climb a little but stop before tab / full-width row that also holds the image
      for (var i = 0; i < 6 && col && col !== tab; i++) {
        if (isImageSide(col) && html && !col.contains(html)) {
          col = col.parentElement;
          continue;
        }
        // Good if this node contains html and at least one Send button
        var hasSend = false;
        col.querySelectorAll("button").forEach(function (btn) {
          var t = (btn.textContent || "").toLowerCase();
          if (t.indexOf("send to") >= 0) hasSend = true;
        });
        if (col.contains(html) && (hasSend || i >= 2)) return col;
        col = col.parentElement;
      }
      return html.parentElement;
    }

    // Fallback: column of first "Send to" button that is not on the image side
    var sendBtn = null;
    tab.querySelectorAll("button").forEach(function (btn) {
      if (sendBtn) return;
      var t = (btn.textContent || "").toLowerCase();
      if (t.indexOf("send to") >= 0 && !isImageSide(btn)) sendBtn = btn;
    });
    if (sendBtn) return sendBtn.parentElement;
    return null;
  }

  function findPngInfoSendRow(rightCol) {
    var scope = rightCol || document.getElementById("tab_pnginfo");
    if (!scope) return null;
    var sendBtns = [];
    scope.querySelectorAll("button").forEach(function (btn) {
      var t = (btn.textContent || btn.value || btn.getAttribute("aria-label") || "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
      if (t.indexOf("send to") >= 0 || t.indexOf("sendto") >= 0) sendBtns.push(btn);
    });
    if (!sendBtns.length) return null;
    var last = sendBtns[sendBtns.length - 1];
    // Tightest shared parent of the send buttons — do NOT climb to the whole tab/grid
    var row = last.parentElement;
    if (sendBtns.length > 1 && row) {
      var a = sendBtns[0];
      var b = last;
      // LCA of first and last send button, limited depth
      var path = [];
      var el = a;
      for (var i = 0; i < 8 && el && el !== scope; i++) {
        path.push(el);
        el = el.parentElement;
      }
      el = b;
      for (var j = 0; j < 8 && el && el !== scope; j++) {
        if (path.indexOf(el) >= 0) {
          row = el;
          break;
        }
        el = el.parentElement;
      }
    }
    // Don't use a parent that also contains the image uploader
    if (row && row.querySelector && row.querySelector("input[type='file'], #pnginfo_image, .image-container")) {
      row = last.parentElement;
    }
    return row;
  }

  function mountPngInfoCards(cards) {
    if (!cards) return;
    var existing = document.getElementById(ROOT_ID);
    if (existing && existing !== cards) existing.remove();

    var rightCol = findPngInfoRightColumn();
    var sendRow = findPngInfoSendRow(rightCol);

    if (sendRow && sendRow.parentNode) {
      // Directly under the Send button group, still in the right column
      if (sendRow.nextSibling) sendRow.parentNode.insertBefore(cards, sendRow.nextSibling);
      else sendRow.parentNode.appendChild(cards);
      // If parent is still the wrong (image) side, move into rightCol
      if (rightCol && !rightCol.contains(cards)) {
        rightCol.appendChild(cards);
      }
      return;
    }

    if (rightCol) {
      // After any send buttons inside the column, else at top of column
      var html =
        document.getElementById("pnginfo_html") ||
        rightCol.querySelector(".html-container, .prose, .gradio-html");
      if (html && html.parentNode === rightCol) {
        rightCol.insertBefore(cards, html);
      } else if (html && html.parentNode) {
        html.parentNode.insertBefore(cards, html);
      } else {
        rightCol.appendChild(cards);
      }
      return;
    }

    // Last resort
    var anchor =
      document.getElementById("pnginfo_html") ||
      (document.getElementById("tab_pnginfo") &&
        document.getElementById("tab_pnginfo").querySelector(".html-container, .prose, .gradio-html"));
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(cards, anchor);
      return;
    }
    var tab = document.getElementById("tab_pnginfo");
    if (tab) tab.appendChild(cards);
  }

  function hideRawOutputs() {
    var tab = document.getElementById("tab_pnginfo");
    if (!tab) return;
    var html = document.getElementById("pnginfo_html");
    if (html) html.classList.add("nebula-pnginfo-raw-hidden");

    tab.querySelectorAll("textarea").forEach(function (ta) {
      if (ta.closest("#" + ROOT_ID)) return;
      var v = (ta.value || "").trim();
      if (v && (/Steps:\s*/i.test(v) || /class_type/i.test(v)) && v.length > 20) {
        var block = ta.closest(".block, .form, .gradio-textbox, [class*='form']") || ta.parentElement;
        if (block) block.classList.add("nebula-pnginfo-raw-hidden");
        else ta.classList.add("nebula-pnginfo-raw-hidden");
      }
    });

    tab.querySelectorAll(".html-container, .prose, .gradio-html").forEach(function (el) {
      if (el.id === ROOT_ID || el.closest("#" + ROOT_ID)) return;
      var v = (el.innerText || "").trim();
      if (v && (/Steps:\s*/i.test(v) || /Negative prompt:/i.test(v) || /class_type/i.test(v)) && v.length > 20) {
        el.classList.add("nebula-pnginfo-raw-hidden");
      }
    });
  }

  function clearCardsAndUnhide() {
    var existing = document.getElementById(ROOT_ID);
    if (existing) existing.remove();
    document.querySelectorAll(".nebula-pnginfo-raw-hidden").forEach(function (el) {
      el.classList.remove("nebula-pnginfo-raw-hidden");
    });
    lastFingerprint = "";
  }

  /** Push converted Forge text into geninfo textarea so Send to txt2img can use it */
  function syncForgeTextToFields(forgeText) {
    if (!forgeText) return;
    var tab = document.getElementById("tab_pnginfo");
    if (!tab) return;
    tab.querySelectorAll("textarea").forEach(function (ta) {
      if (ta.closest("#" + ROOT_ID)) return;
      var v = (ta.value || "").trim();
      // Replace comfy JSON dump or empty-ish with forge text
      if (!v || /class_type/i.test(v) || /CheckpointLoader/i.test(v) || /\{/.test(v.slice(0, 80))) {
        if (ta.value !== forgeText) {
          ta.value = forgeText;
          try {
            ta.dispatchEvent(new Event("input", { bubbles: true }));
            ta.dispatchEvent(new Event("change", { bubbles: true }));
            if (window.updateInput) window.updateInput(ta);
          } catch (e) {}
        }
      }
    });
  }

  function apply() {
    if (applying) return;
    applyAccentVars();

    if (!featureEnabled()) {
      clearCardsAndUnhide();
      return;
    }

    var text = getGenerationText();
    if (!text || text.length < 3) {
      lastFingerprint = "";
      window.__nebulaLastPngMeta = null;
      var existingEmpty = document.getElementById(ROOT_ID);
      if (existingEmpty) existingEmpty.remove();
      return;
    }
    var fp =
      text.length +
      ":" +
      text.slice(0, 120) +
      ":" +
      text.slice(-120) +
      ":" +
      simpleHash(text) +
      "|" +
      accentColor() +
      "|" +
      titleColor() +
      "|" +
      accentBarEnabled();
    if (fp === lastFingerprint && document.getElementById(ROOT_ID)) return;

    var data = parseInfo(text);
    var existing = document.getElementById(ROOT_ID);

    function finish(data) {
      var hasMeta =
        data &&
        (Object.keys(data.params).length > 0 ||
          (data.prompt && data.prompt.length > 0) ||
          (data.negative && data.negative.length > 0) ||
          (data.loras && data.loras.length > 0) ||
          (data.styles && data.styles.length > 0));
      var looksLikeGeninfo =
        /Steps:\s*\d+/i.test(text) || /Sampler:\s*/i.test(text) || /Seed:\s*/i.test(text);

      if (!data || !hasMeta || (!looksLikeGeninfo && !data.prompt && !(data.loras && data.loras.length) && !(data.styles && data.styles.length))) {
        if (existing) existing.remove();
        document.querySelectorAll(".nebula-pnginfo-raw-hidden").forEach(function (el) {
          el.classList.remove("nebula-pnginfo-raw-hidden");
        });
        lastFingerprint = fp;
        return;
      }
      if (!looksLikeGeninfo && !Object.keys(data.params).length && !(data.styles && data.styles.length)) {
        if (existing) existing.remove();
        lastFingerprint = fp;
        return;
      }

      applying = true;
      try {
        lastFingerprint = fp;
        if (data.comfyConverted && data.forgeText) syncForgeTextToFields(data.forgeText);
        var cards = buildCards(data);
        mountPngInfoCards(cards);
        hideRawOutputs();
        window.__nebulaLastPngMeta = {
          styles: (data.styles || []).slice(),
          prompt: data.displayPrompt != null ? data.displayPrompt : data.prompt || "",
          negative: data.displayNegative != null ? data.displayNegative : data.negative || "",
          fullPrompt: data.prompt || "",
          fullNegative: data.negative || "",
          loras: (data.loras || []).map(function (L) {
            return { name: L.name, weight: L.weight };
          }),
        };
        // Remember styles for Send → styles bar
      } finally {
        setTimeout(function () {
          applying = false;
        }, 100);
      }
    }

    if (!data) {
      if (existing) existing.remove();
      lastFingerprint = fp;
      return;
    }

    // Use Forge's own extract_styles_from_prompt via /nebula/extract-styles
    extractStylesServer(data.prompt || "", data.negative || "", function (ex) {
      try {
        var named = parseStylesParam(
          data.params.Styles || data.params.Style || data.params.styles || data.params["Styles array"] || ""
        );
        var found = [];
        var seen = {};
        function add(n) {
          n = String(n || "").trim();
          if (!n) return;
          var k = n.toLowerCase();
          if (seen[k]) return;
          seen[k] = true;
          found.push(n);
        }
        named.forEach(add);
        (ex.styles || []).forEach(add);
        data.styles = found;
        if (ex.styles && ex.styles.length) {
          data.displayPrompt = ex.prompt;
          data.displayNegative = ex.negative;
        }
      } catch (err) {}
      finish(data);
    });
  }

  function scheduleApply() {
    if (applying) return;
    clearTimeout(debounceT);
    debounceT = setTimeout(apply, 200);
  }



  function buildLoraTagString(loras) {
    if (!loras || !loras.length) return "";
    return loras
      .map(function (L) {
        var w = L.weight != null && isFinite(Number(L.weight)) ? Number(L.weight) : 1;
        return "<lora:" + L.name + ":" + w + ">";
      })
      .join(" ");
  }

  function buildLoraTagString(loras) {
    if (!loras || !loras.length) return "";
    return loras
      .map(function (L) {
        var w = L.weight != null && isFinite(Number(L.weight)) ? Number(L.weight) : 1;
        return "<lora:" + L.name + ":" + w + ">";
      })
      .join(" ");
  }

  function applyLorasToTab(tab, loras) {
    loras = loras || [];
    if (typeof window.nebulaApplyLorasDirect === "function") {
      window.nebulaApplyLorasDirect(tab, loras);
      return;
    }
    if (typeof window.nebulaSetLoraTags === "function") {
      var tagStr = (loras || [])
        .map(function (L) {
          var w = L.weight != null && isFinite(Number(L.weight)) ? Number(L.weight) : 1;
          return "<lora:" + L.name + ":" + w + ">";
        })
        .join(" ");
      window.nebulaSetLoraTags(tab, tagStr);
    }
  }

  function stripLoraTagsFromText(text) {
    return String(text || "")
      .replace(/<lora:[^>]+>/gi, "")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/[ \t]*\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n");
  }

  function parseLorasFromText(text) {
    var found = [];
    var seen = {};
    var re = /<lora:([^:>]+)(?::(-?[0-9]*\.?[0-9]+))?>/gi;
    var m;
    while ((m = re.exec(text || "")) !== null) {
      var nm = m[1].trim();
      var w = m[2] !== undefined && m[2] !== "" ? parseFloat(m[2]) : 1;
      if (!isFinite(w)) w = 1;
      var k = nm.toLowerCase();
      if (seen[k]) continue;
      seen[k] = true;
      found.push({ name: nm, weight: w });
    }
    return found;
  }

  /** All geninfo sources Gradio/Forge may submit on Send */
  function forEachGeninfoField(fn) {
    var tab = document.getElementById("tab_pnginfo");
    if (!tab) return;
    ["pnginfo_html", "pnginfo_generation_info", "generation_info_pnginfo"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      try {
        fn(el);
      } catch (e) {}
    });
    tab.querySelectorAll("textarea, input").forEach(function (el) {
      if (el.closest("#" + ROOT_ID)) return;
      var v = el.value || "";
      if (!v) return;
      if (!(/Steps:\s*/i.test(v) || /<lora:/i.test(v) || /Negative prompt:/i.test(v))) return;
      try {
        fn(el);
      } catch (e2) {}
    });
  }

  /**
   * BEFORE Gradio handles Send: pull LoRAs into hidden store/chips and strip
   * <lora:…> from geninfo so Forge pastes a prompt that never contained tags.
   */
  function prepareSendWithoutLoraFlash(target) {
    var meta = window.__nebulaLastPngMeta;
    var loras = (meta && meta.loras) || [];

    // Collect from geninfo if meta empty
    if (!loras.length) {
      forEachGeninfoField(function (el) {
        var t = el.value != null ? el.value : el.innerText || el.textContent || "";
        parseLorasFromText(t).forEach(function (L) {
          var k = L.name.toLowerCase();
          if (!loras.some(function (x) { return x.name.toLowerCase() === k; })) loras.push(L);
        });
      });
    }

    // Chips + hidden store first (authoritative for this image)
    applyLorasToTab(target, loras);

    // Strip tags from every geninfo field Forge might read — no tags in paste payload
    forEachGeninfoField(function (el) {
      if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
        var v = el.value || "";
        if (!/<lora:/i.test(v)) return;
        var cleaned = stripLoraTagsFromText(v);
        if (cleaned === v) return;
        el.value = cleaned;
        try {
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
          if (window.updateInput) window.updateInput(el);
        } catch (e) {}
      } else if (el.innerText != null) {
        var t = el.innerText || "";
        if (!/<lora:/i.test(t)) return;
        // Avoid destroying card UI — only touch known geninfo containers
        if (el.id === "pnginfo_html" || /generation/i.test(el.id || "")) {
          el.innerText = stripLoraTagsFromText(t);
        }
      }
    });

    // If prompt already has tags (previous gen), strip without waiting
    var ta =
      document.querySelector("#" + target + "_prompt textarea") ||
      document.querySelector("#" + target + "_prompt");
    if (ta && /<lora:/i.test(ta.value || "")) {
      applyLorasToTab(target, loras);
    }
  }

  function armLoraOnSend() {
    if (document.documentElement.dataset.nebulaLoraSend) return;
    document.documentElement.dataset.nebulaLoraSend = "1";
    document.addEventListener(
      "click",
      function (e) {
        var btn = e.target && e.target.closest && e.target.closest("button, a, .lg");
        if (!btn) return;
        var tabPng = document.getElementById("tab_pnginfo");
        if (!tabPng || !tabPng.contains(btn)) return;
        var label = (btn.textContent || btn.value || btn.getAttribute("aria-label") || "")
          .replace(/\s+/g, " ")
          .trim()
          .toLowerCase();
        var target = null;
        if (label.indexOf("txt2img") >= 0 || label.indexOf("text2img") >= 0 || label.indexOf("text to") >= 0)
          target = "txt2img";
        else if (label.indexOf("img2img") >= 0 || label.indexOf("image to") >= 0) target = "img2img";
        if (!target) return;

        var gen = ++nebulaSendGeneration;

        // Capture phase: strip geninfo + fill hidden store BEFORE Gradio Send runs
        prepareSendWithoutLoraFlash(target);

        // If a late server write still injects tags, strip once (no visible wait)
        function scrub() {
          if (gen !== nebulaSendGeneration) return;
          var ta =
            document.querySelector("#" + target + "_prompt textarea") ||
            document.querySelector("#" + target + "_prompt");
          if (!ta) return;
          if (!/<lora:/i.test(ta.value || "")) return;
          var meta = window.__nebulaLastPngMeta;
          var loras = (meta && meta.loras) || parseLorasFromText(ta.value);
          applyLorasToTab(target, loras);
        }
        setTimeout(scrub, 100);
        setTimeout(scrub, 400);
        setTimeout(scrub, 900);
      },
      true
    );
  }

  function boot() {
    armLoraOnSend();
    scheduleApply();
    var tab = document.getElementById("tab_pnginfo");
    if (!tab || tab.dataset.nebulaPngObs) return;
    tab.dataset.nebulaPngObs = "1";
    var obs = new MutationObserver(function (mutations) {
      if (applying) return;
      for (var i = 0; i < mutations.length; i++) {
        var t = mutations[i].target;
        if (t && t.closest && t.closest("#" + ROOT_ID)) continue;
        if (t && t.id === ROOT_ID) continue;
        scheduleApply();
        return;
      }
    });
    obs.observe(tab, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(boot);
  } catch (e) {}
  try {
    onUiUpdate(scheduleApply);
  } catch (e2) {}
  try {
    onOptionsChanged(scheduleApply);
  } catch (e3) {}
})();
