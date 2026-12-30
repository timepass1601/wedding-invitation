/* ==========================================================================
   Layered Cover Animation Controller (Open Forward + Close Reverse)
   Open:  Floral -> Wax Seal -> Gold Ribbon -> Maroon Flap Opens
   Close: Maroon Flap Closes -> Gold Ribbon Returns -> Wax Seal -> Floral
   ========================================================================== */

window.CoverAnimation = (function () {
  let isAnimating = false;
  let isOpened = false;
  let timers = [];

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function clearTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function stripClasses(el) {
    if (!el) return;
    el.classList.remove(
      "is-opening", "stage-floral", "stage-seal", "stage-ribbon", "stage-cover",
      "is-closing", "close-stage-cover", "close-stage-ribbon", "close-stage-seal", "close-stage-floral"
    );
  }

  function playOpen(onComplete) {
    if (isAnimating || isOpened) {
      if (isOpened && typeof onComplete === "function") onComplete();
      return;
    }

    const coverPage = document.getElementById("page-cover");
    if (!coverPage) return;

    clearTimers();
    stripClasses(coverPage);
    isAnimating = true;
    coverPage.classList.add("is-opening");

    if (prefersReducedMotion()) {
      coverPage.classList.add("stage-floral", "stage-seal", "stage-ribbon", "stage-cover");
      timers.push(setTimeout(() => {
        isOpened = true;
        isAnimating = false;
        if (typeof onComplete === "function") onComplete();
      }, 150));
      return;
    }

    coverPage.classList.add("stage-floral");
    timers.push(setTimeout(() => coverPage.classList.add("stage-seal"), 240));
    timers.push(setTimeout(() => coverPage.classList.add("stage-ribbon"), 560));
    timers.push(setTimeout(() => coverPage.classList.add("stage-cover"), 860));

    timers.push(setTimeout(() => {
      isOpened = true;
      isAnimating = false;
      if (typeof onComplete === "function") onComplete();
    }, 2060));
  }

  function playClose(onComplete) {
    if (isAnimating) return;

    const coverPage = document.getElementById("page-cover");
    if (!coverPage) return;

    clearTimers();
    stripClasses(coverPage);
    isAnimating = true;
    isOpened = false;

    // Make cover visible on top of Dua card in its open end state before reversing
    coverPage.classList.add("is-active", "is-closing");
    coverPage.setAttribute("aria-hidden", "false");

    if (prefersReducedMotion()) {
      stripClasses(coverPage);
      isAnimating = false;
      if (typeof onComplete === "function") onComplete();
      return;
    }

    void coverPage.offsetWidth;

    // Snappy reverse sequence (~1.3s total): Flap -> Ribbon -> Seal -> Floral
    coverPage.classList.add("close-stage-cover");
    timers.push(setTimeout(() => coverPage.classList.add("close-stage-ribbon"), 320));
    timers.push(setTimeout(() => coverPage.classList.add("close-stage-seal"), 600));
    timers.push(setTimeout(() => coverPage.classList.add("close-stage-floral"), 780));

    timers.push(setTimeout(() => {
      stripClasses(coverPage);
      isAnimating = false;
      if (typeof onComplete === "function") onComplete();
    }, 1340));
  }

  function reset() {
    clearTimers();
    isAnimating = false;
    isOpened = false;
    stripClasses(document.getElementById("page-cover"));
  }

  return {
    playOpen,
    playClose,
    reset,
    isOpened: () => isOpened,
    isAnimating: () => isAnimating,
  };
})();
