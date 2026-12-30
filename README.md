# Interactive Digital Wedding Invitation
**Bint-e-Habibullah & M Ziyan Shahid**  
*Nikkah: Thursday, 21st January 2027 · Barat: Saturday, 23rd January 2027 — Lahore*

## Folder Structure
```text
wedding-invitation/
├── index.html
├── assets/
│   ├── cover/        (wax-seal.png, floral-ornament.png, gold-ribbon.jpg, burgundy-texture.jpg, cover-reference.jpg)
│   ├── dua/          (dua-card.jpg)
│   ├── ceremonies/   (nikkah-bg.jpg [21st patched], barat-bg.jpg)
│   ├── fonts/
│   └── ornaments/
├── css/
│   ├── styles.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── navigation.js
│   ├── cover-animation.js
│   ├── popups.js
│   └── calendar.js
└── data/
    ├── wedding.json  (couple details, countdown target, RSVP contacts, Looking Forward list, page sequence)
    └── events.json   (ceremony schedules, venues, Google Maps links, hotspot positions)
```

## How to Run Locally
Because the app loads `data/wedding.json` and `data/events.json` via `fetch()`, run it from a local static server (or deploy straight to GitHub Pages, Netlify, or Vercel):
```bash
cd wedding-invitation
python3 -m http.server 8000
```
Then open `http://localhost:8000` in your browser (or your phone on the same Wi-Fi).

## Adding a Future Ceremony Page (e.g., Walima / Mehndi)
1. Place the new card image inside `assets/ceremonies/` (e.g. `walima-bg.jpg`).
2. Copy an event block in `data/events.json`, give it a unique `"id"` (e.g. `"walima"`), update date, times, venue, Maps URL, and hotspot percentages.
3. Add `"walima"` to `"pageSequence"` in `data/wedding.json` (e.g. `["cover", "dua", "nikkah", "barat", "walima"]`).
4. Refresh — navigation, transitions, calendar downloads, and all popups automatically support the new page.
