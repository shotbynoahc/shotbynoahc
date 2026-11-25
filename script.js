"use strict";

/* ==========================================================================
   YOUR WORK: edit this list to add, remove, reorder or rename pieces.

   Photos  → put a web-size copy in media/photos/<id>.jpg (≈2400px long side)
             and a small one in media/thumbs/<id>.jpg (≈480px).
   Videos  → small looping preview in media/previews/<id>.mp4,
             posters in media/posters/<id>.jpg and <id>-square.jpg,
             full 1080p file uploaded to MEDIA_HOST as <id>-1080.mp4.
             (See MEDIA.md for the exact commands.)

   w / h are the pixel size of the full file (used to size the lightbox
   before anything has loaded, so the open animation never jumps).
   ========================================================================== */

// Where the full-length videos live. When you connect a custom domain to R2
// (e.g. https://media.shotbynoahc.com), change this one line.
const MEDIA_HOST = "https://pub-f4efca3819cf426cbe600154c2454832.r2.dev";

const WORK = [
  {
    id: "skybox", kind: "video", w: 1920, h: 804,
    title: "Claremont, California",
    meta: "Video",
  },
  {
    id: "beach", kind: "photo", w: 2400, h: 1800,
    title: "Del Mar, California",
    meta: "Photography",
    alt: "A girl in a blue dress on the beach while two kids play in the sand",
  },
  {
    id: "unagi", kind: "video", w: 1080, h: 1920,
    title: "Food",
    meta: "Video",
  },
  {
    id: "nyc", kind: "video", w: 1920, h: 1080,
    title: "New York City",
    meta: "Video",
  },
  {
    id: "portrait", kind: "photo", w: 2400, h: 1920,
    title: "Portrait",
    meta: "Photography",
    alt: "Portrait of a young man in a plaid shirt sitting on concrete steps",
  },
  {
    id: "monkey", kind: "video", w: 1920, h: 1080,
    title: "Kyoto, Japan",
    meta: "Video",
  },
  {
    id: "logo", kind: "video", w: 1920, h: 1080,
    title: "Logo",
    meta: "Motion design",
  },
];

/* ========================================================================== */

const items = WORK.map((it, index) => {
  if (it.kind === "photo") {
    return { ...it, index, thumb: `media/thumbs/${it.id}.jpg`, full: `media/photos/${it.id}.jpg` };
  }
  return {
    ...it,
    index,
    preview:      `media/previews/${it.id}.mp4`,
    thumb:        `media/posters/${it.id}-square.jpg`,
    poster:       `media/posters/${it.id}.jpg`,
    full:         `${MEDIA_HOST}/${it.id}-1080.mp4`,
  };
});

const $ = (id) => document.getElementById(id);
const scene         = $("scene");
const label         = $("centerLabel");
const aboutLink     = $("aboutLink");
const indexToggle   = $("indexToggle");
const indexView     = $("indexView");
const indexGrid     = $("indexGrid");
const lightbox      = $("lightbox");
const lbMedia       = $("lbMedia");
const lbImage       = $("lightboxImage");
const lbVideo       = $("lightboxVideo");
const lbClose       = $("lightboxClose");
const lbOverlay     = $("lightboxOverlay");
const lbCaption     = $("lbCaption");
const lbTitle       = $("lbTitle");
const lbMeta        = $("lbMeta");
const lbPrev        = $("lbPrev");
const lbNext        = $("lbNext");
const infoPanel     = $("infoPanel");
const infoContent   = $("infoContent");
const infoOverlay   = $("infoOverlay");
const panelClose    = $("panelClose");
const toast         = $("toast");

const motionQuery  = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer  = window.matchMedia("(pointer: fine)").matches;
const saveData     = !!(navigator.connection && navigator.connection.saveData);
const reduceMotion = () => motionQuery.matches;
const ms = (n) => (reduceMotion() ? 0 : n);

