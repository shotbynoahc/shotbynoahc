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
  {
    id: "salon", kind: "photo", w: 2000, h: 2000,
    title: "Salon",
    meta: "Photography",
    alt: "Bright, modern hair salon with black styling chairs, a tall mirror and a ring-shaped pendant light",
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
const infoOverlay   = $("infoOverlay");
const panelClose    = $("panelClose");

const motionQuery  = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer  = window.matchMedia("(pointer: fine)").matches;
const saveData     = !!(navigator.connection && navigator.connection.saveData);
const reduceMotion = () => motionQuery.matches;
const ms = (n) => (reduceMotion() ? 0 : n);

const EASE_LIGHTBOX = "cubic-bezier(0.65, 0, 0.12, 1)";

/* ---------- Building the media cards ---------- */

function buildCardMedia(item) {
  const card = document.createElement("span");
  card.className = "media-card";

  if (item.kind === "video") {
    const v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-hidden", "true");
    v.tabIndex = -1;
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
    img.draggable = false;
    card.appendChild(img);
  }
  return card;
}

const orbs = items.map((item, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "orb";
  btn.setAttribute("aria-label", `${item.title}, ${item.meta}`);
  btn.appendChild(buildCardMedia(item));

  // Title: on hover in the orbit, always (with the medium) in the index.
  const text = document.createElement("span");
  text.className = "orb-text";
  text.setAttribute("aria-hidden", "true");
  for (const [cls, value] of [["orb-title", item.title], ["orb-meta", item.meta]]) {
    const el = document.createElement("span");
    el.className = cls;
    el.textContent = value;
    text.appendChild(el);
  }
  btn.appendChild(text);

  btn.addEventListener("click", () => openLightbox(i));
  btn.addEventListener("pointerenter", (e) => {
    warm(item);
    if (e.pointerType === "mouse") hovered.add(btn);
  });
  btn.addEventListener("pointerleave", () => hovered.delete(btn));
  // Keyboard focus pauses the orbit (so tabbing doesn't chase a moving target)
  btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) hovered.add(btn); });
  btn.addEventListener("blur",  () => hovered.delete(btn));

  scene.appendChild(btn);
  return btn;
});

// Fetch what the lightbox shows first, so opening a piece never flashes empty.
const warmed = new Set();
function warm(item) {
  if (warmed.has(item.id)) return;
  warmed.add(item.id);
  new Image().src = item.kind === "photo" ? item.full : item.poster;
}

/* ---------- Layout ----------
   One set of bubbles, two arrangements: the orbit and the index grid. Sizes
   come from the real shape of the window, not from "phone" or "desktop". */

const hovered = new Set();
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const lerp  = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut   = (t) => 1 - (1 - t) ** 4;

const ORBIT_MS = 60000 / 0.85;   // ~70s per lap
const MAX_LEAD = 0.024;          // most a bubble may run ahead/behind, in laps
const AIR      = 1.38;           // room per bubble on the ring, in bubble widths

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

function orbitLayout(vw, vh) {
  const n = items.length;
  const lw = label.offsetWidth / 2;
  const lh = label.offsetHeight / 2;
  const phone = vw < 600 && vh > vw;       // upright phone
  const padX = phone ? 10 : 22;
  const padY = phone ? 54 : clamp(vh * 0.03, 12, 28);   // upright: clear the top bar
  const stretch = clamp(Math.max(vw / vh, vh / vw), 1.15, 2.2);

  const ring = (card) => {
    const half = card / 2;
    const maxA = vw / 2 - half - padX, maxB = vh / 2 - half - padY;
    const minA = lw + half - 6,        minB = lh + half + 6;   // stay off the name
    const wide = vw >= vh;
    const a = (wide ? Math.min(maxA, maxB * stretch) : maxA) * 0.95;
    const b = (wide ? maxB : Math.min(maxB, maxA * stretch)) * 0.95;
    return { half, a: Math.max(a, minA), b: Math.max(b, minB), maxA, maxB, minA, minB,
             fits: maxA >= minA && maxB >= minB };
  };

  // The biggest bubbles this window can hold without crowding.
  let card = Math.round(clamp(Math.sqrt(vw * vh) * 0.19, 84, 300));
  const air = AIR + 0.09 * (stretch - 1.15);   // flatter rings pinch at the ends
  let g = ring(card);
  while (card > 48 && !(g.fits && ellipsePerimeter(g.a, g.b) / n >= card * air)) g = ring(--card);

  // How far each bubble may wander from its place. Along the ring it's capped
  // by the free space (neighbors never touch) and by MAX_LEAD (never backwards).
  const perimeter = ellipsePerimeter(g.a, g.b);
  const lead = Math.min(MAX_LEAD, (Math.max(0, perimeter / n - card) * 0.2) / perimeter);
  const band = (base, max, min) => {
    const reach = Math.min(base * 0.14, card * 0.3);
    const hi = Math.max(Math.min(max, base + reach), min);
    const lo = Math.min(hi, Math.max(min, base - reach));
    return { mid: (hi + lo) / 2, amp: (hi - lo) / 2 };
  };
  return { card, lead, perimeter, bandA: band(g.a, g.maxA, g.minA), bandB: band(g.b, g.maxB, g.minB), arc: buildArcTable(g.a, g.b) };
}

