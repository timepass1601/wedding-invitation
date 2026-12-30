/* ==========================================================================
   Popup Manager — Countdown, Programme, Venue, RSVP & Looking Forward
   - Programme popup: Google Calendar link only (no .ics download)
   - RSVP & Looking Forward popups: concise assistance line + numbered contacts
     with click-to-reveal Call / WhatsApp options
   ========================================================================== */

window.WeddingPopups = (function () {
  let overlay = null;
  let dialog = null;
  let bodyEl = null;
  let weddingConfig = null;
  let countdownTimer = null;
  let isOpenState = false;
  let lastFocused = null;

  const SVG_ORNAMENT = `
    <svg class="popup-ornament" viewBox="0 0 120 14" aria-hidden="true">
      <line x1="2" y1="7" x2="46" y2="7" stroke="#c9a253" stroke-width="1.1" />
      <path d="M52 7 L60 2 L68 7 L60 12 Z" fill="none" stroke="#8e6923" stroke-width="1.1" />
      <circle cx="60" cy="7" r="2" fill="#c9a253" />
      <line x1="74" y1="7" x2="118" y2="7" stroke="#c9a253" stroke-width="1.1" />
    </svg>`;

  const ICON_PHONE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
  const ICON_WHATSAPP = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.08c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-2.99s.75-2.12 1.01-2.41c.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z"/></svg>`;
  const ICON_CAL = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
  const ICON_PIN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
  const ICON_CHEVRON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function init(config) {
    weddingConfig = config;
    overlay = document.getElementById("popupOverlay");
    dialog = document.getElementById("popupDialog");
    bodyEl = document.getElementById("popupBody");

    const closeBtn = document.getElementById("popupCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", close);

    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpenState) close();
    });
  }

  function open(html, ariaLabel) {
    if (!overlay || !bodyEl) return;
    lastFocused = document.activeElement;
    bodyEl.innerHTML = html;
    dialog.setAttribute("aria-label", ariaLabel || "Invitation details");
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    isOpenState = true;
    const closeBtn = document.getElementById("popupCloseBtn");
    if (closeBtn) setTimeout(() => closeBtn.focus(), 60);
  }

  function close() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    isOpenState = false;
    stopCountdownTick();
    if (lastFocused && typeof lastFocused.focus === "function") {
      try { lastFocused.focus(); } catch (_) {}
    }
  }

  function isOpen() {
    return isOpenState;
  }

  function stopCountdownTick() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function computeCountdown() {
    const targetMs = new Date(weddingConfig.dates.countdownTarget).getTime();
    const diff = Math.max(0, targetMs - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    return { days, hours, mins, secs };
  }

  function openCountdown(onEnter) {
    const { countdown, couple, dates } = weddingConfig;
    const pad = (n) => String(n).padStart(2, "0");

    const html = `
      ${SVG_ORNAMENT}
      <p class="popup-eyebrow">${escapeHtml(dates.countdownLabel || "With the blessings of Allah")}</p>
      <h2 class="popup-title">${escapeHtml(countdown.title)}</h2>
      <div class="popup-date-badge">${escapeHtml(dates.displayRange)}</div>
      <div class="countdown-grid" id="countdownGrid" role="timer" aria-live="polite">
        <div class="countdown-box"><span class="countdown-num" id="cdDays">--</span><span class="countdown-label">Days</span></div>
        <div class="countdown-box"><span class="countdown-num" id="cdHours">--</span><span class="countdown-label">Hours</span></div>
        <div class="countdown-box"><span class="countdown-num" id="cdMins">--</span><span class="countdown-label">Mins</span></div>
        <div class="countdown-box"><span class="countdown-num" id="cdSecs">--</span><span class="countdown-label">Secs</span></div>
      </div>
      <p class="popup-message mb-1">${escapeHtml(countdown.subtitle)}</p>
      <div class="countdown-couple">
        ${escapeHtml(couple.bride)}<br>
        <span style="font-size:1.3rem">&amp;</span><br>
        ${escapeHtml(couple.groomFull)}
      </div>
      <button type="button" class="btn-gold w-100" id="enterInvitationBtn">
        ${escapeHtml(countdown.enterButton)}
      </button>
    `;

    open(html, countdown.title);

    const update = () => {
      const c = computeCountdown();
      const dEl = document.getElementById("cdDays");
      if (!dEl) return;
      dEl.textContent = String(c.days);
      document.getElementById("cdHours").textContent = pad(c.hours);
      document.getElementById("cdMins").textContent = pad(c.mins);
      document.getElementById("cdSecs").textContent = pad(c.secs);
    };

    update();
    stopCountdownTick();
    countdownTimer = setInterval(update, 1000);

    const enterBtn = document.getElementById("enterInvitationBtn");
    if (enterBtn) {
      enterBtn.addEventListener("click", () => {
        close();
        if (typeof onEnter === "function") onEnter();
      });
    }
  }

  function openProgramme(eventData) {
    const gcalUrl = window.WeddingCalendar.buildGoogleCalendarUrl(eventData);
    const itemsHtml = eventData.schedule
      .map(
        (item) => `
        <li class="schedule-item">
          <span class="schedule-label">${escapeHtml(item.label)}</span>
          <span class="schedule-dots" aria-hidden="true"></span>
          <span class="schedule-time">${escapeHtml(item.time)}</span>
        </li>`
      )
      .join("");

    const html = `
      ${SVG_ORNAMENT}
      <p class="popup-eyebrow">${escapeHtml(eventData.subtitle)}</p>
      <h2 class="popup-title">${escapeHtml(eventData.functionName)}</h2>
      <div class="popup-date-badge">${escapeHtml(eventData.dateDisplay)}</div>
      <ul class="schedule-list">${itemsHtml}</ul>
      <p class="popup-note mb-2"><strong>Starts at:</strong> ${escapeHtml(eventData.startTimeDisplay)} · ${escapeHtml(eventData.venue.name)}</p>
      <div class="popup-divider"></div>
      <div class="popup-btn-group">
        <a class="btn-gold w-100" href="${escapeHtml(gcalUrl)}" target="_blank" rel="noopener noreferrer">
          ${ICON_CAL} Add to Google Calendar
        </a>
      </div>
    `;

    open(html, `${eventData.functionName} Programme`);
  }

  function openVenue(eventData) {
    const { venue } = eventData;
    const phonesHtml = (venue.contacts || [])
      .map((num) => {
        const cleanTel = num.replace(/[^+\d]/g, "");
        return `<a class="phone-link-chip" href="tel:${cleanTel}">${ICON_PHONE} ${escapeHtml(num)}</a>`;
      })
      .join("");

    const html = `
      ${SVG_ORNAMENT}
      <p class="popup-eyebrow">${escapeHtml(eventData.functionName)} Venue</p>
      <h2 class="popup-venue-name">${escapeHtml(venue.name)}</h2>
      <p class="popup-venue-address">${escapeHtml(venue.address)}</p>
      ${phonesHtml ? `<div class="popup-venue-phones">${phonesHtml}</div>` : ""}
      <div class="popup-btn-group">
        <a class="btn-gold w-100" href="${escapeHtml(venue.mapsUrl)}" target="_blank" rel="noopener noreferrer">
          ${ICON_PIN} Open in Google Maps
        </a>
      </div>
    `;

    open(html, `${eventData.functionName} Venue`);
  }

  function buildNumberedContactsPopup(eyebrow, title) {
    const contacts = (weddingConfig.rsvp && weddingConfig.rsvp.primaryContacts) || [];
    const rowsHtml = contacts
      .map((c, idx) => {
        const waUrl = `https://wa.me/${c.whatsapp}`;
        return `
          <div class="contact-accordion-item" data-idx="${idx}">
            <button type="button" class="contact-accordion-trigger" aria-expanded="false">
              <span class="contact-info">
                <strong>${escapeHtml(c.name)}</strong>
                <span>${escapeHtml(c.phoneDisplay)}</span>
              </span>
              <span class="contact-chevron" aria-hidden="true">${ICON_CHEVRON}</span>
            </button>
            <div class="contact-accordion-panel" hidden>
              <a class="btn-burgundy contact-action-half" href="tel:${escapeHtml(c.phoneTel)}">
                ${ICON_PHONE} Call
              </a>
              <a class="btn-whatsapp contact-action-half" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">
                ${ICON_WHATSAPP} WhatsApp
              </a>
            </div>
          </div>`;
      })
      .join("");

    const html = `
      ${SVG_ORNAMENT}
      <p class="popup-eyebrow">${escapeHtml(eyebrow)}</p>
      <h2 class="popup-title">${escapeHtml(title)}</h2>
      <p class="popup-note mb-3">For confirmation or any assistance, tap a name below to choose <strong>Call</strong> or <strong>WhatsApp</strong>.</p>
      <div class="contact-list">${rowsHtml}</div>
    `;

    open(html, title);

    const items = bodyEl.querySelectorAll(".contact-accordion-item");
    items.forEach((item) => {
      const trigger = item.querySelector(".contact-accordion-trigger");
      const panel = item.querySelector(".contact-accordion-panel");
      trigger.addEventListener("click", () => {
        const willOpen = panel.hasAttribute("hidden");
        items.forEach((other) => {
          const op = other.querySelector(".contact-accordion-panel");
          const ot = other.querySelector(".contact-accordion-trigger");
          op.setAttribute("hidden", "");
          ot.setAttribute("aria-expanded", "false");
          other.classList.remove("is-expanded");
        });
        if (willOpen) {
          panel.removeAttribute("hidden");
          trigger.setAttribute("aria-expanded", "true");
          item.classList.add("is-expanded");
        }
      });
    });
  }

  function openRsvp() {
    buildNumberedContactsPopup("Contact & Confirmation", weddingConfig.rsvp.title || "R.S.V.P.");
  }

  function openLookingForward() {
    buildNumberedContactsPopup("Contact & Confirmation", weddingConfig.lookingForward.title || "Looking Forward");
  }

  return {
    init,
    openCountdown,
    openProgramme,
    openVenue,
    openRsvp,
    openLookingForward,
    close,
    isOpen,
  };
})();
