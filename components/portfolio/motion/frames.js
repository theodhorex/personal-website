export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const wheelNotchMin = 40;
const linePixels = 32;
const precisionGestureMs = 160;
// Match the old portfolio's 14% easing per frame at 60 Hz.
const wheelEasing = -60 * Math.log(1 - 0.14);
const root = document.documentElement;
let wheelTarget = null;
let wheelPosition = 0;
let precisionUntil = 0;

function cancelWheel() {
  wheelTarget = null;
}

function paceWheel(event) {
  const mode = event.deltaMode;
  const { deltaX, deltaY } = event;
  const precision = mode === WheelEvent.DOM_DELTA_PIXEL && (
    Math.abs(deltaY) < wheelNotchMin || !Number.isInteger(deltaY) || deltaX !== 0
  );
  if (precision) precisionUntil = event.timeStamp + precisionGestureMs;
  if (
    !event.cancelable ||
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    mode === WheelEvent.DOM_DELTA_PAGE ||
    (mode === WheelEvent.DOM_DELTA_PIXEL && event.timeStamp < precisionUntil) ||
    Math.abs(deltaY) <= Math.abs(deltaX) ||
    root.classList.contains("scroll-locked") ||
    (event.target instanceof Element &&
      event.target.closest("dialog, textarea, select, input, [contenteditable], [data-native-scroll]"))
  ) {
    cancelWheel();
    return;
  }

  event.preventDefault();
  const distance = mode === WheelEvent.DOM_DELTA_LINE ? deltaY * linePixels : deltaY;
  if (wheelTarget === null || distance * (wheelTarget - wheelPosition) < 0) {
    wheelTarget = wheelPosition = scrollY;
  }
  const max = Math.max(0, root.scrollHeight - innerHeight);
  wheelTarget = Math.max(0, Math.min(max, wheelTarget + distance));
}

function advanceWheel(dt) {
  if (wheelTarget === null) return;
  if (root.classList.contains("scroll-locked")) {
    cancelWheel();
    return;
  }

  const remaining = wheelTarget - wheelPosition;
  if (Math.abs(remaining) < 0.5) {
    wheelPosition = wheelTarget;
    cancelWheel();
  } else {
    wheelPosition += remaining * (1 - Math.exp(-dt * wheelEasing));
  }
  window.scrollTo({ top: wheelPosition, behavior: "instant" });
}

function updateWheelPacing() {
  cancelWheel();
  precisionUntil = 0;
  if (reduced.matches) window.removeEventListener("wheel", paceWheel);
  else window.addEventListener("wheel", paceWheel, { passive: false });
}

reduced.addEventListener("change", updateWheelPacing);
for (const event of ["pointerdown", "touchstart", "keydown", "hashchange", "popstate", "resize", "blur"]) {
  window.addEventListener(event, cancelWheel, { passive: true });
}
updateWheelPacing();

export const pointer = {
  x: innerWidth / 2,
  y: innerHeight / 2,
  u: 0.5,
  v: 0.5,
  inside: false,
};
const callbacks = [];
export function onFrame(callback) {
  callbacks.push(callback);
}
function center() {
  Object.assign(pointer, {
    x: innerWidth / 2,
    y: innerHeight / 2,
    u: 0.5,
    v: 0.5,
    inside: false,
  });
}
window.addEventListener(
  "pointermove",
  (e) => {
    Object.assign(pointer, {
      x: e.clientX,
      y: e.clientY,
      u: e.clientX / innerWidth,
      v: e.clientY / innerHeight,
      inside: e.pointerType !== "touch",
    });
  },
  { passive: true },
);
document.documentElement.addEventListener("pointerleave", center);
window.addEventListener("blur", center);
let frameId = 0,
  previous = 0,
  lastY = scrollY,
  activity = 0;
function tick(now) {
  frameId = 0;
  if (document.hidden) return;
  const dt = Math.min(0.08, Math.max(0.001, (now - previous) / 1000));
  advanceWheel(dt);
  const y = scrollY;
  const target = reduced.matches
    ? 0
    : Math.min(1, Math.abs(y - lastY) / dt / 930);
  activity +=
    (target - activity) * (1 - Math.exp(-dt * (target > activity ? 40 : 6)));
  const state = {
    now,
    dt,
    y,
    activity,
    changed: y !== lastY,
    reduced: reduced.matches,
    pointer,
  };
  previous = now;
  lastY = y;
  for (const callback of callbacks) callback(state);
  frameId = requestAnimationFrame(tick);
}
export function startFrames() {
  if (!frameId) frameId = requestAnimationFrame(tick);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    center();
    cancelWheel();
    cancelAnimationFrame(frameId);
    frameId = 0;
  } else {
    previous = performance.now();
    startFrames();
  }
});