const EASE_IN_OUT = "cubic-bezier(0.76, 0, 0.24, 1)";
const EASE_PANEL  = "cubic-bezier(0.4, 0, 0.24, 1)";
const EASE_SETTLE = "cubic-bezier(0.22, 1, 0.36, 1)";   // quick start, long gentle landing
const LABEL_SHADOW = "0 4px 24px rgba(0, 0, 0, 0.10)";  // matches .centerLabel
const PANEL_SHADOW = "0 30px 80px rgba(0, 0, 0, 0.35)"; // matches .info-panel
const isMobile = () => window.innerWidth <= 768;

/* ---------- Building the media cards ---------- */

function buildCardMedia(item, { live }) {
  const card = document.createElement("span");
  card.className = "media-card";

  if (item.kind === "video" && live) {
    const v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-hidden", "true");
    v.preload = "auto";
    v.poster = item.thumb;
    v.src = item.preview;
    if (!reduceMotion() && !saveData) v.autoplay = true;
    card.appendChild(v);
  } else {
    const img = document.createElement("img");
    img.src = item.thumb;
    img.alt = "";
    img.decoding = "async";
    if (!live) img.loading = "lazy";
    card.appendChild(img);
  }
  return card;
}

const orbs = items.map((item, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "orb";
  btn.setAttribute("aria-label", `${item.title}, ${item.meta}`);
  btn.appendChild(buildCardMedia(item, { live: true }));

  const tag = document.createElement("span");
  tag.className = "orb-label";
  tag.setAttribute("aria-hidden", "true");
  tag.textContent = item.title;
  btn.appendChild(tag);

  btn.addEventListener("click", () => openLightbox(i, "orbit"));
  btn.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hovered.add(btn); });
  btn.addEventListener("pointerleave", () => hovered.delete(btn));
  // Keyboard focus pauses the orbit (so tabbing doesn't chase a moving target)
  btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) hovered.add(btn); });
  btn.addEventListener("blur",  () => hovered.delete(btn));

  scene.appendChild(btn);
  setTimeout(() => btn.classList.add("ready"), 120 + i * 70);
  return btn;
});

const tiles = items.map((item, i) => {
  const li = document.createElement("li");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "index-item";
  btn.appendChild(buildCardMedia(item, { live: false }));
  const text = document.createElement("span");
  text.innerHTML = `<span class="index-title"></span><span class="index-meta"></span>`;
  text.querySelector(".index-title").textContent = item.title;
  text.querySelector(".index-meta").textContent = item.meta;
  text.querySelector(".index-meta").style.display = "block";
  btn.appendChild(text);
  btn.addEventListener("click", () => openLightbox(i, "index"));
  li.appendChild(btn);
  indexGrid.appendChild(li);
  return btn;
});

/* ---------- Orbit ---------- */

const hovered = new Set();
let phase = 0;       // 0..1 around the ring
let timeAcc = 0;     // drives the gentle wobble
let speed = reduceMotion() ? 0 : 1;
let lastFrame = null;
const ORBIT_MS = 60000 / 0.85;   // ~70s per lap

let geo = null;      // cached layout for the current window size

function ellipsePerimeter(a, b) {
  const h = ((a - b) ** 2) / ((a + b) ** 2);
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

// Table so cards are spaced evenly by distance along the ellipse, not by angle.
// (Equal angles bunch cards together at the narrow ends of a tall ellipse.)
function buildArcTable(a, b, N = 720) {
  const cum = new Float64Array(N + 1);
  let px = a, py = 0;
  for (let k = 1; k <= N; k++) {
    const t = (k / N) * Math.PI * 2;
    const x = a * Math.cos(t), y = b * Math.sin(t);
    cum[k] = cum[k - 1] + Math.hypot(x - px, y - py);
    px = x; py = y;
  }
  const total = cum[N];
  return (u) => {
    const target = u * total;
    let lo = 0, hi = N;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid; else hi = mid;
    }
    const f = (target - cum[lo]) / (cum[hi] - cum[lo] || 1);
    return ((lo + f) / N) * Math.PI * 2;
  };
}

