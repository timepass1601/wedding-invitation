/* ==========================================================================
   Page Navigation — Synchronized Vertical Slide & Reverse Cover Closing
   Forward (Dua -> Nikkah -> Barat): current slides UP, next glides UP from below
   Back (Barat -> Nikkah -> Dua):    current slides DOWN, prev glides DOWN from above
   Dua -> Cover: plays smooth reverse cover closing animation
   ========================================================================== */

window.WeddingNavigation = (function () {
  let pageIds = [];
  let currentIndex = 0;
  let isTransitioning = false;
  let touchStartY = 0;
  let touchStartX = 0;
  let lastWheelTime = 0;

  const TRANSITION_MS = 640;
  const SWIPE_THRESHOLD_PX = 48;
  const WHEEL_COOLDOWN_MS = 740;

  function init(ids) {
    pageIds = ids.slice();
    renderDots();
    bindEvents();
    showInitial(0);
  }

  function clearMotionClasses(el) {
    if (!el) return;
    el.classList.remove(
      "is-active",
      "is-waiting-underneath",
      "is-lifting-up",
      "is-prep-from-above",
      "is-dropping-down"
    );
  }

  function renderDots() {
    const dotsWrap = document.getElementById("navDots");
    if (!dotsWrap) return;
    dotsWrap.innerHTML = pageIds
      .map(
        (id, idx) =>
          `<button type="button" class="nav-dot${idx === 0 ? " is-active" : ""}" data-page-index="${idx}" aria-label="Go to page ${idx + 1} (${id})" title="${id.toUpperCase()}"></button>`
      )
      .join("");

    dotsWrap.querySelectorAll(".nav-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        if (window.WeddingPopups.isOpen() || isTransitioning || window.CoverAnimation.isAnimating()) return;
        const target = Number(dot.getAttribute("data-page-index"));
        if (target === 0 && currentIndex === 1) {
          closeCoverFromDua();
        } else if (target === 0 && currentIndex > 1) {
          window.CoverAnimation.reset();
          showInitial(0);
        } else if (currentIndex === 0 && target === 1) {
          window.CoverAnimation.playOpen(() => setActiveWithoutAnimation(1));
        } else if (currentIndex === 0 && target > 1) {
          window.CoverAnimation.playOpen(() => {
            setActiveWithoutAnimation(1);
            goTo(target);
          });
        } else {
          goTo(target);
        }
      });
    });
  }

  function updateIndicators() {
    document.querySelectorAll(".nav-dot").forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === currentIndex);
    });

    const hint = document.getElementById("pageFooterHint");
    if (!hint) return;
    const total = pageIds.length;
    if (currentIndex === 0) {
      hint.innerHTML = `<span>Swipe up or tap cover to open</span>`;
      hint.classList.add("is-bouncing");
    } else if (currentIndex < total - 1) {
      const nextName = pageIds[currentIndex + 1].toUpperCase();
      hint.innerHTML = `<span>Swipe up for ${nextName} · ${currentIndex} / ${total - 1}</span>`;
      hint.classList.remove("is-bouncing");
    } else {
      hint.innerHTML = `<span>Swipe down to revisit · ${currentIndex} / ${total - 1}</span>`;
      hint.classList.remove("is-bouncing");
    }
  }

  function showInitial(idx) {
    currentIndex = idx;
    pageIds.forEach((id, i) => {
      const el = document.getElementById(`page-${id}`);
      if (!el) return;
      clearMotionClasses(el);
      if (i === idx) {
        el.classList.add("is-active");
        el.setAttribute("aria-hidden", "false");
      } else {
        el.setAttribute("aria-hidden", "true");
      }
    });
    updateIndicators();
  }

  function setActiveWithoutAnimation(targetIndex) {
    showInitial(targetIndex);
  }

  function closeCoverFromDua() {
    if (isTransitioning || window.CoverAnimation.isAnimating()) return;
    isTransitioning = true;
    window.CoverAnimation.playClose(() => {
      showInitial(0);
      isTransitioning = false;
    });
  }

  /* Synchronized vertical push slide between Dua, Nikkah, and Barat */
  function goTo(targetIndex) {
    if (
      isTransitioning ||
      targetIndex < 0 ||
      targetIndex >= pageIds.length ||
      targetIndex === currentIndex
    ) {
      return;
    }

    isTransitioning = true;
    const goingForward = targetIndex > currentIndex;
    const fromEl = document.getElementById(`page-${pageIds[currentIndex]}`);
    const toEl = document.getElementById(`page-${pageIds[targetIndex]}`);

    if (goingForward) {
      // Next card sits flat right underneath while top card lifts upward & away
      clearMotionClasses(toEl);
      toEl.classList.add("is-waiting-underneath");
      toEl.setAttribute("aria-hidden", "false");

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (fromEl) {
            fromEl.classList.remove("is-active");
            fromEl.classList.add("is-lifting-up");
            fromEl.setAttribute("aria-hidden", "true");
          }
        });
      });
    } else {
      // Current card stays flat underneath while previous card drops down from above
      clearMotionClasses(toEl);
      toEl.classList.add("is-prep-from-above");
      toEl.setAttribute("aria-hidden", "false");

      if (fromEl) {
        fromEl.classList.remove("is-active");
        fromEl.classList.add("is-waiting-underneath");
        fromEl.setAttribute("aria-hidden", "true");
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          toEl.classList.remove("is-prep-from-above");
          toEl.classList.add("is-dropping-down");
        });
      });
    }

    currentIndex = targetIndex;
    updateIndicators();

    setTimeout(() => {
      if (fromEl) clearMotionClasses(fromEl);
      clearMotionClasses(toEl);
      toEl.classList.add("is-active");
      isTransitioning = false;
    }, TRANSITION_MS);
  }

  function next() {
    if (window.WeddingPopups.isOpen() || isTransitioning || window.CoverAnimation.isAnimating()) return;
    if (currentIndex === 0) {
      window.CoverAnimation.playOpen(() => setActiveWithoutAnimation(1));
      return;
    }
    if (currentIndex < pageIds.length - 1) goTo(currentIndex + 1);
  }

  function prev() {
    if (window.WeddingPopups.isOpen() || isTransitioning || window.CoverAnimation.isAnimating()) return;
    if (currentIndex === 1) {
      closeCoverFromDua();
      return;
    }
    if (currentIndex > 1) goTo(currentIndex - 1);
  }

  function bindEvents() {
    const stage = document.getElementById("invitationStage");
    if (!stage) return;

    stage.addEventListener("touchstart", (e) => {
      if (window.WeddingPopups.isOpen() || e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    stage.addEventListener("touchend", (e) => {
      if (window.WeddingPopups.isOpen() || !e.changedTouches.length) return;
      const deltaY = touchStartY - e.changedTouches[0].clientY;
      const deltaX = Math.abs(touchStartX - e.changedTouches[0].clientX);
      if (Math.abs(deltaY) < SWIPE_THRESHOLD_PX || deltaX > Math.abs(deltaY)) return;
      if (deltaY > 0) next();
      else prev();
    }, { passive: true });

    window.addEventListener("wheel", (e) => {
      if (window.WeddingPopups.isOpen()) return;
      const now = Date.now();
      if (now - lastWheelTime < WHEEL_COOLDOWN_MS) return;
      if (Math.abs(e.deltaY) < 28) return;
      lastWheelTime = now;
      if (e.deltaY > 0) next();
      else prev();
    }, { passive: true });

    window.addEventListener("keydown", (e) => {
      if (window.WeddingPopups.isOpen()) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      }
    });

    const hint = document.getElementById("pageFooterHint");
    if (hint) {
      hint.addEventListener("click", () => {
        if (currentIndex < pageIds.length - 1) next();
        else prev();
      });
    }
  }

  return {
    init,
    goTo,
    setActiveWithoutAnimation,
    next,
    prev,
    getCurrentIndex: () => currentIndex,
  };
})();
