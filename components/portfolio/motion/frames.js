export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const wheelScale = 0.9;
const wheelNotchMin = 40;
const root = document.documentElement;
let wheelTarget = null;

function cancelWheel() {
  wheelTarget = null;
}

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
    Math.abs(deltaY) < wheelNotchMin ||
    Math.abs(deltaY) <= Math.abs(deltaX) ||
    root.classList.contains("scroll-locked")
  ) {
    cancelWheel();
    return;
  }

  event.preventDefault();
  const y = scrollY;
  const pending = wheelTarget ?? y;
  const start = deltaY * (pending - y) < 0 ? y : pending;
  const max = Math.max(0, root.scrollHeight - innerHeight);
  wheelTarget = Math.max(0, Math.min(max, start + deltaY * wheelScale));
  window.scrollTo({ top: wheelTarget, behavior: "smooth" });
}

function updateWheelPacing() {
  if (reduced.matches && wheelTarget !== null) {
    window.scrollTo({ top: scrollY, behavior: "instant" });
  }
  cancelWheel();
  if (reduced.matches) window.removeEventListener("wheel", paceWheel);
  else window.addEventListener("wheel", paceWheel, { passive: false });
}

reduced.addEventListener("change", updateWheelPacing);
document.addEventListener("scrollend", cancelWheel);
window.addEventListener("pointerdown", cancelWheel, { passive: true });
window.addEventListener("keydown", cancelWheel, { passive: true });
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
    cancelWheel();
    cancelAnimationFrame(frameId);
    frameId = 0;
  } else {
    previous = performance.now();
    startFrames();
  }
});