function gridLayout(vw, vh) {
  const n = items.length;
  const narrow = vw < 600 && vh > vw;
  const gapX = narrow ? 16 : clamp(vw * 0.026, 20, 40);
  const textH = 50, gapY = narrow ? 26 : 34;
  const width = Math.min(vw - (narrow ? 40 : 96), 1080);
  const cols = Math.min(n, narrow ? 2 : 4);
  const size = Math.min(250, Math.floor((width - gapX * (cols - 1)) / cols));
  const rows = Math.ceil(n / cols);
  const height = rows * (size + textH) + (rows - 1) * gapY;
  const barH = 76;
  const top = Math.max(barH, (vh - height) / 2 + 12);   // centered when it all fits
  const cells = items.map((_, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);       // center a short last row
    const rowW = inRow * size + (inRow - 1) * gapX;
    return {
      x: (vw - rowW) / 2 + (i % cols) * (size + gapX) + size / 2,
      y: top + row * (size + textH + gapY) + size / 2,
    };
  });
  return { cells, size, radius: Math.round(size * 0.11), height: top + height + 40 };
}

let geo = null;
function computeGeometry() {
  const vw = scene.clientWidth, vh = window.innerHeight;
  return { vw, vh, orbit: orbitLayout(vw, vh), grid: gridLayout(vw, vh) };
}

/* ---------- Motion ----------
   Every bubble gets its own slow, never-quite-repeating rhythm (two
   out-of-step waves), so they bunch, spread, float in and float out
   independently while the whole ring keeps turning clockwise. */

