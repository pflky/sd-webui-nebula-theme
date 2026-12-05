// Radius Theme Neo - lightweight prompt bracket checker (Gradio 4 safe)
// Adapted from the original theme; no longer relies on shadowRoot.

(function () {
  class BracketChecker {
    constructor(textarea, counter) {
      this.textarea = textarea;
      this.counterElt = counter;
      this.errorPairs = [
        ["(", ")"],
        ["[", "]"],
        ["{", "}"],
        ["<", ">"],
      ];
    }

    check() {
      if (!this.textarea || !this.counterElt) return;
      const text = this.textarea.value || "";
      let title = "";

      for (const [open, close] of this.errorPairs) {
        const openCount = (text.match(new RegExp("\\" + open, "g")) || []).length;
        const closeCount = (text.match(new RegExp("\\" + close, "g")) || []).length;
        if (openCount !== closeCount) {
          title += `Mismatched ${open}${close}  `;
        }
      }

      this.counterElt.title = title.trim();
      this.counterElt.classList.toggle("error", !!title);
    }
  }

  function setupBracketChecking(promptId, counterId) {
    const textarea =
      document.querySelector(`#${promptId} textarea`) ||
      document.querySelector(`#${promptId} > label > textarea`) ||
      document.querySelector(`textarea[data-testid="${promptId}"]`);
    const counter = document.getElementById(counterId);

    if (!textarea) return;

    const checker = new BracketChecker(textarea, counter);
    textarea.addEventListener("input", () => checker.check());
    // initial check
    checker.check();
  }

  function trySetup() {
    const pairs = [
      ["txt2img_prompt", "txt2img_token_counter"],
      ["txt2img_neg_prompt", "txt2img_negative_token_counter"],
      ["img2img_prompt", "img2img_token_counter"],
      ["img2img_neg_prompt", "img2img_negative_token_counter"],
    ];

    pairs.forEach(([p, c]) => setupBracketChecking(p, c));
  }

  // Gradio 4 mounts UI asynchronously
  const interval = setInterval(() => {
    if (document.querySelector("#txt2img_prompt textarea, #txt2img_prompt > label textarea")) {
      clearInterval(interval);
      trySetup();
    }
  }, 800);

  // safety timeout
  setTimeout(() => clearInterval(interval), 20000);
})();