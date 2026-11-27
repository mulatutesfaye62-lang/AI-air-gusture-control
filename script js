const video = document.getElementById("camera");
const statusEl = document.getElementById("status");

// ----- Cursor (red circle) -----
const cursor = document.createElement("div");
cursor.style.cssText =
  "position:fixed;left:0;top:0;width:36px;height:36px;margin:-18px 0 0 -18px;" +
  "border-radius:50%;background:rgba(255,0,0,.45);border:3px solid #fff;" +
  "pointer-events:none;z-index:99999;transform:translate(-100px,-100px)";
document.body.appendChild(cursor);

// ----- Settings (change these to tune) -----
const SMOOTH = 0.35;      // smaller = smoother but slower
const MARGIN = 0.2;       // use the middle part of camera view to reach screen edges
const PINCH_ON = 0.30;    // pinch starts below this
const PINCH_OFF = 0.50;   // pinch ends above this
const SCROLL_SPEED = 20;  // pixels per frame

let sx = null, sy = null;
let tapOn = false, downOn = false, upOn = false;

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

function onResults(results) {
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    statusEl.textContent = "Harka hin argamne";
    tapOn = downOn = upOn = false;
    return;
  }
  statusEl.textContent = "Harka argameera";
  const lm = results.multiHandLandmarks[0];

  // Pointer = base of index finger (point 5). x is mirrored for the front camera.
  const nx = clamp((1 - lm[5].x - MARGIN) / (1 - 2 * MARGIN));
  const ny = clamp((lm[5].y - MARGIN) / (1 - 2 * MARGIN));
  if (sx === null) { sx = nx; sy = ny; }
  else { sx += SMOOTH * (nx - sx); sy += SMOOTH * (ny - sy); }
  const x = sx * window.innerWidth;
  const y = sy * window.innerHeight;
  cursor.style.transform = `translate(${x}px, ${y}px)`;

  const hand = dist(lm[0], lm[9]); // wrist to middle knuckle = hand size

  // Click: thumb + index finger touch
  const tap = pinched(lm, 8, hand, tapOn);
  if (tap && !tapOn) clickAt(x, y);
  tapOn = tap;

  // Scroll: thumb + middle finger = down, thumb + ring finger = up
  const down = pinched(lm, 12, hand, downOn);
  const up = pinched(lm, 16, hand, upOn);
  if (down) window.scrollBy(0, SCROLL_SPEED);
  if (up) window.scrollBy(0, -SCROLL_SPEED);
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

statusEl.textContent = "Kaameraa eegaa jira...";
const camera = new Camera(video, {
  onFrame: async () => { await hands.send({ image: video }); },
  width: 480,
  height: 360,
  facingMode: "user",
});
camera.start().catch((e) => (statusEl.textContent = "Dogoggora: " + e.message));