const drifts = items.map((_, i) => {
  const rnd = (k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const wave = (k, slow, fast) => {
    const TAU = Math.PI * 2;
    const w1 = TAU / (slow * (0.85 + 0.3 * rnd(k)));
    const w2 = TAU / (fast * (0.85 + 0.3 * rnd(k + 1)));
    const p1 = TAU * rnd(k + 2), p2 = TAU * rnd(k + 3);
    return (t) => 0.62 * Math.sin(w1 * t + p1) + 0.38 * Math.sin(w2 * t + p2);
  };
  return {
    lead:  wave(1, 26000, 16000),   // ahead of / behind its place
    inOut: wave(5, 21000, 12500),   // toward / away from the center
    tilt:  wave(9, 17000, 10500),   // keeps the in-out from feeling mechanical
  };
});

// Offset from the center of the screen.
function orbitPosition(i, ph, t, o) {
  const d = drifts[i];
  const u = (((i / items.length + ph + o.lead * d.lead(t)) % 1) + 1) % 1;
  const theta = o.arc(u);
  const r = d.inOut(t), k = d.tilt(t);
  return {
    x: Math.cos(theta) * (o.bandA.mid + o.bandA.amp * (0.7 * r + 0.3 * k)),
    y: Math.sin(theta) * (o.bandB.mid + o.bandB.amp * (0.7 * r - 0.3 * k)),
  };
}

let phase = 0;       // 0..1 around the ring
let timeAcc = 0;     // drives each bubble's drift
let speed = 0;       // eases up to 1, down to 0 when paused
let lastFrame = null;
let introStart = null;
const INTRO_MS = 1500, INTRO_STAGGER = 70;

// Per-bubble state. mix: 0 = orbit, 1 = index. glide: leftover distance after
// the window changes shape, eased away so rotating a phone never snaps.
const bodies = items.map(() => ({ mix: 0, x: 0, y: 0, px: 0, py: 0, size: 0, glide: { x: 0, y: 0, size: 0 } }));
const morph = { from: items.map(() => 0), to: 0, start: 0 };
let gridShift = 0;   // how far the index was scrolled when it was closed
const MORPH_MS = 760, MORPH_STAGGER = 24;

/* Swipe to float the ring around. The bubbles go as far as the hand does, but
   they aren't stuck to it: they drift after it with a soft lag and a speed
   limit, then glide out and settle back into their own clockwise drift. */
const TOP_SPEED = 0.00022;   // laps per ms (a lap in ~4.5s, however hard the swipe)
const FOLLOW_MS = 240;       // lag behind the hand while dragging
const GLIDE_MS  = 850;       // length of the glide after letting go
const SOFTEN_MS = 110;       // rounds off every start, stop and change of direction
const spin = { held: false, dragging: false, id: null, x: 0, y: 0, v: 0, pull: 0, blockClick: false };
const pointer = { x: 0, y: 0, on: false, sx: 0, sy: 0 };   // sx/sy: smoothed lean

scene.addEventListener("pointerdown", (e) => {
  spin.blockClick = false;
  if (indexOpen || lb.open || !e.isPrimary || e.button !== 0) return;
  Object.assign(spin, { held: true, dragging: false, id: e.pointerId, x: e.clientX, y: e.clientY });
});
scene.addEventListener("pointermove", (e) => {
  if (!spin.held || e.pointerId !== spin.id) return;
  if (!spin.dragging) {
    if (Math.hypot(e.clientX - spin.x, e.clientY - spin.y) < 7) return;
    spin.dragging = spin.blockClick = true;
    spin.x = e.clientX; spin.y = e.clientY;
    scene.setPointerCapture(e.pointerId);
    document.body.classList.add("spinning");
    return;
  }
  // Only movement *around* the center counts, fading to nothing in the middle.
  const rx = e.clientX - window.innerWidth / 2, ry = e.clientY - window.innerHeight / 2;
  const r = Math.hypot(rx, ry) || 1;
  const along = (rx * (e.clientY - spin.y) - ry * (e.clientX - spin.x)) / r;
  const reach = Math.min(geo.orbit.bandA.mid, geo.orbit.bandB.mid) * 0.8;
  // "pull" is the distance the ring still has to catch up.
  spin.pull += (along / geo.orbit.perimeter) * Math.min(1, (r / reach) ** 2);
  spin.pull = clamp(spin.pull, -TOP_SPEED * GLIDE_MS, TOP_SPEED * GLIDE_MS);
  spin.x = e.clientX; spin.y = e.clientY;
});
function releaseSpin(e) {
  if (!spin.held || e.pointerId !== spin.id) return;
  if (spin.dragging) {   // carry on at the current speed, or finish catching up
    const glide = spin.v * GLIDE_MS;
    if (glide * spin.pull >= 0 && Math.abs(glide) > Math.abs(spin.pull)) spin.pull = glide;
  }
  spin.held = spin.dragging = false;
  document.body.classList.remove("spinning");
}
scene.addEventListener("pointerup", releaseSpin);
scene.addEventListener("pointercancel", releaseSpin);
// Letting go of a spin on top of a bubble shouldn't open it.
scene.addEventListener("click", (e) => {
  if (spin.blockClick) { e.stopPropagation(); e.preventDefault(); spin.blockClick = false; }
}, true);

// On touch screens nothing drags the page itself: only the index (and the About
// card, if a tiny screen ever needs it) may scroll. Pinch-zoom still works.
document.addEventListener("touchmove", (e) => {
  if (e.touches.length > 1 || (window.visualViewport && window.visualViewport.scale > 1.01)) return;
  if (e.target === lbVideo) return;   // the video's own scrubber
  const box = panelOpen ? infoPanel : indexOpen && !lb.open ? scene : null;
  if (box && box.contains(e.target) && box.scrollHeight > box.clientHeight) return;
  if (e.cancelable) e.preventDefault();
}, { passive: false });

if (finePointer) {
  document.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; });
  document.documentElement.addEventListener("mouseleave", () => { pointer.on = false; });
}

