(function () {
  function setFavicon() {
    try {
      if (document.querySelector('link[rel="icon"][data-nebula]')) return;
      const link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/svg+xml";
      link.setAttribute("data-nebula", "1");
      link.href =
        "data:image/svg+xml," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="#0c0c12"/><circle cx="16" cy="16" r="7" fill="url(#g)" opacity="0.9"/></svg>'
        );
      document.head.appendChild(link);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setFavicon);
  else setFavicon();
})();
