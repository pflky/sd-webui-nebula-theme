/**
 * Nebula Theme — grid viewer for the *current* gallery batch (txt2img / img2img).
 * Toggle only when the gallery currently shows 2+ images (e.g. batch size > 1).
 * Single image → no button. Does not restyle the stock gallery when closed.
 */
(function () {
  "use strict";

  var modeMap = { txt2img: "single", img2img: "single" };
  var suppressObs = false;
  var lastSig = { txt2img: "", img2img: "" };

  function enabled() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_grid_gallery !== undefined) {
        var v = opts.nebula_grid_gallery;
        return v === true || v === "true" || v === 1 || v === "1";
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_grid_gallery !== undefined) {
        var v2 = window.opts.nebula_grid_gallery;
        return v2 === true || v2 === "true" || v2 === 1 || v2 === "1";
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_grid_gallery");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return true; // default on
  }


  function readAccent() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_grid_gallery_accent)
        return String(opts.nebula_grid_gallery_accent);
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_grid_gallery_accent)
        return String(window.opts.nebula_grid_gallery_accent);
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_grid_gallery_accent");
    if (root) {
      var input = root.querySelector("input");
      if (input && input.value) return String(input.value);
    }
    return "#22d3ee";
  }

  function fillMode() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_grid_gallery_fill !== undefined) {
        var v = opts.nebula_grid_gallery_fill;
        return v === true || v === "true" || v === 1 || v === "1";
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_grid_gallery_fill !== undefined) {
        var v2 = window.opts.nebula_grid_gallery_fill;
        return v2 === true || v2 === "true" || v2 === 1 || v2 === "1";
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_grid_gallery_fill");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return true;
  }

  function fitAllMode() {
    try {
      if (typeof opts !== "undefined" && opts && opts.nebula_grid_gallery_fit_all !== undefined) {
        var v = opts.nebula_grid_gallery_fit_all;
        return v === true || v === "true" || v === 1 || v === "1";
      }
    } catch (e) {}
    try {
      if (window.opts && window.opts.nebula_grid_gallery_fit_all !== undefined) {
        var v2 = window.opts.nebula_grid_gallery_fit_all;
        return v2 === true || v2 === "true" || v2 === 1 || v2 === "1";
      }
    } catch (e2) {}
    var root = document.getElementById("setting_nebula_grid_gallery_fit_all");
    if (root) {
      var input = root.querySelector('input[type="checkbox"]');
      if (input) return !!input.checked;
    }
    return true;
  }

  function applyAccentAndFill() {
    var accent = readAccent() || "#22d3ee";
    var fill = fillMode();
    var fitAll = fitAllMode();
    document.documentElement.style.setProperty("--nebula-grid-accent", accent);
    document.documentElement.classList.toggle("nebula-grid-fill", fill);
    document.documentElement.classList.toggle("nebula-grid-fit-all", fitAll);
  }



  function galleryRoot(tab) {
    return document.getElementById(tab + "_gallery");
  }

  function isUsableSrc(src, img) {
    if (!src || typeof src !== "string") return false;
    if (src.indexOf("data:image/svg") === 0) return false;
    if (/placeholder|icon|spinner|loading/i.test(src)) return false;
    if (img) {
      // Prefer natural size when known; allow unset (still loading)
      if (img.complete && img.naturalWidth > 0 && img.naturalWidth < 40) return false;
    }
    return true;
  }

  /** Current batch images only (not accumulated history). */
  function collectBatchImages(tab) {
    var root = galleryRoot(tab);
    if (!root) return [];
    var imgs = root.querySelectorAll("img");
    var out = [];
    var seen = {};
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.closest && img.closest(".nebula-grid-gallery-host")) continue;
      var src = img.currentSrc || img.src || "";
      if (!isUsableSrc(src, img)) continue;
      if (seen[src]) continue;
      seen[src] = 1;
      out.push({ src: src, el: img });
    }
    return out;
  }

  function batchSignature(tab) {
    var batch = collectBatchImages(tab);
    var parts = [];
    for (var i = 0; i < batch.length; i++) parts.push(batch[i].src);
    return parts.join("\n");
  }

  function ensureStyles() {
    if (document.getElementById("nebula-grid-gallery-styles")) return;
    var s = document.createElement("style");
    s.id = "nebula-grid-gallery-styles";
    s.textContent = [
      /* Host must sit above gallery media */
      ".nebula-grid-gallery-host{",
      "  position:absolute;inset:0;pointer-events:none;",
      "  z-index:99998 !important;overflow:visible;",
      "}",
      ".nebula-grid-gallery-toggle{",
      "  pointer-events:auto;position:absolute;top:8px;right:8px;",
      "  width:36px;height:36px;display:none;align-items:center;justify-content:center;",
      "  border-radius:8px;border:1px solid #2e2e3c;background:rgba(18,18,26,.92);",
      "  color:#9ad5e4;cursor:pointer;padding:0;margin:0;",
      "  box-shadow:0 2px 12px rgba(0,0,0,.45);z-index:99999 !important;",
      "}",
      ".nebula-grid-gallery-host.nebula-grid-multi .nebula-grid-gallery-toggle{",
      "  display:inline-flex !important;",
      "}",
      ".nebula-grid-gallery-toggle:hover,.nebula-grid-gallery-toggle.active{",
      "  border-color:var(--nebula-grid-accent,#22d3ee);color:var(--nebula-grid-accent,#22d3ee);box-shadow:0 0 0 1px color-mix(in srgb, var(--nebula-grid-accent,#22d3ee) 35%, transparent);",
      "}",
      ".nebula-grid-gallery-panel{",
      "  pointer-events:auto;position:absolute;inset:0;display:none;flex-direction:column;",
      "  background:rgba(10,10,16,.96);border-radius:8px;padding:48px 12px 12px;",
      "  box-sizing:border-box;z-index:99999 !important;",
      "}",
      ".nebula-grid-gallery-host.nebula-grid-open .nebula-grid-gallery-panel{display:flex}",
      ".nebula-grid-gallery-toolbar{",
      "  position:absolute;top:10px;left:12px;right:56px;display:flex;align-items:center;gap:10px;",
      "}",
      ".nebula-grid-gallery-toolbar button{",
      "  border:1px solid #2e2e3c;background:#12121a;color:#c8c8d4;border-radius:6px;",
      "  padding:4px 10px;font-size:12px;cursor:pointer;",
      "}",
      ".nebula-grid-gallery-toolbar button:hover{border-color:var(--nebula-grid-accent,#22d3ee);color:var(--nebula-grid-accent,#22d3ee)}",
      ".nebula-grid-gallery-count{margin-left:auto;font-size:12px;color:#8b8b9e}",
      ".nebula-grid-gallery-grid{",
      "  flex:1;overflow:auto;display:grid;",
      "  grid-template-columns:repeat(auto-fill,minmax(120px,1fr));",
      "  gap:10px;align-content:start;",
      "}",
      ".nebula-grid-fit-all .nebula-grid-gallery-grid{",
      "  overflow:hidden;width:100%;height:100%;",
      "  align-content:center;justify-content:center;",
      "}",
      ".nebula-grid-fit-all .nebula-grid-gallery-cell{",
      "  aspect-ratio:1/1;",
      "}",
      ".nebula-grid-gallery-cell{",
      "  border:1px solid #2e2e3c;border-radius:8px;padding:0;margin:0;background:#0c0c12;",
      "  overflow:hidden;cursor:pointer;aspect-ratio:1;",
      "}",
      ".nebula-grid-gallery-cell:hover{",
      "  border-color:#22d3ee;box-shadow:0 0 0 1px rgba(34,211,238,.3);",
      "}",
      ".nebula-grid-gallery-cell img{width:100%;height:100%;object-fit:contain;display:block;background:#0c0c12}.nebula-grid-fill .nebula-grid-gallery-cell img{object-fit:cover !important}",
      ".nebula-grid-gallery-empty{",
      "  grid-column:1/-1;text-align:center;color:#6b6b7b;font-size:13px;padding:24px;",
      "}",
    ].join("");
    document.documentElement.appendChild(s);
  }

  function ensureChrome(tab) {
    var root = galleryRoot(tab);
    if (!root) return null;
    try {
      var pos = window.getComputedStyle(root).position;
      if (!pos || pos === "static") root.style.position = "relative";
    } catch (e) {}

    var host = root.querySelector(":scope > .nebula-grid-gallery-host");
    if (!host) {
      suppressObs = true;
      host = document.createElement("div");
      host.className = "nebula-grid-gallery-host";
      host.setAttribute("data-nebula-tab", tab);
      host.innerHTML =
        '<button type="button" class="nebula-grid-gallery-toggle" title="Browse batch (grid)" aria-label="Browse batch">' +
        '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect x="1.5" y="1.5" width="6" height="6" rx="1.2" stroke="currentColor" stroke-width="1.4"/>' +
        '<rect x="10.5" y="1.5" width="6" height="6" rx="1.2" stroke="currentColor" stroke-width="1.4"/>' +
        '<rect x="1.5" y="10.5" width="6" height="6" rx="1.2" stroke="currentColor" stroke-width="1.4"/>' +
        '<rect x="10.5" y="10.5" width="6" height="6" rx="1.2" stroke="currentColor" stroke-width="1.4"/>' +
        "</svg></button>" +
        '<div class="nebula-grid-gallery-panel">' +
        '<div class="nebula-grid-gallery-toolbar">' +
        '<span class="nebula-grid-gallery-count"></span>' +
        '<button type="button" class="nebula-grid-gallery-close" title="Back to single view">Single</button>' +
        "</div>" +
        '<div class="nebula-grid-gallery-grid"></div>' +
        "</div>";
      root.appendChild(host);

      var toggle = host.querySelector(".nebula-grid-gallery-toggle");
      var closeBtn = host.querySelector(".nebula-grid-gallery-close");
      if (toggle) {
        toggle.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          try {
            if (modeMap[tab] === "grid") setMode(tab, "single");
            else setMode(tab, "grid");
          } catch (err) {
            console.warn("[Nebula grid]", err);
            setMode(tab, "single");
          }
        });
      }
      if (closeBtn) {
        closeBtn.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          setMode(tab, "single");
        });
      }
      // release suppress on next frame
      requestAnimationFrame(function () {
        suppressObs = false;
        try { scaleGridToFit(tab); } catch (eS) {}
      });
    }
    return host;
  }

  function setPreviewImage(tab, src) {
    if (!src) return;
    var root = galleryRoot(tab);
    if (!root) return;
    var thumbs = root.querySelectorAll("img");
    for (var i = 0; i < thumbs.length; i++) {
      var img = thumbs[i];
      if (img.closest && img.closest(".nebula-grid-gallery-host")) continue;
      var s = img.currentSrc || img.src || "";
      if (s === src) {
        var clickable = img.closest("button") || img.closest("a") || img;
        try {
          clickable.dispatchEvent(
            new MouseEvent("click", { bubbles: true, cancelable: true, view: window })
          );
          return;
        } catch (e) {
          try {
            clickable.click();
          } catch (e2) {}
          return;
        }
      }
    }
  }

  function renderGrid(tab) {
    var host = ensureChrome(tab);
    if (!host) return;
    var grid = host.querySelector(".nebula-grid-gallery-grid");
    var countEl = host.querySelector(".nebula-grid-gallery-count");
    if (!grid) return;

    var batch = collectBatchImages(tab);
    if (countEl) countEl.textContent = batch.length ? batch.length + " in batch" : "";

    suppressObs = true;
    while (grid.firstChild) grid.removeChild(grid.firstChild);

    if (batch.length < 2) {
      var empty = document.createElement("div");
      empty.className = "nebula-grid-gallery-empty";
      empty.textContent = "Need a batch of 2+ images";
      grid.appendChild(empty);
      requestAnimationFrame(function () {
        suppressObs = false;
        try { scaleGridToFit(tab); } catch (eS) {}
      });
      return;
    }

    for (var i = 0; i < batch.length; i++) {
      (function (item, index) {
        var cell = document.createElement("button");
        cell.type = "button";
        cell.className = "nebula-grid-gallery-cell";
        cell.title = "Show image " + (index + 1);
        var im = document.createElement("img");
        im.src = item.src;
        im.alt = "Batch " + (index + 1);
        im.loading = "lazy";
        im.draggable = false;
        cell.appendChild(im);
        cell.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          try {
            setPreviewImage(tab, item.src);
          } catch (err) {
            console.warn("[Nebula grid] preview", err);
          }
          setMode(tab, "single");
        });
        grid.appendChild(cell);
      })(batch[i], i);
    }
    requestAnimationFrame(function () {
      suppressObs = false;
      try { scaleGridToFit(tab); } catch (eS) {}
    });
  }


  function scaleGridToFit(tab) {
    var host = ensureChrome(tab);
    if (!host) return;
    var panel = host.querySelector(".nebula-grid-gallery-panel");
    var grid = host.querySelector(".nebula-grid-gallery-grid");
    if (!panel || !grid) return;

    // Reset cell sizing when fit-all is off
    if (!fitAllMode()) {
      grid.style.gridTemplateColumns = "";
      grid.style.gridTemplateRows = "";
      grid.style.justifyContent = "";
      grid.style.alignContent = "";
      grid.style.overflow = "";
      grid.style.transform = "none";
      var cellsOff = grid.querySelectorAll(".nebula-grid-gallery-cell");
      for (var i = 0; i < cellsOff.length; i++) {
        cellsOff[i].style.width = "";
        cellsOff[i].style.height = "";
        cellsOff[i].style.maxWidth = "";
        cellsOff[i].style.maxHeight = "";
      }
      return;
    }

    if (!host.classList.contains("nebula-grid-open")) return;

    var n = grid.querySelectorAll(".nebula-grid-gallery-cell").length;
    if (n < 1) return;

    // Content box only (clientWidth includes padding — subtracting it prevents edge clip)
    var cs = window.getComputedStyle(panel);
    var padX =
      (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var padY =
      (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var edge = 8; // small inset from content edges
    var gap = 10;
    var borderPerCell = 2; // 1px border each side
    var availW = Math.max(40, panel.clientWidth - padX - edge * 2);
    var availH = Math.max(40, panel.clientHeight - padY - edge * 2);

    // Choose column count that maximizes cell size while fitting all cells
    var bestCols = 1;
    var bestSize = 0;
    var maxCols = Math.min(n, 8);
    for (var cols = 1; cols <= maxCols; cols++) {
      var rows = Math.ceil(n / cols);
      // Borders are outside content with default box-sizing; keep them inside avail
      var sizeW = (availW - gap * (cols - 1)) / cols - borderPerCell;
      var sizeH = (availH - gap * (rows - 1)) / rows - borderPerCell;
      var size = Math.min(sizeW, sizeH);
      if (size > bestSize) {
        bestSize = size;
        bestCols = cols;
      }
    }

    var cell = Math.floor(bestSize);
    if (!isFinite(cell) || cell < 24) cell = 24;

    grid.style.transform = "none";
    grid.style.overflow = "hidden";
    grid.style.justifyContent = "center";
    grid.style.alignContent = "center";
    grid.style.gridTemplateColumns = "repeat(" + bestCols + ", " + cell + "px)";
    grid.style.gridAutoRows = cell + "px";

    var cells = grid.querySelectorAll(".nebula-grid-gallery-cell");
    for (var c = 0; c < cells.length; c++) {
      cells[c].style.width = cell + "px";
      cells[c].style.height = cell + "px";
      cells[c].style.maxWidth = cell + "px";
      cells[c].style.maxHeight = cell + "px";
      cells[c].style.aspectRatio = "1 / 1";
    }
  }


  function setMode(tab, mode) {
    applyAccentAndFill();
    modeMap[tab] = mode === "grid" ? "grid" : "single";
    var host = ensureChrome(tab);
    if (!host) return;
    var toggle = host.querySelector(".nebula-grid-gallery-toggle");
    if (modeMap[tab] === "grid") {
      var batch = collectBatchImages(tab);
      if (batch.length < 2) {
        modeMap[tab] = "single";
        host.classList.remove("nebula-grid-open");
        if (toggle) toggle.classList.remove("active");
        updateVisibility(tab);
        return;
      }
      host.classList.add("nebula-grid-open");
      if (toggle) toggle.classList.add("active");
      renderGrid(tab);
    } else {
      host.classList.remove("nebula-grid-open");
      if (toggle) toggle.classList.remove("active");
    }
    updateVisibility(tab);
  }

  function updateVisibility(tab) {
    if (!enabled()) {
      var root = galleryRoot(tab);
      if (root) {
        var h = root.querySelector(":scope > .nebula-grid-gallery-host");
        if (h) {
          h.style.display = "none";
          h.classList.remove("nebula-grid-multi");
          h.classList.remove("nebula-grid-open");
        }
      }
      modeMap[tab] = "single";
      return;
    }
    var host = ensureChrome(tab);
    if (!host) return;
    host.style.display = "";
    var batch = collectBatchImages(tab);
    var multi = batch.length >= 2;
    if (multi) {
      host.classList.add("nebula-grid-multi");
    } else {
      host.classList.remove("nebula-grid-multi");
      host.classList.remove("nebula-grid-open");
      modeMap[tab] = "single";
      var toggle = host.querySelector(".nebula-grid-gallery-toggle");
      if (toggle) toggle.classList.remove("active");
    }
  }

  function syncTab(tab) {
    try {
      if (!enabled()) {
        updateVisibility(tab);
        return;
      }
      var sig = batchSignature(tab);
      var changed = sig !== lastSig[tab];
      lastSig[tab] = sig;
      ensureChrome(tab);
      updateVisibility(tab);
      // Only re-render open grid when batch actually changed
      if (modeMap[tab] === "grid" && changed) renderGrid(tab);
      if (modeMap[tab] === "grid" && collectBatchImages(tab).length < 2) {
        setMode(tab, "single");
      }
    } catch (err) {
      console.warn("[Nebula grid] sync", tab, err);
    }
  }

  var obsTimer = null;
  var obs = new MutationObserver(function () {
    if (suppressObs) return;
    if (!enabled()) return;
    // Debounce — avoid render storms / CPU spin
    if (obsTimer) clearTimeout(obsTimer);
    obsTimer = setTimeout(function () {
      obsTimer = null;
      ["txt2img", "img2img"].forEach(syncTab);
    }, 200);
  });

  function hookGalleries() {
    ["txt2img", "img2img"].forEach(function (tab) {
      var root = galleryRoot(tab);
      if (!root || root.__nebulaGridObs) return;
      root.__nebulaGridObs = true;
      try {
        obs.observe(root, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["src"],
        });
      } catch (e) {}
    });
  }

  function tick() {
    try {
      ensureStyles();
      hookGalleries();
      ["txt2img", "img2img"].forEach(syncTab);
    } catch (e) {
      console.warn("[Nebula grid] tick", e);
    }
  }

  // Light poll only for late gallery mounts / feature toggle — not a tight loop
  setInterval(tick, 4000);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", tick);
  } else {
    tick();
  }
  try {
    if (typeof onUiLoaded === "function") onUiLoaded(tick);
  } catch (e) {}
  if (!window.__nebulaGridResize) {
    window.__nebulaGridResize = true;
    window.addEventListener(
      "resize",
      function () {
        ["txt2img", "img2img"].forEach(function (tab) {
          if (modeMap[tab] === "grid") {
            try {
              scaleGridToFit(tab);
            } catch (eR) {}
          }
        });
      },
      { passive: true }
    );
  }
})();
