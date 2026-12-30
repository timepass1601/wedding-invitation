/* ==========================================================================
   Calendar Utility — Prefilled Google Calendar Event Link
   ========================================================================== */

window.WeddingCalendar = (function () {
  function toUtcStamp(isoString) {
    const d = new Date(isoString);
    const pad = (n) => String(n).padStart(2, "0");
    return (
      d.getUTCFullYear() +
      pad(d.getUTCMonth() + 1) +
      pad(d.getUTCDate()) +
      "T" +
      pad(d.getUTCHours()) +
      pad(d.getUTCMinutes()) +
      pad(d.getUTCSeconds()) +
      "Z"
    );
  }

  function buildGoogleCalendarUrl(eventData) {
    const start = toUtcStamp(eventData.startDateTime);
    const end = toUtcStamp(eventData.endDateTime);
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: eventData.calendar.summary,
      dates: `${start}/${end}`,
      details: eventData.calendar.description,
      location: eventData.calendar.location,
      ctz: eventData.calendar.timezone || "Asia/Karachi",
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  return {
    buildGoogleCalendarUrl,
  };
})();