function computeGeometry() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = vw <= 768;
  const n = items.length;

  const lw = label.offsetWidth / 2;
  const lh = label.offsetHeight / 2;
  const edge = mobile ? 10 : 16;
  const top  = mobile ? 58 : 24;        // keep clear of the top bar

  const radiiFor = (card) => {
    const half = card / 2;
    const maxA = vw / 2 - half - edge;
    const maxB = vh / 2 - half - top;
    const minA = lw + half + 8;
    const minB = lh + half + 8;
    let a = maxA * (mobile ? 0.97 : 0.86);
    let b = maxB * 0.9;
    if (!mobile) a = Math.min(a, b * 1.5);   // not too stretched on wide screens
    a = Math.min(Math.max(a, minA), Math.max(maxA, minA));
    b = Math.min(Math.max(b, minB), Math.max(maxB, minB));
    return { a, b, maxA: Math.max(maxA, a), maxB: Math.max(maxB, b) };
  };

  // Shrink cards if there's too much work to fit on one ring.
  const base = mobile ? 92 : Math.min(180, Math.max(130, Math.min(vw, vh) * 0.2));
  const floor = mobile ? 64 : 110;
  let card = base;
  let r = radiiFor(card);
  for (let k = 0; k < 3; k++) {
    const fit = ellipsePerimeter(r.a, r.b) / (n * 1.18);
    if (fit >= card) break;
    card = Math.max(floor, Math.floor(fit));
    r = radiiFor(card);
  }

  scene.style.setProperty("--card", card + "px");
  return { vw, vh, mobile, card, ...r, arc: buildArcTable(r.a, r.b) };
}

function animate(ts) {
  const delta = lastFrame == null ? 0 : Math.min(ts - lastFrame, 100);
  lastFrame = ts;
  if (!geo || geo.vw !== window.innerWidth || geo.vh !== window.innerHeight) geo = computeGeometry();

  const paused = hovered.size > 0 || lb.open || lb.closing || indexOpen || document.hidden || reduceMotion();
  const target = paused ? 0 : 1;
  speed += (target - speed) * (reduceMotion() ? 1 : 0.035);
  phase   = (phase + (delta * speed) / ORBIT_MS) % 1;
  timeAcc += delta * speed;

  const n = items.length;
  const { a, b, maxA, maxB, card, mobile } = geo;
  const wobbleAmt = mobile ? 0.03 : 0.06;
  const half = card / 2;
  const lr = label.getBoundingClientRect();
  let under = false;

  for (let i = 0; i < n; i++) {
    const theta = geo.arc(((i / n) + phase) % 1);
    const wob   = 1 + wobbleAmt * Math.sin(timeAcc * 0.000238 + i * 1.7);
    const drift = (mobile ? 0.02 : 0.04) * Math.sin(timeAcc * 0.0004335 + i * 2.4);
    const ra = Math.min(a * wob, maxA);
    const rb = Math.min(b * wob, maxB - b * Math.abs(drift));
    const x = Math.cos(theta) * ra;
    const y = Math.sin(theta) * rb + drift * rb;
    orbs[i].style.transform = `translate(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px))`;

    if (!under) {
      const cx = geo.vw / 2 + x, cy = geo.vh / 2 + y;
      under = cx - half < lr.right && cx + half > lr.left && cy - half < lr.bottom && cy + half > lr.top;
    }
  }
  label.classList.toggle("media-under", under);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
window.addEventListener("resize", () => { geo = null; });

/* ---------- Preview playback ---------- */

function previewVideos() {
  return orbs.map((o) => o.querySelector("video")).filter(Boolean);
}
function pausePreviews() { previewVideos().forEach((v) => v.pause()); }
function resumePreviews() {
  if (reduceMotion() || saveData || indexOpen || lb.open || document.hidden) return;
  previewVideos().forEach((v) => v.play().catch(() => {}));
}
document.addEventListener("visibilitychange", () => (document.hidden ? pausePreviews() : resumePreviews()));
motionQuery.addEventListener?.("change", () => (reduceMotion() ? pausePreviews() : resumePreviews()));

/* ---------- Lightbox ---------- */

const lb = { open: false, closing: false, busy: false, index: -1, mode: "orbit", settleTimer: null, closeTimer: null };

function sourceEl(i, mode) { return mode === "index" ? tiles[i] : orbs[i]; }
function sourceCard(i, mode) { return sourceEl(i, mode).querySelector(".media-card"); }
// Orbit cards are circles; index tiles are rounded squares. The lightbox grows
// out of (and shrinks back into) whichever shape it was opened from.
function sourceRadius(i, mode) {
  return mode === "index" ? getComputedStyle(sourceCard(i, mode)).borderRadius : "50%";
}

function fitRect(item) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const mobile = vw <= 768;
  const topSpace    = mobile ? 64 : 72;
  const bottomSpace = mobile ? 104 : 112;
  const side        = mobile ? 12 : 72;
  const maxW = vw - side * 2;
  const maxH = Math.max(120, vh - topSpace - bottomSpace);
  const s = Math.min(maxW / item.w, maxH / item.h);
  const width = Math.round(item.w * s), height = Math.round(item.h * s);
  return {
    left: Math.round((vw - width) / 2),
    top: Math.round(topSpace + (maxH - height) / 2),
    width, height,
  };
}