function animate(ts) {
  const delta = lastFrame == null ? 0 : Math.min(ts - lastFrame, 100);
  lastFrame = ts;
  if (introStart == null) introStart = ts;

  let reshaped = false;
  if (!geo || geo.vh !== window.innerHeight || geo.vw !== scene.clientWidth) {
    reshaped = !!geo;
    geo = computeGeometry();
    spacer.style.height = geo.grid.height + "px";
  }

  const { vw, vh, orbit, grid } = geo;
  const still = reduceMotion();
  // Its own drift steps aside while you move it, so both directions feel the same.
  const paused = spin.dragging || spin.v < -0.00001 || (hovered.size > 0 && Math.abs(spin.v) < 0.00001) || lb.open || lb.closing || indexOpen || still;
  speed = still ? 0 : speed + ((paused ? 0 : 1) - speed) * (1 - Math.exp(-delta / 420));
  phase = (phase + (delta * speed) / ORBIT_MS) % 1;
  if (still || indexOpen || lb.open) spin.pull = spin.v = 0;
  if (spin.pull || spin.v) {
    const want = spin.pull / (spin.dragging ? FOLLOW_MS : GLIDE_MS);
    spin.v += (TOP_SPEED * Math.tanh(want / TOP_SPEED) - spin.v) * (1 - Math.exp(-delta / SOFTEN_MS));
    phase = (phase + spin.v * delta + 1) % 1;
    spin.pull -= spin.v * delta;
    if (Math.abs(spin.v) < 1e-7 && Math.abs(spin.pull) < 1e-4) spin.v = spin.pull = 0;
  }
  timeAcc += delta * speed;

  // The whole ring leans a little toward the cursor.
  const lean = pointer.on && !still && !lb.open && !panelOpen;
  const ease = 1 - Math.exp(-delta / 260);
  pointer.sx += ((lean ? clamp(pointer.x / vw, 0, 1) - 0.5 : 0) - pointer.sx) * ease;
  pointer.sy += ((lean ? clamp(pointer.y / vh, 0, 1) - 0.5 : 0) - pointer.sy) * ease;
  let focus = -1;
  if (!indexOpen && !spin.dragging && !still) focus = orbs.findIndex((o) => hovered.has(o));

  const settle = Math.exp(-delta / 150);

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];

    const mt = still ? 1 : clamp((ts - morph.start - i * MORPH_STAGGER) / MORPH_MS, 0, 1);
    b.mix = lerp(morph.from[i], morph.to, easeInOut(mt));

    const it = still ? 1 : clamp((ts - introStart - 150 - i * INTRO_STAGGER) / INTRO_MS, 0, 1);
    const intro = easeOut(it);

    const p = orbitPosition(i, phase, timeAcc, orbit);
    const cell = grid.cells[i];
    const spread = 0.35 + 0.65 * intro;            // bloom out from the name
    let x = lerp(vw / 2 + p.x * spread, cell.x, b.mix);
    let y = lerp(vh / 2 + p.y * spread, cell.y - gridShift, b.mix);
    let size = lerp(orbit.card, grid.size, b.mix);

    if (reshaped && !still) {
      b.glide.x = b.x - x; b.glide.y = b.y - y; b.glide.size = b.size - size;
    } else {
      b.glide.x *= settle; b.glide.y *= settle; b.glide.size *= settle;
    }
    x += b.glide.x; y += b.glide.y; size += b.glide.size;

    // Neighbors make room for the bubble you're pointing at.
    let px = 0, py = 0;
    if (focus >= 0 && focus !== i) {
      const dx = b.x - bodies[focus].x, dy = b.y - bodies[focus].y;
      const dist = Math.hypot(dx, dy) || 1;
      const push = size * 0.13 * Math.exp(-Math.max(0, dist - size) / (size * 0.9));
      px = (dx / dist) * push; py = (dy / dist) * push;
    }
    b.px += (px - b.px) * ease;
    b.py += (py - b.py) * ease;
    const depth = (14 + 6 * Math.sin(i * 2.4)) * Math.min(1, orbit.card / 200) * (1 - b.mix);   // each at its own depth
    b.x = x; b.y = y;

    const el = orbs[i];
    if (Math.abs(size - b.size) > 0.01) {
      b.size = size;
      el.style.width = el.style.height = size.toFixed(2) + "px";
    }
    const radius = lerp(size / 2, grid.radius, b.mix).toFixed(1) + "px";
    if (radius !== b.radius) { b.radius = radius; el.style.borderRadius = radius; }
    const scale = 0.55 + 0.45 * intro;
    el.style.transform =
      `translate3d(${(x + b.px + pointer.sx * depth - size / 2).toFixed(2)}px, ${(y + b.py + pointer.sy * depth - size / 2).toFixed(2)}px, 0)` + (scale < 1 ? ` scale(${scale.toFixed(4)})` : "");
    if (b.intro !== intro) { b.intro = intro; el.style.opacity = Math.min(1, it * 3.2).toFixed(3); }
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
document.fonts?.ready.then(() => { geo = null; });   // the name's width changes with the font

