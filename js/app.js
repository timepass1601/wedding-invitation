/* ==========================================================================
   Main Application Bootstrap
   Uses exact original card images for Dua, Nikkah, and Barat with precision
   mapped invisible clickable hotspot regions (subtle gold glow on hover/tap)
   and zero extra buttons cluttering the card design.
   ========================================================================== */

(function () {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildHeartSvg() {
    return `<svg class="heart-svg" viewBox="0 0 36 34" aria-hidden="true">
      <path d="M18 31 C18 31 4 21.5 4 11.8 C4 6.8 8 3.2 12.6 3.2 C15.4 3.2 17.2 4.8 18 6.4 C18.8 4.8 20.6 3.2 23.4 3.2 C28 3.2 32 6.8 32 11.8 C32 21.5 18 31 18 31 Z"
            fill="rgba(229,198,126,0.14)" stroke="#ebd083" stroke-width="1.5"/>
    </svg>`;
  }

  function renderCoverCalendar(dates) {
    const grid = document.getElementById("coverCalendarGrid");
    const monthEn = document.getElementById("coverMonthEn");
    const monthUr = document.getElementById("coverMonthUr");
    if (!grid) return;

    if (monthEn) monthEn.textContent = dates.calendarMonthLabel || "JANUARY";
    if (monthUr) monthUr.textContent = dates.calendarMonthUrdu || "جنوری";

    const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const year = dates.calendarYear || 2027;
    const month = dates.calendarMonth ?? 0;
    const highlights = new Set(dates.highlightedDays || []);

    const firstDay = new Date(year, month, 1).getDay();
    const startOffset = (firstDay + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let html = weekdays.map((d) => `<div class="cover-cal-head">${d}</div>`).join("");
    for (let i = 0; i < startOffset; i++) {
      html += `<div class="cover-cal-day" aria-hidden="true"></div>`;
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const isHi = highlights.has(day);
      html += `<div class="cover-cal-day${isHi ? " is-highlighted" : ""}"${isHi ? ` aria-label="${day} January 2027 — Wedding Ceremony"` : ""}>${isHi ? buildHeartSvg() : ""}<span>${day}</span></div>`;
    }
    grid.innerHTML = html;
  }

  function hydrateCoverAndDua(wedding) {
    const brideEl = document.getElementById("coverBrideName");
    const groomEl = document.getElementById("coverGroomName");
    if (brideEl) brideEl.textContent = wedding.couple.bride;
    if (groomEl) groomEl.textContent = wedding.couple.groom;

    const duaImg = document.getElementById("duaCardImg");
    if (duaImg && wedding.dua.backgroundImage) {
      duaImg.src = wedding.dua.backgroundImage;
      duaImg.alt = wedding.dua.altText || "Dua & Blessings";
    }

    const duaSr = document.getElementById("duaAccessibleText");
    if (duaSr && wedding.dua.bodyUrdu) {
      duaSr.innerHTML = `<h2>${escapeHtml(wedding.dua.headingUrdu)}</h2><p>${escapeHtml(wedding.dua.subheadingUrdu)}</p><p>${escapeHtml(wedding.dua.bodyUrdu)}</p>`;
    }

    renderCoverCalendar(wedding.dates);
  }

  function renderCeremonyPages(events) {
    const track = document.getElementById("pagesTrack");
    if (!track) return;

    events.forEach((ev) => {
      const section = document.createElement("section");
      section.id = `page-${ev.id}`;
      section.className = `invitation-page ceremony-page`;
      section.setAttribute("aria-label", ev.title);
      section.setAttribute("aria-hidden", "true");

      // Exact original printed card image (pixel-perfect spacing, roses, QR code & illustrations)
      const img = document.createElement("img");
      img.className = "card-bg-img";
      img.src = ev.backgroundImage;
      img.alt = `${ev.title} — ${ev.dateDisplay} at ${ev.venue.name}, ${ev.venue.address}`;
      img.loading = "eager";
      section.appendChild(img);

      // Clean invisible interactive hotspot regions mapped precisely to card sections
      const hs = ev.hotspots || {};
      const hotspotDefs = [
        { key: "programme", handler: () => window.WeddingPopups.openProgramme(ev) },
        { key: "venue", handler: () => window.WeddingPopups.openVenue(ev) },
        { key: "rsvp", handler: () => window.WeddingPopups.openRsvp() },
        { key: "lookingForward", handler: () => window.WeddingPopups.openLookingForward() },
      ];

      hotspotDefs.forEach(({ key, handler }) => {
        const box = hs[key];
        if (!box) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "card-hotspot";
        btn.style.top = box.top;
        btn.style.left = box.left;
        btn.style.width = box.width;
        btn.style.height = box.height;
        btn.setAttribute("aria-label", `${ev.functionName}: ${box.label}`);
        btn.title = box.label;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          handler();
        });
        section.appendChild(btn);
      });

      track.appendChild(section);
    });
  }

  async function bootstrap() {
    try {
      const [weddingRes, eventsRes] = await Promise.all([
        fetch("data/wedding.json"),
        fetch("data/events.json"),
      ]);
      const wedding = await weddingRes.json();
      const events = await eventsRes.json();

      hydrateCoverAndDua(wedding);
      renderCeremonyPages(events);

      window.WeddingPopups.init(wedding);

      const sequence = wedding.pageSequence || ["cover", "dua", ...events.map((e) => e.id)];
      window.WeddingNavigation.init(sequence);

      const coverFront = document.getElementById("coverFront");
      const openBtn = document.getElementById("coverOpenCta");
      const triggerOpen = (e) => {
        if (window.WeddingPopups.isOpen()) return;
        e.stopPropagation();
        window.CoverAnimation.playOpen(() => window.WeddingNavigation.setActiveWithoutAnimation(1));
      };
      if (coverFront) coverFront.addEventListener("click", triggerOpen);
      if (openBtn) openBtn.addEventListener("click", triggerOpen);

      const countdownBtn = document.getElementById("floatingCountdownBtn");
      if (countdownBtn) {
        countdownBtn.addEventListener("click", () => {
          window.WeddingPopups.openCountdown(() => {});
        });
      }

      const loader = document.getElementById("loadingScreen");
      if (loader) {
        setTimeout(() => loader.classList.add("is-hidden"), 280);
      }

      setTimeout(() => {
        window.WeddingPopups.openCountdown(() => {
          const cta = document.getElementById("coverOpenCta");
          if (cta) cta.focus();
        });
      }, 420);
    } catch (err) {
      console.error("Failed to initialize wedding invitation:", err);
      const loader = document.getElementById("loadingScreen");
      if (loader) {
        loader.innerHTML = `<p style="color:#f3e0ad;font-family:sans-serif;text-align:center;padding:20px;">Please serve this folder over a local web server (e.g. <code>python3 -m http.server</code> or Live Server) so JSON configuration files load properly.</p>`;
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