function setRect(el, r) {
  el.style.left = r.left + "px";
  el.style.top = r.top + "px";
  el.style.width = r.width + "px";
  el.style.height = r.height + "px";
}

function transitionRect(el, rect, radius, duration) {
  el.style.transition = duration
    ? ["left", "top", "width", "height"].map((p) => `${p} ${duration}ms ${EASE_IN_OUT}`)
        .concat(`border-radius ${Math.round(duration * 0.85)}ms ${EASE_IN_OUT}`).join(", ")
    : "none";
  setRect(el, rect);
  el.style.borderRadius = radius;
}

function placeCaption(rect) {
  lbCaption.style.top = rect.top + rect.height + 14 + "px";
}

function fillCaption(item) {
  lbTitle.textContent = item.title;
  lbMeta.textContent = `${item.meta}  ·  ${item.index + 1} / ${items.length}`;
}

function loadMedia(item) {
  lbVideo.pause();
  if (item.kind === "video") {
    lbImage.classList.remove("active");
    lbImage.removeAttribute("src");
    lbVideo.poster = item.poster;
    lbVideo.src = item.full;
    lbVideo.classList.add("active");
    lbVideo.setAttribute("aria-label", item.title);
  } else {
    lbVideo.classList.remove("active");
    lbVideo.removeAttribute("src");
    lbVideo.removeAttribute("poster");
    lbVideo.load();
    lbImage.alt = item.alt || item.title;
    // Show the already-loaded thumbnail instantly, then swap in the full photo.
    lbImage.src = item.thumb;
    const full = new Image();
    full.onload = () => { if (items[lb.index] === item) lbImage.src = item.full; };
    full.src = item.full;
    lbImage.classList.add("active");
  }
}

function playLightboxVideo() {
  if (!lbVideo.classList.contains("active")) return;
  lbVideo.muted = false;
  lbVideo.play().catch(() => { lbVideo.muted = true; lbVideo.play().catch(() => {}); });
}

