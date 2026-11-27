const video = document.getElementById("camera");
const statusEl = document.getElementById("status");

// ----- Cursor (red circle) -----
const cursor = document.createElement("div");
cursor.style.cssText =
  "position:fixed;left:0;top:0;width:36px;height:36px;margin:-18px 0 0 -18px;" +
  "border-radius:50%;background:rgba(255,0,0,.45);border:3px solid #fff;" +
  "pointer-events:none;z-index:99999;will-change:transform;transform:translate(-100px,-100px)";
document.body.appendChild(cursor);

// ----- Settings (change these to tune) -----
const EASE = 0.3;         // cursor follow speed each frame: bigger = faster, smaller = smoother
const MARGIN = 0.2;       // use the middle part of camera view to reach screen edges
const PINCH_ON = 0.35;    // pinch starts below this
const PINCH_OFF = 0.55;   // pinch ends above this
const SCROLL_SPEED = 700; // pixels per second

let tx = null, ty = null; // target position (from AI)
let cx = 0, cy = 0;       // cursor position on screen now
let scrollDir = 0;        // 1 = down, -1 = up, 0 = none
let tapOn = false, downOn = false, upOn = false;
let lastStatus = "";

const setStatus = (t) => { if (t !== lastStatus) { statusEl.textContent = t; lastStatus = t; } };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v) => Math.max(0, Math.min(1, v));
const pinched = (lm, tip, hand, was) =>
  dist(lm[4], lm[tip]) / hand < (was ? PINCH_OFF : PINCH_ON);

function clickAt(x, y) {
  cursor.style.background = "rgba(0,200,0,.7)";
  setTimeout(() => (cursor.style.background = "rgba(255,0,0,.45)"), 200);
  const el = document.elementFromPoint(x, y);
  if (!el) return;
  if (el.click) el.click();
  else el.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x, clientY: y }));
}

// Scroll the scrollable box under the cursor, or the whole page
function scrollPage(dy, x, y) {
  let el = document.elementFromPoint(x, y);
  while (el && el !== document.body && el !== document.documentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) {
      el.scrollTop += dy;
      return;
    }
    el = el.parentElement;
  }
  (document.scrollingElement || document.documentElement).scrollTop += dy;
}

// Smooth loop: runs about 60 times per second, separate from the AI
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (tx !== null) {
    cx += (tx - cx) * EASE;
    cy += (ty - cy) * EASE;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
    if (scrollDir !== 0) scrollPage(scrollDir * SCROLL_SPEED * dt, cx, cy);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// AI result: runs only as fast as the phone can think
function onResults(results) {
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    setStatus("Harka hin argamne");
    tapOn = downOn = upOn = false;
    scrollDir = 0;
    return;
  }
  setStatus("Harka argameera");
  const lm = results.multiHandLandmarks[0];

  // Pointer = base of index finger (point 5). x is mirrored for the front camera.
  const nx = clamp((1 - lm[5].x - MARGIN) / (1 - 2 * MARGIN));
  const ny = clamp((lm[5].y - MARGIN) / (1 - 2 * MARGIN));
  const first = tx === null;
  tx = nx * window.innerWidth;
  ty = ny * window.innerHeight;
  if (first) { cx = tx; cy = ty; }

  const hand = dist(lm[0], lm[9]); // wrist to middle knuckle = hand size

  // Click: thumb + index finger touch
  const tap = pinched(lm, 8, hand, tapOn);
  if (tap && !tapOn) clickAt(cx, cy);
  tapOn = tap;

  // Scroll: thumb + middle finger = down, thumb + ring finger = up
  const down = pinched(lm, 12, hand, downOn);
  const up = pinched(lm, 16, hand, upOn);
  scrollDir = down ? 1 : up ? -1 : 0;
  cursor.style.borderColor = scrollDir !== 0 ? "#00aaff" : "#ffffff"; // blue ring = scrolling
  downOn = down; upOn = up;
}

const hands = new Hands({
  locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
});
hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 0,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6,
});
hands.onResults(onResults);

setStatus("Kaameraa eegaa jira...");
const camera = new Camera(video, {
  onFrame: async () => { await hands.send({ image: video }); },
  width: 320,
  height: 240,
  facingMode: "user",
});
camera.start().catch((e) => setStatus("Dogoggora: " + e.message));

// ----- Test area: 15 buttons to test click and scroll (you can delete this later) -----
document.documentElement.style.overflowY = "auto";
document.body.style.overflowY = "auto";
document.body.style.height = "auto";
const demo = document.createElement("div");
demo.style.cssText =
  "width:80%;max-width:420px;margin:40px auto 200px;display:flex;flex-direction:column;gap:20px;";
for (let i = 1; i <= 15; i++) {
  const b = document.createElement("button");
  b.textContent = "Button " + i;
  b.style.cssText =
    "padding:22px;font-size:20px;border-radius:12px;border:2px solid #0ff;background:#062;color:#fff";
  b.onclick = () => { b.textContent = "Button " + i + " tuqameera"; b.style.background = "#0a0"; };
  demo.appendChild(b);
}
document.body.appendChild(demo);
