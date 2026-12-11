/**
 * Nebula Theme — Welcome screen
 * Grandiose cyan nebula intro: expanding rings, starfield, core pulse.
 * First launch only (localStorage), unless "every launch" is enabled in settings.
 */
(function () {
  "use strict";

  var SEEN_KEY = "nebula_welcome_seen_v1";
  var ROOT_ID = "nebula-welcome-root";
  var animId = 0;
  var startT = 0;
  var particles = [];
  var rings = [];
  var CSS_SIZE = 780;
  var DURATION_MS = 5200;

  function readBoolOpt(key, fallback) {
    try {
      if (typeof opts !== "undefined" && opts && opts[key] !== undefined && opts[key] !== null) {
        var v = opts[key];
        return !(v === false || v === "false" || v === 0 || v === "0");
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts[key] !== undefined && window.opts[key] !== null) {
        var v2 = window.opts[key];
        return !(v2 === false || v2 === "false" || v2 === 0 || v2 === "0");
      }
    } catch (e2) {}
    var root = document.getElementById("setting_" + key);
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return fallback;
  }

  function hasSeen() {
    try {
      return localStorage.getItem(SEEN_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function markSeen() {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch (e) {}
  }

  function shouldShow() {
    // Master: welcome feature allowed
    var enabled = readBoolOpt("nebula_welcome_screen", true);
    if (!enabled) return false;
    var every = readBoolOpt("nebula_welcome_every_launch", false);
    if (every) return true;
    return !hasSeen();
  }

  function ensureStyles() {
    if (document.getElementById("nebula-welcome-styles")) return;
    var s = document.createElement("style");
    s.id = "nebula-welcome-styles";
    s.textContent = [
      "#" + ROOT_ID + "{position:fixed;inset:0;z-index:2147482900;display:flex;flex-direction:column;",
      "align-items:center;justify-content:center;",
      "background:radial-gradient(ellipse at 50% 42%,#0a1628 0%,#05060e 42%,#000 100%);",
      "font-family:ui-sans-serif,system-ui,sans-serif;opacity:1;transition:opacity .7s ease}",
      "#" + ROOT_ID + ".nebula-welcome-exit{opacity:0;pointer-events:none}",
      "#" + ROOT_ID + " .nb-welcome-stage{position:relative;width:min(780px,94vw);height:min(780px,70vh)}",
      "#" + ROOT_ID + " canvas{width:100%;height:100%;display:block;background:transparent}",
      "#" + ROOT_ID + " .nb-welcome-title{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);",
      "text-align:center;pointer-events:none;opacity:0;transition:opacity 1.2s ease}",
      "#" + ROOT_ID + " .nb-welcome-title.show{opacity:1}",
      "#" + ROOT_ID + " .nb-welcome-title h1{margin:0;font-weight:300;letter-spacing:.45em;text-transform:uppercase;",
      "font-size:clamp(1.4rem,3.5vw,2.4rem);color:#e0f7ff;",
      "text-shadow:0 0 24px rgba(34,211,238,.55),0 0 60px rgba(8,145,178,.35)}",
      "#" + ROOT_ID + " .nb-welcome-title p{margin:.75rem 0 0;font-size:.78rem;letter-spacing:.28em;text-transform:uppercase;",
      "color:rgba(186,230,253,.65)}",
      "#" + ROOT_ID + " .nb-welcome-skip{position:absolute;bottom:8%;left:50%;transform:translateX(-50%);",
      "background:transparent;border:1px solid rgba(34,211,238,.35);color:rgba(186,230,253,.75);",
      "padding:.45rem 1.2rem;border-radius:999px;letter-spacing:.2em;text-transform:uppercase;font-size:.7rem;",
      "cursor:pointer;opacity:.7;transition:opacity .2s,border-color .2s}",
      "#" + ROOT_ID + " .nb-welcome-skip:hover{opacity:1;border-color:rgba(34,211,238,.8)}",
    ].join("");
    document.documentElement.appendChild(s);
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function initScene(cx, cy) {
    particles = [];
    rings = [];
    var i;
    for (i = 0; i < 220; i++) {
      var ang = rand(0, Math.PI * 2);
      var dist = rand(20, 340);
      particles.push({
        ang: ang,
        dist: dist,
        baseDist: dist,
        r: rand(0.6, 2.4),
        speed: rand(0.15, 0.55),
        spin: rand(-0.4, 0.4),
        alpha: rand(0.25, 0.95),
        hue: rand(175, 200),
      });
    }
    for (i = 0; i < 6; i++) {
      rings.push({
        radius: 40 + i * 48,
        width: 1.2 + i * 0.15,
        alpha: 0.35 - i * 0.04,
        phase: rand(0, Math.PI * 2),
        speed: 0.35 + i * 0.08,
      });
    }
  }

  function draw(ctx, w, h, t) {
    var cx = w * 0.5;
    var cy = h * 0.48;
    var progress = Math.min(1, t / DURATION_MS);
    ctx.clearRect(0, 0, w, h);

    // Soft outer glow
    var g = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.55);
    g.addColorStop(0, "rgba(34,211,238," + (0.22 + 0.12 * Math.sin(t * 0.002)) + ")");
    g.addColorStop(0.35, "rgba(8,145,178,0.12)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Expanding rings
    var expand = 1 + progress * 0.85;
    for (var ri = 0; ri < rings.length; ri++) {
      var ring = rings[ri];
      var rr = ring.radius * expand + Math.sin(t * 0.001 * ring.speed + ring.phase) * 6;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.strokeStyle =
        "rgba(34,211,238," + ring.alpha * (0.5 + 0.5 * Math.sin(t * 0.0015 + ri)) + ")";
      ctx.lineWidth = ring.width;
      ctx.stroke();
    }

    // Particles orbit + outward drift
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.ang += p.spin * 0.008;
      var d =
        p.baseDist * (0.55 + progress * 0.9) +
        Math.sin(t * 0.001 * p.speed + p.ang) * 8;
      var x = cx + Math.cos(p.ang) * d;
      var y = cy + Math.sin(p.ang) * d * 0.72;
      var a = p.alpha * (0.4 + 0.6 * Math.min(1, progress * 1.4));
      ctx.beginPath();
      ctx.fillStyle = "hsla(" + p.hue + ",90%,70%," + a + ")";
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Core
    var coreR = 18 + Math.sin(t * 0.004) * 4 + progress * 10;
    var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 3.5);
    cg.addColorStop(0, "rgba(224,247,255,0.95)");
    cg.addColorStop(0.25, "rgba(34,211,238,0.75)");
    cg.addColorStop(0.6, "rgba(8,145,178,0.25)");
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function finish(root, opts) {
    if (!root) return;
    opts = opts || {};
    if (root.__nebulaWelcomeFinishing) return;
    root.__nebulaWelcomeFinishing = true;
    if (opts.mode !== "reload") markSeen();
    root.classList.add("nebula-welcome-exit");
    setTimeout(function () {
      try {
        if (root.parentNode) root.parentNode.removeChild(root);
      } catch (e) {}
      if (animId) cancelAnimationFrame(animId);
      animId = 0;
      try {
        if (typeof opts.onDone === "function") opts.onDone();
      } catch (e2) {}
    }, 750);
  }

  /**
   * Play the welcome animation.
   * opts.mode: "welcome" (default) | "reload"
   * opts.onDone: callback after exit fade
   * Reload mode: subtitle "RELOADING...", no Skip; holds until nebulaFinishWelcomeReload().
   */
  function playWelcome(opts) {
    opts = opts || {};
    var mode = opts.mode === "reload" ? "reload" : "welcome";
    var existing = document.getElementById(ROOT_ID);

    // Don't restart an in-progress reload animation
    if (
      existing &&
      mode === "reload" &&
      existing.getAttribute("data-nebula-welcome-mode") === "reload"
    ) {
      if (typeof opts.onDone === "function") {
        window.__nebulaWelcomeReloadOnDone = opts.onDone;
      }
      return;
    }

    if (existing) {
      try {
        existing.parentNode.removeChild(existing);
      } catch (e) {}
      if (animId) cancelAnimationFrame(animId);
      animId = 0;
    }
    ensureStyles();

    var subtitle = mode === "reload" ? "RELOADING..." : "Theme";
    var root = document.createElement("div");
    root.id = ROOT_ID;
    root.setAttribute("data-nebula-welcome-mode", mode);
    root.innerHTML =
      '<div class="nb-welcome-stage">' +
      '<canvas id="nebula-welcome-canvas"></canvas>' +
      '<div class="nb-welcome-title"><h1>Nebula</h1><p class="nb-welcome-sub">' +
      subtitle +
      "</p></div>" +
      "</div>" +
      (mode === "reload"
        ? ""
        : '<button type="button" class="nb-welcome-skip">Skip</button>');
    document.documentElement.appendChild(root);

    var canvas = document.getElementById("nebula-welcome-canvas");
    var title = root.querySelector(".nb-welcome-title");
    var skip = root.querySelector(".nb-welcome-skip");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = CSS_SIZE;
    var ch = CSS_SIZE;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initScene(cw * 0.5, ch * 0.48);
    startT = performance.now();
    var titleShown = false;

    if (skip) {
      skip.addEventListener("click", function () {
        finish(root, opts);
      });
    }

    function frame(now) {
      var t = now - startT;
      draw(ctx, cw, ch, t);
      if (!titleShown && t > 1400) {
        titleShown = true;
        title.classList.add("show");
      }
      if (mode === "reload") {
        // Hold until nebulaFinishWelcomeReload() when UI is ready
        animId = requestAnimationFrame(frame);
        return;
      }
      if (t >= DURATION_MS) {
        finish(root, opts);
        return;
      }
      animId = requestAnimationFrame(frame);
    }
    animId = requestAnimationFrame(frame);

    if (mode === "reload") {
      if (typeof opts.onDone === "function") {
        window.__nebulaWelcomeReloadOnDone = opts.onDone;
      }
      window.nebulaFinishWelcomeReload = function () {
        window.nebulaFinishWelcomeReload = function () {};
        var cb = window.__nebulaWelcomeReloadOnDone;
        window.__nebulaWelcomeReloadOnDone = null;
        finish(root, { mode: "reload", onDone: cb });
      };
    }
  }

  function isReloadSession() {
    try {
      return sessionStorage.getItem("nebula_ui_reloading") === "1";
    } catch (e) {
      return false;
    }
  }

  function runWelcomeIfNeeded() {
    if (isReloadSession()) return;
    if (!shouldShow()) return;
    playWelcome({ mode: "welcome" });
  }

  window.nebulaPlayWelcomeScreen = playWelcome;

  function boot() {
    setTimeout(runWelcomeIfNeeded, 400);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  try {
    if (typeof onUiLoaded === "function") onUiLoaded(boot);
  } catch (e) {}
})();