function openLightbox(i, mode) {
  if (lb.open || lb.closing) return;
  const item = items[i];
  lb.open = true;
  lb.index = i;
  lb.mode = mode;
  clearTimeout(lb.settleTimer);

  pausePreviews();
  hovered.clear();
  loadMedia(item);
  fillCaption(item);

  const from = sourceCard(i, mode).getBoundingClientRect();
  const to = fitRect(item);
  placeCaption(to);

  lightbox.hidden = false;
  lightbox.classList.remove("settled", "open");
  transitionRect(lbMedia, from, sourceRadius(i, mode), 0);
  sourceCard(i, mode).style.opacity = "0";
  document.body.classList.add("lb-open");
  void lbMedia.offsetWidth; // commit start position

  const dur = ms(650);
  lightbox.classList.add("open");
  transitionRect(lbMedia, to, "10px", dur);

  lb.settleTimer = setTimeout(() => {
    lightbox.classList.add("settled");
    playLightboxVideo();
  }, dur);

  lbClose.focus({ preventScroll: true });
  history.replaceState(null, "", "#" + item.id);
}

function closeLightbox() {
  if (!lb.open) return;
  lb.open = false;
  lb.closing = true;
  clearTimeout(lb.settleTimer);
  lbVideo.pause();

  const card = sourceCard(lb.index, lb.mode);
  const returnTo = sourceEl(lb.index, lb.mode);
  lightbox.classList.remove("settled", "open");

  const dur = ms(500);
  transitionRect(lbMedia, card.getBoundingClientRect(), sourceRadius(lb.index, lb.mode), dur);

  clearTimeout(lb.closeTimer);
  lb.closeTimer = setTimeout(() => {
    // Card reappears and the lightbox hides in the same frame, so there's no gap
    card.style.opacity = "";
    lightbox.hidden = true;
    lbVideo.removeAttribute("src");
    lbVideo.load();
    lbImage.removeAttribute("src");
    lbMedia.classList.remove("swap");
    document.body.classList.remove("lb-open");
    lb.closing = false;
    resumePreviews();
    returnTo.focus({ preventScroll: true });
  }, dur + 20);

  history.replaceState(null, "", location.pathname + location.search);
}

function step(dir) {
  if (!lb.open || lb.busy) return;
  lb.busy = true;
  const next = (lb.index + dir + items.length) % items.length;
  const fade = ms(180);

  lightbox.classList.remove("settled");
  lbMedia.classList.add("swap");

  setTimeout(() => {
    if (!lb.open) { lb.busy = false; return; }   // closed mid-switch
    sourceCard(lb.index, lb.mode).style.opacity = "";
    lb.index = next;
    const item = items[next];
    sourceCard(next, lb.mode).style.opacity = "0";

    loadMedia(item);
    fillCaption(item);
    const r = fitRect(item);
    transitionRect(lbMedia, r, "10px", 0);
    placeCaption(r);
    void lbMedia.offsetWidth;

    lbMedia.style.transition = `opacity ${fade}ms ease`;
    lbMedia.classList.remove("swap");
    lightbox.classList.add("settled");
    playLightboxVideo();
    history.replaceState(null, "", "#" + item.id);
    setTimeout(() => { lb.busy = false; }, fade);
  }, fade);
}

lbClose.addEventListener("click", closeLightbox);
lbOverlay.addEventListener("click", closeLightbox);
lbPrev.addEventListener("click", () => step(-1));
lbNext.addEventListener("click", () => step(1));
lbImage.addEventListener("click", closeLightbox);

window.addEventListener("resize", () => {
  if (!lb.open || lb.busy) return;
  const r = fitRect(items[lb.index]);
  transitionRect(lbMedia, r, "10px", 0);
  placeCaption(r);
});

// Swipe left/right to browse, swipe down to close (touch).
(() => {
  let sx = 0, sy = 0, tracking = false;
  lightbox.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) { tracking = false; return; }
    const t = e.touches[0];
    // Leave the video's own control bar alone
    if (e.target === lbVideo) {
      const r = lbVideo.getBoundingClientRect();
      if (t.clientY > r.bottom - 56) { tracking = false; return; }
    }
    sx = t.clientX; sy = t.clientY; tracking = true;
  }, { passive: true });
  lightbox.addEventListener("touchend", (e) => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    else if (dy > 90 && dy > Math.abs(dx) * 1.3) closeLightbox();
  }, { passive: true });
})();

/* ---------- Index view ---------- */

