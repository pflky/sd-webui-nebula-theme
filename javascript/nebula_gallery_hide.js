/* Hide gallery Download / Clear by label when title selectors miss */
(function () {
  function hide() {
    var roots = [
      document.getElementById("txt2img_gallery"),
      document.getElementById("img2img_gallery"),
      document.getElementById("txt2img_gallery_container"),
      document.getElementById("img2img_gallery_container"),
      document.querySelector(".image-buttons"),
    ].filter(Boolean);

    var all = document.querySelectorAll(
      "#txt2img_gallery button, #img2img_gallery button, " +
        "#txt2img_gallery_container button, #img2img_gallery_container button, " +
        ".image-buttons button, [id*='gallery'] button"
    );

    all.forEach(function (btn) {
      var t = ((btn.getAttribute("title") || "") + " " + (btn.getAttribute("aria-label") || "") + " " + (btn.textContent || ""))
        .toLowerCase()
        .trim();
      if (!t) return;
      if (
        t.indexOf("download") >= 0 ||
        t === "clear" ||
        t.indexOf("clear") === 0 ||
        /\bclear\b/.test(t)
      ) {
        // Avoid hiding unrelated "clear prompt" style tools outside gallery
        var inGallery = btn.closest(
          "#txt2img_gallery, #img2img_gallery, #txt2img_gallery_container, #img2img_gallery_container, .image-buttons, [id*='gallery']"
        );
        if (inGallery) btn.classList.add("nebula-hide-gallery-btn");
      }
    });
  }

  function boot() {
    hide();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  try {
    onUiLoaded(boot);
  } catch (e) {}
  try {
    onUiUpdate(hide);
  } catch (e2) {}
  setInterval(hide, 2000);
})();
