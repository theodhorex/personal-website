export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const wheelScale = 0.9;
let wheelRemainder = 0;

function paceWheel(event) {
  const mode = event.deltaMode;
  const { deltaX, deltaY } = event;
  if (
    !event.cancelable ||
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    mode !== WheelEvent.DOM_DELTA_PIXEL ||
    Math.abs(deltaY) <= Math.abs(deltaX) ||
    document.documentElement.classList.contains("scroll-locked")
  ) {
    wheelRemainder = 0;
    return;
  }

  event.preventDefault();
  // Retain fractions from high-resolution wheels and trackpads.
  const distance = deltaY * wheelScale + wheelRemainder;
  const pixels = Math.trunc(distance);
  wheelRemainder = distance - pixels;
  if (pixels) window.scrollBy({ top: pixels, behavior: "instant" });
}

function updateWheelPacing() {
  wheelRemainder = 0;
  if (reduced.matches) window.removeEventListener("wheel", paceWheel);
  else window.addEventListener("wheel", paceWheel, { passive: false });
}

reduced.addEventListener("change", updateWheelPacing);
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
  const y = scrollY,
    dt = Math.min(0.08, Math.max(0.001, (now - previous) / 1000));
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
    cancelAnimationFrame(frameId);
    frameId = 0;
  } else {
    previous = performance.now();
    startFrames();
  }
});