let indexOpen = false;

function setIndex(open) {
  if (open === indexOpen) return;
  indexOpen = open;
  indexView.hidden = !open;
  document.body.classList.toggle("index-open", open);
  indexToggle.setAttribute("aria-pressed", String(open));
  indexToggle.textContent = open ? "close index" : "index";
  if (open) {
    pausePreviews();
    indexView.scrollTop = 0;
    tiles[0].focus({ preventScroll: true });
  } else {
    resumePreviews();
  }
}
indexToggle.addEventListener("click", () => setIndex(!indexOpen));

/* ---------- About panel (grows out of the center label) ---------- */

let panelOpen = false;
let panelTimer = null;
let panelOpener = null;

function panelTargetRect() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const mobile = vw <= 768;
  const width = Math.min(vw * (mobile ? 0.92 : 0.82), 460);

  // Measure the content at its final width so the card fits it exactly.
  infoPanel.hidden = false;
  infoPanel.style.transition = "none";
  infoPanel.style.visibility = "hidden";
  infoPanel.style.width = width + "px";
  infoPanel.style.height = "auto";
  const natural = infoContent.scrollHeight;
  infoPanel.style.visibility = "";

  const height = Math.min(natural, vh * 0.9);
  return { left: (vw - width) / 2, top: (vh - height) / 2, width, height, scrolls: natural > height };
}

function openInfoPanel(opener) {
  if (panelOpen) return;
  if (lb.open) closeLightbox();
  panelOpen = true;
  panelOpener = opener || label;
  clearTimeout(panelTimer);

  const from = label.getBoundingClientRect();
  const to = panelTargetRect();

  label.style.pointerEvents = "none";
  label.style.opacity = "0";
  infoContent.style.transition = "";
  infoContent.classList.remove("visible");
  infoPanel.style.overflowY = "hidden";

  // Start as an exact copy of the label pill (same corners, same shadow)
  infoPanel.style.transition = "none";
  setRect(infoPanel, from);
  infoPanel.style.borderRadius = from.height / 2 + "px";
  infoPanel.style.boxShadow = LABEL_SHADOW;
  infoPanel.style.opacity = "1";
  void infoPanel.offsetWidth;

  requestAnimationFrame(() => infoOverlay.classList.add("active"));

  const dur = ms(550);
  infoPanel.style.transition = dur
    ? ["left", "top", "width", "height", "border-radius", "box-shadow"]
        .map((p) => `${p} ${dur}ms ${EASE_PANEL}`).join(", ")
    : "none";
  setRect(infoPanel, to);
  infoPanel.style.borderRadius = "20px";
  infoPanel.style.boxShadow = PANEL_SHADOW;

  panelTimer = setTimeout(() => {
    if (!panelOpen) return;
    infoContent.classList.add("visible");
    if (to.scrolls) infoPanel.style.overflowY = "auto";
  }, Math.max(0, dur - 80));

  panelClose.focus({ preventScroll: true });
}

function closeInfoPanel() {
  if (!panelOpen) return;
  panelOpen = false;
  clearTimeout(panelTimer);

  // 1. Fade the text out quickly first, so it never squashes or rewraps
  //    while the card shrinks.
  const fade = ms(120);
  infoContent.style.transition = `opacity ${fade}ms ease`;
  infoContent.classList.remove("visible");
  infoOverlay.classList.remove("active");
  infoPanel.style.overflowY = "hidden";

  // 2. Shrink back into the label with a soft ease-out. Corners and shadow
  //    ease to the label's exact values, and near the end the card fades
  //    while the label fades in underneath, so there's no hard swap.
  const dur = ms(600);
  const crossfade = ms(220);
  panelTimer = setTimeout(() => {
    infoPanel.scrollTop = 0;
    const to = label.getBoundingClientRect();
    infoPanel.style.transition = dur
      ? ["left", "top", "width", "height", "border-radius", "box-shadow"]
          .map((p) => `${p} ${dur}ms ${EASE_SETTLE}`)
          .concat(`opacity ${crossfade}ms ease ${dur - crossfade}ms`).join(", ")
      : "none";
    setRect(infoPanel, to);
    infoPanel.style.borderRadius = to.height / 2 + "px";
    infoPanel.style.boxShadow = LABEL_SHADOW;
    infoPanel.style.opacity = "0";

    panelTimer = setTimeout(() => {
      label.style.opacity = "";
      label.style.pointerEvents = "";

      panelTimer = setTimeout(() => {
        infoPanel.hidden = true;
        infoPanel.removeAttribute("style");
        infoContent.style.transition = "";
        (panelOpener || label).focus({ preventScroll: true });
      }, crossfade + 20);
    }, dur - crossfade);
  }, fade);
}

