/**
 * Nebula — Forge Toolbar scale + theme.
 * Scales from top-left so alignment stays stable; applies on txt2img gallery
 * and img2img / sketch / inpaint toolbars.
 */
(function () {
  "use strict";

  function readScale() {
    var v;
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_forge_toolbar_scale !== undefined)
        v = opts.nebula_forge_toolbar_scale;
    } catch (e) {}
    if (v === undefined) {
      try {
        if (window.opts && window.opts.nebula_forge_toolbar_scale !== undefined)
          v = window.opts.nebula_forge_toolbar_scale;
      } catch (e2) {}
    }
    if (v === undefined) {
      var root = document.getElementById("setting_nebula_forge_toolbar_scale");
      if (root) {
        var input = root.querySelector('input[type="range"]') || root.querySelector("input");
        if (input) v = input.value;
      }
    }
    var n = parseFloat(v);
    if (!isFinite(n)) n = 100;
    return Math.max(50, Math.min(250, n)) / 100;
  }

  function apply() {
    var s = readScale();
    document.querySelectorAll(".forge-toolbar").forEach(function (bar) {
      bar.style.setProperty("transform", "scale(" + s + ")", "important");
      bar.style.setProperty("transform-origin", "left top", "important");
      // Prefer top-left of the image panel; avoid the old fixed left/top pixel hack
      bar.style.setProperty("left", "0", "important");
      bar.style.setProperty("top", "0", "important");
      bar.style.setProperty("right", "auto", "important");
      bar.style.setProperty("margin", "0", "important");
    });
  }

  function boot() {
    apply();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(boot);
  } catch (e) {}
  try {
    onUiUpdate(apply);
  } catch (e2) {}
  try {
    onOptionsChanged(apply);
  } catch (e3) {}

  document.addEventListener(
    "input",
    function (e) {
      var t = e.target;
      if (!t) return;
      var id = (t.id || "") + " " + ((t.closest && t.closest("[id]") && t.closest("[id]").id) || "");
      if (/nebula_forge_toolbar_scale/i.test(id)) apply();
    },
    true
  );
  setInterval(apply, 2000);
})();