/* ---------- Preview playback ---------- */

function previewVideos() {
  return orbs.map((o) => o.querySelector("video")).filter(Boolean);
}
function pausePreviews() { previewVideos().forEach((v) => v.pause()); }
function resumePreviews() {
  if (reduceMotion() || saveData || lb.open || document.hidden) return;
  previewVideos().forEach((v) => v.play().catch(() => {}));
}
document.addEventListener("visibilitychange", () => (document.hidden ? pausePreviews() : resumePreviews()));
motionQuery.addEventListener?.("change", () => (reduceMotion() ? pausePreviews() : resumePreviews()));

/* ---------- Lightbox ---------- */

const lb = { open: false, closing: false, busy: false, pushed: false, index: -1, settleTimer: null, closeTimer: null };

const sourceCard = (i) => orbs[i].querySelector(".media-card");
// The lightbox grows out of, and shrinks back into, the bubble's current shape
// (circle in the orbit, rounded square in the index).
const sourceRadius = (i) => getComputedStyle(sourceCard(i)).borderRadius;

function fitRect(item) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const short = vh < 520, narrow = vw < 600;
  const top    = short ? 14 : narrow ? 66 : 64;
  const bottom = short ? 58 : 100;
  const side   = short ? 76 : narrow ? 12 : 72;
  const maxW = vw - side * 2;
  const maxH = Math.max(120, vh - top - bottom);
  const s = Math.min(maxW / item.w, maxH / item.h);
  const width = Math.round(item.w * s), height = Math.round(item.h * s);
  return {
    left: Math.round((vw - width) / 2),
    top: Math.round(top + (maxH - height) / 2),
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
    ? ["left", "top", "width", "height"].map((p) => `${p} ${duration}ms ${EASE_LIGHTBOX}`)
        .concat(`border-radius ${Math.round(duration * 0.85)}ms ${EASE_LIGHTBOX}`).join(", ")
    : "none";
  setRect(el, rect);
  el.style.borderRadius = radius;
}

function placeCaption(rect) {
  lbCaption.style.top = rect.top + rect.height + (window.innerHeight < 520 ? 7 : 16) + "px";
}

function fillCaption(item) {
  lbTitle.textContent = item.title;
  lbMeta.textContent = `${item.meta}  ·  ${item.index + 1} / ${items.length}`;
}