label.addEventListener("click", () => openInfoPanel(label));
aboutLink.addEventListener("click", () => {
  if (indexOpen) setIndex(false);
  openInfoPanel(aboutLink);
});
infoOverlay.addEventListener("click", closeInfoPanel);
panelClose.addEventListener("click", closeInfoPanel);
window.addEventListener("resize", () => {
  if (!panelOpen) return;
  const r = panelTargetRect();
  infoPanel.style.transition = "none";
  setRect(infoPanel, r);
  infoPanel.style.overflowY = r.scrolls ? "auto" : "hidden";
});

// Copy email
let toastTimer = null;
function showToast(text) {
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}
$("copyEmail").addEventListener("click", async (e) => {
  const email = e.currentTarget.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = email;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  e.currentTarget.textContent = "Copied";
  showToast("Email copied");
  setTimeout(() => { e.currentTarget.textContent = "Copy"; }, 1800);
});

/* ---------- Keyboard ---------- */

function trapFocus(container, e) {
  const focusables = [...container.querySelectorAll("button, a[href], video[controls].active")]
    .filter((el) => !el.hidden && el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  else if (!container.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
}

document.addEventListener("keydown", (e) => {
  if (lb.open) {
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "Tab") trapFocus(lightbox, e);
    return;
  }
  if (panelOpen) {
    if (e.key === "Escape") closeInfoPanel();
    else if (e.key === "Tab") trapFocus(infoPanel, e);
    return;
  }
  if (indexOpen && e.key === "Escape") setIndex(false);
});

/* ---------- Deep links: shotbynoahc.com/#kyoto opens that piece ---------- */

window.addEventListener("load", () => {
  const id = decodeURIComponent(location.hash.slice(1));
  const i = items.findIndex((it) => it.id === id);
  if (i >= 0) setTimeout(() => openLightbox(i, "orbit"), 600);
});

/* ---------- Custom cursor (mouse only) ---------- */

(() => {
  if (!finePointer) return;
  const blob = $("cursorBlob");
  document.body.classList.add("has-blob");

  let mx = 0, my = 0, bx = 0, by = 0, overVideo = false;
  const LERP = 0.45;

  document.addEventListener("mousemove", (e) => {
    mx = e.clientX; my = e.clientY;
    blob.style.opacity = overVideo ? "0" : "1";
  });
  document.documentElement.addEventListener("mouseenter", (e) => { bx = e.clientX; by = e.clientY; });
  document.addEventListener("mousedown", (e) => { bx = e.clientX; by = e.clientY; });
  document.documentElement.addEventListener("mouseleave", () => { blob.style.opacity = "0"; });

  const interactive = "a, button";
  document.addEventListener("mouseover", (e) => {
    overVideo = !!e.target.closest(".lightbox video");
    if (overVideo) blob.style.opacity = "0";
    blob.classList.toggle("expanded", !!e.target.closest(interactive));
  });

  (function tick() {
    bx += (mx - bx) * LERP;
    by += (my - by) * LERP;
    blob.style.transform = `translate(${bx}px, ${by}px) translate(-50%, -50%)`;
    requestAnimationFrame(tick);
  })();
})();
