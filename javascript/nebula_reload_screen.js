/**
 * Nebula — cinematic Reload UI screen (particle nebula → Interstellar black hole)
 * Prior nebula motion/behavior; seamless collapse (no freeze) via live velocity carry.
 * Optional via settings (default on).
 */
(function () {
  "use strict";

  var FLAG = "nebula_ui_reloading";
  var FLAG_TS = "nebula_ui_reloading_ts";
  var animId = 0;
  var phase = "nebula";
  var phaseT0 = 0;
  var particles = [];
  var CSS_SIZE = 720;

  function featureEnabled() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_reload_screen !== undefined) {
        var v = opts.nebula_reload_screen;
        return !(v === false || v === "false" || v === 0 || v === "0");
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_reload_screen !== undefined) {
        var v2 = window.opts.nebula_reload_screen;
        return !(v2 === false || v2 === "false" || v2 === 0 || v2 === "0");
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_reload_screen");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return true;
  }

  function isReloadFlag() {
    try {
      return sessionStorage.getItem(FLAG) === "1";
    } catch (e) {
      return false;
    }
  }
  function setReloadFlag() {
    try {
      sessionStorage.setItem(FLAG, "1");
      sessionStorage.setItem(FLAG_TS, String(Date.now()));
    } catch (e) {}
  }
  function clearReloadFlag() {
    try {
      sessionStorage.removeItem(FLAG);
      sessionStorage.removeItem(FLAG_TS);
    } catch (e) {}
  }

  function ensureStyles() {
    if (document.getElementById("nebula-reload-styles")) return;
    var s = document.createElement("style");
    s.id = "nebula-reload-styles";
    s.textContent = [
      "#nebula-reload-root{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;",
      "background:radial-gradient(ellipse at 50% 56%,#0b1224 0%,#05060c 48%,#000 100%);",
      "padding-top:4vh;font-family:ui-sans-serif,system-ui,sans-serif;opacity:1;transition:opacity .5s ease}",
      "#nebula-reload-root.nebula-reload-exit{opacity:0;pointer-events:none}",
      "#nebula-reload-stage{position:relative;width:min(720px,92vw);height:min(720px,92vw);margin-top:2vh}",
      "#nebula-reload-canvas{width:100%;height:100%;display:block;border-radius:0;box-shadow:none;background:transparent}",
      "#nebula-reload-label{position:absolute;left:50%;top:calc(100% + 0.6rem);transform:translateX(-50%);",
      "white-space:nowrap;letter-spacing:.32em;text-transform:uppercase;font-size:.82rem;",
      "color:rgba(186,230,253,.8);text-shadow:0 0 20px rgba(34,211,238,.35);pointer-events:none}",
    ].join("");
    document.documentElement.appendChild(s);
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function initParticles(n) {
    particles = [];
    for (var i = 0; i < n; i++) {
      var arm = Math.floor(Math.random() * 5);
      var base = (arm / 5) * Math.PI * 2 + rand(-0.5, 0.5);
      var dist = Math.pow(Math.random(), 0.5) * 0.55;
      particles.push({
        ang: base + rand(-1.1, 1.1),
        dist0: dist,
        angV: rand(0.06, 0.32) * (Math.random() < 0.5 ? 1 : -1) * 0.14,
        size: rand(0.6, 3.2),
        hue: Math.random() < 0.45 ? rand(175, 200) : Math.random() < 0.5 ? rand(265, 295) : rand(310, 340),
        sat: rand(55, 95),
        lit: rand(45, 78),
        alpha: rand(0.12, 0.62),
        noise: rand(0, Math.PI * 2),
        noiseV: rand(0.4, 1.4),
        x: 0,
        y: 0,
        lx: 0,
        ly: 0,
        vx: 0,
        vy: 0,
        hasPos: false,
      });
    }
  }

  function paint(ctx, w, h, t) {
    var cx = w * 0.5;
    var cy = h * 0.5;
    var R = Math.min(w, h) * 0.48;
    var now = performance.now();
    var coalesce =
      phase === "coalesce" ? Math.min(1, (now - phaseT0) / 1100) : phase === "blackhole" || phase === "done" ? 1 : 0;

    ctx.clearRect(0, 0, w, h);

    if (phase === "nebula" || phase === "coalesce") {
      // Volumetric clouds — same motion style as before; mild center drift only during coalesce
      for (var layer = 0; layer < 3; layer++) {
        var lt = t * (0.08 + layer * 0.03) + layer;
        for (var b = 0; b < 8; b++) {
          var bx =
            cx +
            Math.cos(lt + b * ((Math.PI * 2) / 8) + layer) * R * (0.22 + layer * 0.12) * (1 - coalesce * 0.75);
          var by =
            cy +
            Math.sin(lt * 0.85 + b * ((Math.PI * 2) / 8) + layer * 0.7) *
              R *
              (0.16 + layer * 0.1) *
              (1 - coalesce * 0.75);
          if (coalesce > 0) {
            bx = bx + (cx - bx) * coalesce * 0.85;
            by = by + (cy - by) * coalesce * 0.85;
          }
          var br = R * (0.26 - layer * 0.04) * (1 - coalesce * 0.55);
          var g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
          var col =
            layer === 0 ? "rgba(34,211,238," : layer === 1 ? "rgba(129,140,248," : "rgba(236,72,153,";
          var a0 = 0.12 * (1 - coalesce * 0.85);
          g.addColorStop(0, col + a0 + ")");
          g.addColorStop(0.45, col + a0 * 0.4 + ")");
          g.addColorStop(1, col + "0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (phase === "nebula") {
          p.noise += p.noiseV * 0.016;
          p.ang += p.angV * 0.016;
          var swirl = Math.sin(p.noise) * 0.04;
          var d = p.dist0 + Math.sin(p.noise * 0.7) * 0.02;
          var nx = cx + Math.cos(p.ang + swirl) * d * R * 2;
          var ny = cy + Math.sin(p.ang + swirl * 1.2) * d * R * 1.75;
          if (p.hasPos) {
            p.vx = nx - p.x;
            p.vy = ny - p.y;
          }
          p.lx = p.x;
          p.ly = p.y;
          p.x = nx;
          p.y = ny;
          p.hasPos = true;
        } else if (phase === "coalesce") {
          // Seamlessness: keep last orbital velocity, then add gravity + spiral — never snap
          var dx = cx - p.x;
          var dy = cy - p.y;
          var dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
          var pull = 0.035 + coalesce * 0.12;
          var tang = 0.028 * (1 - coalesce * 0.5);
          p.vx = p.vx * 0.92 + (dx / dist) * pull * dist * 0.08;
          p.vy = p.vy * 0.92 + (dy / dist) * pull * dist * 0.08;
          p.vx += (-dy / dist) * tang * 6;
          p.vy += (dx / dist) * tang * 6;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha = Math.max(0.02, p.alpha * (1 - coalesce * 0.008));
        }

        var alpha = p.alpha * (phase === "coalesce" ? 1 - coalesce * 0.25 : 1);
        if (alpha < 0.02) continue;
        ctx.beginPath();
        ctx.fillStyle = "hsla(" + p.hue + "," + p.sat + "%," + p.lit + "%," + alpha + ")";
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.size > 1.8) {
          ctx.beginPath();
          ctx.fillStyle = "hsla(" + p.hue + "," + p.sat + "%,80%," + alpha * 0.22 + ")";
          ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      var coreR = R * 0.06 * (1 - coalesce);
      if (coreR > 0.4) {
        var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 4);
        cg.addColorStop(0, "rgba(255,255,255," + 0.9 * (1 - coalesce) + ")");
        cg.addColorStop(0.25, "rgba(165,243,252," + 0.65 * (1 - coalesce) + ")");
        cg.addColorStop(0.55, "rgba(34,211,238," + 0.22 * (1 - coalesce) + ")");
        cg.addColorStop(1, "rgba(34,211,238,0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, coreR * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (phase === "blackhole" || (phase === "coalesce" && coalesce > 0.35)) {
      // Do not restart a fade-in when switching to blackhole (that caused a blink at "Ready")
      var bhAppear =
        phase === "blackhole"
          ? 1
          : Math.min(1, (coalesce - 0.35) / 0.5);
      drawBlackHole(ctx, cx, cy, R, now / 1000, bhAppear);
    }
  }

  function drawBlackHole(ctx, cx, cy, R, t, appear) {
    if (appear <= 0) return;
    ctx.save();
    ctx.globalAlpha = appear;

    for (var s = 0; s < 48; s++) {
      var sa = (s / 48) * Math.PI * 2 + t * 0.05;
      var sr0 = R * 0.4;
      var sr1 = R * (0.55 + (s % 5) * 0.02);
      ctx.strokeStyle = "rgba(200,220,255," + (0.035 + (s % 3) * 0.015) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(sa) * sr0, cy + Math.sin(sa) * sr0 * 0.55);
      ctx.lineTo(cx + Math.cos(sa) * sr1, cy + Math.sin(sa) * sr1 * 0.55);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.38);
    ctx.rotate(0.12);
    for (var ring = 0; ring < 5; ring++) {
      var r0 = R * (0.22 + ring * 0.035);
      var r1 = R * (0.28 + ring * 0.04);
      var grd = ctx.createRadialGradient(0, 0, r0, 0, 0, r1);
      var hot = 0.35 + ring * 0.08;
      grd.addColorStop(0, "rgba(0,0,0,0)");
      grd.addColorStop(0.35, "rgba(251,191,36," + 0.08 * hot + ")");
      grd.addColorStop(0.55, "rgba(255,255,255," + 0.12 * hot + ")");
      grd.addColorStop(0.7, "rgba(34,211,238," + 0.15 * hot + ")");
      grd.addColorStop(0.85, "rgba(251,146,60," + 0.2 * hot + ")");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(0, 0, r1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.rotate(t * 1.1);
    for (var a = 0; a < 3; a++) {
      ctx.beginPath();
      ctx.strokeStyle =
        a === 0 ? "rgba(255,250,240,0.55)" : a === 1 ? "rgba(251,191,36,0.35)" : "rgba(34,211,238,0.25)";
      ctx.lineWidth = 3 - a;
      ctx.arc(0, 0, R * (0.3 + a * 0.02), -0.9, 0.6);
      ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(cx, cy, R * 0.26, R * 0.26 * 0.95, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,245,230,0.55)";
    ctx.lineWidth = 2;
    ctx.shadowColor = "rgba(251,191,36,0.6)";
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;

    var hz = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.2);
    hz.addColorStop(0, "#000");
    hz.addColorStop(0.7, "#000");
    hz.addColorStop(1, "rgba(0,0,0,0.85)");
    ctx.fillStyle = hz;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.38);
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.34, R * 0.34, 0, Math.PI, Math.PI * 2);
    var top = ctx.createLinearGradient(-R * 0.34, 0, R * 0.34, 0);
    top.addColorStop(0, "rgba(251,146,60,0.05)");
    top.addColorStop(0.35, "rgba(255,255,255,0.35)");
    top.addColorStop(0.5, "rgba(255,255,255,0.5)");
    top.addColorStop(0.65, "rgba(34,211,238,0.25)");
    top.addColorStop(1, "rgba(251,146,60,0.05)");
    ctx.strokeStyle = top;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < 90; i++) {
      var ang = t * (1.5 + (i % 5) * 0.1) + (i / 90) * Math.PI * 2;
      var rr = R * (0.28 + (i % 7) * 0.01);
      var px = cx + Math.cos(ang) * rr;
      var py = cy + Math.sin(ang) * rr * 0.38;
      ctx.fillStyle = "rgba(255,230,200," + (0.12 + (i % 4) * 0.04) + ")";
      ctx.beginPath();
      ctx.arc(px, py, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function loop(canvas, ctx) {
    var cssW = canvas.clientWidth || CSS_SIZE;
    var cssH = canvas.clientHeight || CSS_SIZE;
    var now = performance.now();
    paint(ctx, cssW, cssH, now / 1000);

    if (phase === "coalesce" && now - phaseT0 > 1100) {
      phase = "blackhole";
      phaseT0 = now;
      var label = document.getElementById("nebula-reload-label");
      if (label) label.textContent = "Ready";
    }
    if (phase === "blackhole" && now - phaseT0 > 2000) {
      phase = "done";
      finishExit();
      return;
    }
    if (phase !== "done") {
      animId = requestAnimationFrame(function () {
        loop(canvas, ctx);
      });
    }
  }

  function finishExit() {
    var root = document.getElementById("nebula-reload-root");
    if (root) root.classList.add("nebula-reload-exit");
    setTimeout(function () {
      if (root && root.parentNode) root.parentNode.removeChild(root);
      document.documentElement.classList.remove("nebula-reloading");
      clearReloadFlag();
      cancelAnimationFrame(animId);
    }, 500);
  }

  function buildOverlay() {
    ensureStyles();
    var root = document.getElementById("nebula-reload-root");
    if (root) return root;
    root = document.createElement("div");
    root.id = "nebula-reload-root";
    root.innerHTML =
      '<div id="nebula-reload-stage">' +
      '<canvas id="nebula-reload-canvas"></canvas>' +
      '<div id="nebula-reload-label">Reloading</div>' +
      "</div>";
    document.documentElement.appendChild(root);
    return root;
  }

  function startAnimation() {
    var root = buildOverlay();
    root.classList.remove("nebula-reload-exit");
    document.documentElement.classList.add("nebula-reloading");
    var canvas = document.getElementById("nebula-reload-canvas");
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var css = Math.min(CSS_SIZE, Math.floor(window.innerWidth * 0.92));
    canvas.style.width = css + "px";
    canvas.style.height = css + "px";
    canvas.width = Math.floor(css * dpr);
    canvas.height = Math.floor(css * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    phase = "nebula";
    phaseT0 = performance.now();
    initParticles(1600);
    cancelAnimationFrame(animId);
    loop(canvas, ctx);
  }

  function showLoader() {
    if (!featureEnabled() && !isReloadFlag()) return;
    startAnimation();
    var label = document.getElementById("nebula-reload-label");
    if (label) label.textContent = "Reloading";
  }

  function playBlackHoleThenExit() {
    if (phase === "blackhole" || phase === "coalesce" || phase === "done") return;
    // Velocities already tracked from nebula frames (x - previous x)
    phase = "coalesce";
    phaseT0 = performance.now();
    var label = document.getElementById("nebula-reload-label");
    if (label) label.textContent = "Reloading";
  }

  function labelLooksLikeReload(text) {
    if (!text) return false;
    var t = String(text).replace(/\s+/g, " ").trim().toLowerCase();
    return (
      t.indexOf("reload ui") >= 0 ||
      t.indexOf("apply and restart") >= 0 ||
      t.indexOf("restart ui") >= 0
    );
  }

  function isReloadControl(el) {
    if (!el || el.nodeType !== 1) return false;
    var node = el.closest ? el.closest("button, a, input[type=button], input[type=submit], .gr-button") : el;
    if (!node) return false;
    var id = (node.id || "").toLowerCase();
    var title = (node.getAttribute("title") || "").toLowerCase();
    var aria = (node.getAttribute("aria-label") || "").toLowerCase();
    var text = node.textContent || node.value || "";
    if ((id.indexOf("reload") >= 0 || id.indexOf("restart") >= 0) && id.indexOf("ui") >= 0) return true;
    return labelLooksLikeReload(text) || labelLooksLikeReload(title) || labelLooksLikeReload(aria);
  }

  function armReloadIntercept() {
    document.addEventListener(
      "click",
      function (e) {
        if (!featureEnabled()) return;
        if (!isReloadControl(e.target)) return;
        setReloadFlag();
        showLoader();
      },
      true
    );
  }

  function onReadyFinish() {
    if (!isReloadFlag()) return;
    if (!featureEnabled()) {
      clearReloadFlag();
      return;
    }
    if (!document.getElementById("nebula-reload-root")) showLoader();
    playBlackHoleThenExit();
  }

  function runPrewarmThen(cb) {
    var done = false;
    function once() {
      if (done) return;
      done = true;
      try {
        cb();
      } catch (e) {}
    }
    try {
      if (typeof window.nebulaPrewarmUiChrome === "function") {
        window.nebulaPrewarmUiChrome(function () {
          setTimeout(once, 350);
        });
        setTimeout(once, 2500);
        return;
      }
    } catch (e) {}
    setTimeout(once, 600);
  }

  function bootAfterReload() {
    if (!isReloadFlag()) return;
    if (!featureEnabled()) {
      clearReloadFlag();
      return;
    }
    showLoader();
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      onReadyFinish();
    }
    try {
      onUiLoaded(function () {
        // Hold the reload overlay a bit longer while Settings/Extensions chrome is prepared silently
        runPrewarmThen(function () {
          setTimeout(finish, 400);
        });
      });
    } catch (e) {
      setTimeout(finish, 3200);
    }
    setTimeout(finish, 18000);
  }

  if (isReloadFlag() && featureEnabled()) {
    if (document.documentElement) showLoader();
    else document.addEventListener("DOMContentLoaded", showLoader);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      armReloadIntercept();
      bootAfterReload();
    });
  } else {
    armReloadIntercept();
    bootAfterReload();
  }

  try {
    onUiLoaded(function () {
      armReloadIntercept();
      if (isReloadFlag()) {
        runPrewarmThen(function () {
          setTimeout(onReadyFinish, 300);
        });
      }
    });
  } catch (e) {}
})();