function loadMedia(item) {
  lbVideo.pause();
  lbMedia.style.backgroundImage = `url("${item.kind === "video" ? item.poster : item.thumb}")`;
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

function openLightbox(i) {
  if (lb.open || lb.closing) return;
  const item = items[i];
  lb.open = true;
  lb.index = i;
  clearTimeout(lb.settleTimer);

  pausePreviews();
  hovered.clear();
  loadMedia(item);
  fillCaption(item);

  const from = sourceCard(i).getBoundingClientRect();
  const to = fitRect(item);
  placeCaption(to);

  lightbox.hidden = false;
  lightbox.classList.remove("settled", "open");
  transitionRect(lbMedia, from, sourceRadius(i), 0);
  sourceCard(i).style.opacity = "0";
  document.body.classList.add("lb-open");
  void lbMedia.offsetWidth; // commit start position

  const dur = ms(650);
  lightbox.classList.add("open");
  transitionRect(lbMedia, to, "10px", dur);

  lb.settleTimer = setTimeout(() => {
    lightbox.classList.add("settled");
    playLightboxVideo();
    warmNeighbors();
  }, dur);

  lbClose.focus({ preventScroll: true });
  // A history entry, so a phone's Back button closes the piece, not the site.
  lb.pushed = location.hash.slice(1) !== item.id;
  if (lb.pushed) history.pushState(null, "", "#" + item.id);
}

function warmNeighbors() {
  const n = items.length;
  warm(items[(lb.index + 1) % n]);
  warm(items[(lb.index + n - 1) % n]);
}

function closeLightbox() {
  if (!lb.open) return;
  lb.open = false;
  lb.closing = true;
  clearTimeout(lb.settleTimer);
  lbVideo.pause();

  const card = sourceCard(lb.index);
  const returnTo = orbs[lb.index];
  if (indexOpen) {   // after browsing, land on a tile that's on screen
    const cell = geo.grid.cells[lb.index], half = geo.grid.size / 2;
    const topEdge = cell.y - half - 80, bottomEdge = cell.y + half + 70 - window.innerHeight;
    if (scene.scrollTop > topEdge) scene.scrollTop = topEdge;
    else if (scene.scrollTop < bottomEdge) scene.scrollTop = bottomEdge;
  }
  lightbox.classList.remove("settled", "open");

  const dur = ms(500);
  transitionRect(lbMedia, card.getBoundingClientRect(), sourceRadius(lb.index), dur);

  clearTimeout(lb.closeTimer);
  lb.closeTimer = setTimeout(() => {
    // Card reappears and the lightbox hides in the same frame, so there's no gap
    card.style.opacity = "";
    lightbox.hidden = true;
    lbVideo.removeAttribute("src");
    lbVideo.load();
    lbImage.removeAttribute("src");
    document.body.classList.remove("lb-open");
    lb.closing = false;
    resumePreviews();
    returnTo.focus({ preventScroll: true });
  }, dur + 20);

  if (lb.pushed) { lb.pushed = false; history.back(); }
  else if (location.hash) history.replaceState(null, "", location.pathname + location.search);
}
window.addEventListener("popstate", () => {
  if (lb.open) { lb.pushed = false; closeLightbox(); }
});

function step(dir) {
  if (!lb.open || lb.busy || !lightbox.classList.contains("settled")) return;
  lb.busy = true;
  const next = (lb.index + dir + items.length) % items.length;
  const slide = reduceMotion() ? 0 : 36 * dir;

  lightbox.classList.remove("settled");
  const out = lbMedia.animate(
    [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-slide}px)` }],
    { duration: ms(170), easing: "ease-in", fill: "forwards" });

  setTimeout(() => {
    lb.busy = false;
    if (!lb.open) { out.cancel(); return; }   // closed mid-switch
    sourceCard(lb.index).style.opacity = "";
    lb.index = next;
    const item = items[next];
    sourceCard(next).style.opacity = "0";

    loadMedia(item);
    fillCaption(item);
    const r = fitRect(item);
    transitionRect(lbMedia, r, "10px", 0);
    placeCaption(r);

    out.cancel();
    lbMedia.animate(
      [{ opacity: 0, transform: `translateX(${slide}px)` }, { opacity: 1, transform: "none" }],
      { duration: ms(340), easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    lightbox.classList.add("settled");
    playLightboxVideo();
    warmNeighbors();
    history.replaceState(null, "", "#" + item.id);
  }, ms(170));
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

/* ---------- Index: the bubbles glide into a grid, and back ---------- */

let indexOpen = false;
const spacer = $("sceneSpacer");

let nameTimer = null;
function setIndex(open) {
  if (open === indexOpen) return;
  indexOpen = open;
  hovered.clear();
  morph.from = bodies.map((b) => b.mix);
  morph.to = open ? 1 : 0;
  morph.start = performance.now();
  // Leaving a scrolled index: hold the bubbles where they are, then glide home.
  gridShift = open ? 0 : scene.scrollTop;
  scene.scrollTop = 0;
  document.body.classList.toggle("index-open", open);
  // The name waits for the bubbles to clear the middle before it comes back.
  clearTimeout(nameTimer);
  document.body.classList.toggle("name-waiting", !open);
  if (!open) nameTimer = setTimeout(() => document.body.classList.remove("name-waiting"), ms(MORPH_MS));
  indexToggle.textContent = open ? "orbit" : "index";
  indexToggle.setAttribute("aria-label", open ? "Back to the orbit" : "Index of all work");
}
indexToggle.addEventListener("click", () => setIndex(!indexOpen));

/* ---------- About ----------
   The card is always laid out at its final size. Opening only uncovers it,
   from the exact outline of the name outward, so nothing stretches or rewraps.
   All the timing lives in style.css (.info-panel). */

let panelOpen = false;
let panelOpener = null;

function traceLabel() {
  const px = (n) => Math.max(0, n) + "px";
  infoPanel.style.setProperty("--cut-y", px((infoPanel.offsetHeight - label.offsetHeight) / 2));
  infoPanel.style.setProperty("--cut-x", px((infoPanel.offsetWidth - label.offsetWidth) / 2));
  infoPanel.style.setProperty("--cut-r", label.offsetHeight / 2 + "px");
}

function openInfoPanel(opener) {
  if (panelOpen || lb.open) return;
  panelOpen = true;
  panelOpener = opener || label;
  traceLabel();
  infoPanel.scrollTop = 0;
  void infoPanel.offsetWidth;   // commit the starting outline
  infoPanel.inert = false;
  infoPanel.classList.add("open");
  infoOverlay.classList.add("active");
  panelClose.focus({ preventScroll: true });
}

function closeInfoPanel() {
  if (!panelOpen) return;
  panelOpen = false;
  traceLabel();
  infoPanel.classList.remove("open");
  infoOverlay.classList.remove("active");
  (panelOpener || label).focus({ preventScroll: true });
  infoPanel.inert = true;
}

label.addEventListener("click", () => openInfoPanel(label));
aboutLink.addEventListener("click", () => openInfoPanel(aboutLink));
infoOverlay.addEventListener("click", closeInfoPanel);
panelClose.addEventListener("click", closeInfoPanel);

// Copy email
let copyTimer = null;
$("copyEmail").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const email = btn.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = email;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    infoPanel.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    btn.focus({ preventScroll: true });
  }
  btn.textContent = "Copied";
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { btn.textContent = "Copy"; }, 1800);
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

/* ---------- Deep links: yoursite.com/#nyc opens that piece ---------- */

window.addEventListener("load", () => {
  const id = decodeURIComponent(location.hash.slice(1));
  const i = items.findIndex((it) => it.id === id);
  if (i >= 0) setTimeout(() => openLightbox(i), ms(1700));
});

/* ---------- Custom cursor (mouse only) ---------- */

(() => {
  if (!finePointer) return;
  const blob = $("cursorBlob");
  document.body.classList.add("has-blob");

  let mx = 0, my = 0, bx = 0, by = 0, overVideo = false, seen = false;
  let last = performance.now();

  document.addEventListener("mousemove", (e) => {
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; bx = mx; by = my; }   // don't fly in from the corner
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
    blob.classList.toggle("on-gray", e.target === infoOverlay);   // inverted gray is still gray
  });

  (function tick() {
    const now = performance.now(), k = 1 - Math.exp(-(now - last) / 28);   // same feel at 60 and 120Hz
    last = now;
    bx += (mx - bx) * k;
    by += (my - by) * k;
    blob.style.transform = `translate(${bx}px, ${by}px) translate(-50%, -50%)`;
    requestAnimationFrame(tick);
  })();
})();
