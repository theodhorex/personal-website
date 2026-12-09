import Lenis from "lenis";
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let multiTouch = false;
export const scrollEngine = new Lenis({
  autoRaf: false,
  smoothWheel: !reduced.matches,
  wheelMultiplier: 0.7,
  lerp: 0.075,
  syncTouch: !reduced.matches,
  touchMultiplier: 0.9,
  syncTouchLerp: 0.09,
  touchInertiaExponent: 1.35,
  virtualScroll({ event }) {
    if (!event.touches) return true;
    // Leave pinch and zoomed-page panning to the browser until the next gesture.
    if (event.type === "touchstart") multiTouch = event.touches.length > 1;
    return !multiTouch && !(window.visualViewport?.scale > 1);
  },
  anchors: false,
});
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
  scrollEngine.raf(now);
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
reduced.addEventListener("change", () => {
  scrollEngine.options.smoothWheel = !reduced.matches;
  scrollEngine.options.syncTouch = !reduced.matches;
  if (reduced.matches && scrollEngine.isScrolling === "smooth") {
    scrollEngine.reset();
  }
});
