import Lenis from "lenis";

export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let scrollEngine;

function configureScroll() {
  scrollEngine?.destroy();
  scrollEngine = undefined;
  if (reduced.matches) return;

  scrollEngine = new Lenis({
    duration: 1.2,
    smoothWheel: true,
    syncTouch: false,
    prevent: (node) => node.matches("dialog, textarea, select, input, [contenteditable], [data-native-scroll]"),
    virtualScroll: ({ event }) => !event.defaultPrevented && !event.metaKey && !event.shiftKey,
  });
  if (document.documentElement.classList.contains("scroll-locked")) scrollEngine.stop();
}

export function setScrollLocked(locked) {
  document.documentElement.classList.toggle("scroll-locked", locked);
  if (locked) scrollEngine?.stop();
  else scrollEngine?.start();
}

function cancelWheel() {
  if (scrollEngine?.isScrolling === "smooth") {
    scrollEngine.scrollTo(scrollY, { immediate: true });
  }
}

reduced.addEventListener("change", configureScroll);
for (const event of ["pointerdown", "keydown", "hashchange", "popstate", "resize", "blur"]) {
  window.addEventListener(event, cancelWheel, { passive: true });
}
configureScroll();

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
  scrollEngine?.raf(now);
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
