import { onFrame, reduced } from "./frames.js";

const curtain = document.createElement("canvas");
curtain.id = "curtain";
curtain.hidden = true;
curtain.setAttribute("aria-hidden", "true");
document.body.append(curtain);
const ctx = curtain.getContext("2d");
let transition = null,
  baseWidth = 0,
  baseHeight = 0;
function setupCanvas() {
  if (baseWidth === innerWidth && baseHeight === innerHeight) return;
  baseWidth = innerWidth;
  baseHeight = innerHeight;
  curtain.width = Math.round(innerWidth * 0.75);
  curtain.height = Math.round(innerHeight * 0.75);
}
function draw(p, x, y) {
  setupCanvas();
  const w = curtain.width,
    h = curtain.height,
    cx = w * x,
    cy = h * y;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle =
    document.documentElement.dataset.theme === "dark" ? "#191a1d" : "#eeede8";
  if (p >= 0.999) {
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
  const band = Math.min(160, reach * 0.3),
    radius = p * (reach + band),
    cell = 4;
  // Fill the solid centre once. Only the dotted edge needs individual circles.
  const core = Math.max(0, radius - band);
  ctx.beginPath();
  ctx.arc(cx, cy, core, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  for (
    let py = Math.max(0, Math.floor((cy - radius) / cell) * cell);
    py < h && py <= cy + radius;
    py += cell
  ) {
    const outer = Math.sqrt(Math.max(0, radius ** 2 - (py - cy) ** 2));
    const inner = Math.sqrt(
      Math.max(0, Math.max(0, core - cell) ** 2 - (py - cy) ** 2),
    );
    for (
      let px = Math.max(0, Math.floor((cx - outer) / cell) * cell);
      px <= Math.min(w, cx + outer);
      px += cell
    ) {
      if (inner > 0 && Math.abs(px - cx) < inner) {
        px = Math.ceil((cx + inner) / cell) * cell - cell;
        continue;
      }
      const edge = Math.max(
        0,
        Math.min(1, (radius - Math.hypot(px - cx, py - cy)) / band),
      );
      const r = edge * cell * 0.81;
      if (r > 0.03) {
        ctx.moveTo(px + r, py);
        ctx.arc(px, py, r, 0, Math.PI * 2);
      }
    }
  }
  ctx.fill();
}
function attach() {
  const parent = document.querySelector("dialog[open]") || document.body;
  if (curtain.parentNode !== parent) parent.append(curtain);
}
export function wipe(action, { origin = [0.5, 0.5] } = {}) {
  if (reduced.matches) {
    transition = null;
    curtain.hidden = true;
    action?.();
    return;
  }
  transition = {
    time: performance.now(),
    origin,
    action,
    done: false,
  };
  attach();
  curtain.hidden = false;
  draw(0, ...origin);
}
onFrame(({ now }) => {
  if (!transition) return;
  const tr = transition,
    t = now - tr.time,
    cover = 240;
  if (!tr.done && t >= cover) {
    tr.done = true;
    tr.action?.();
    if (tr !== transition) return;
    attach();
  }
  const fade = 520;
  if (t > cover + fade) {
    curtain.hidden = true;
    transition = null;
    document.body.append(curtain);
    return;
  }
  const p =
    t < cover
      ? 1 - (1 - t / cover) ** 2
      : 1 - Math.min(1, (t - cover) / fade) ** 0.86;
  draw(p, ...tr.origin);
});

const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/<>";
const decoding = new Map();
let ready = false,
  lastTick = 0;
export function decode(node, delay = 0) {
  if (!node || reduced.matches || !ready || decoding.has(node)) return;
  const text = node.textContent;
  if (!text.trim()) return;
  const layout = document.createElement("span"),
    ink = document.createElement("span");
  layout.className = "typeset";
  layout.textContent = text;
  layout.setAttribute("aria-hidden", "true");
  ink.className = "decode-ink";
  ink.setAttribute("aria-hidden", "true");
  node.classList.add("decode-wrap");
  node.setAttribute("aria-label", text);
  node.replaceChildren(layout, ink);
  decoding.set(node, {
    text,
    ink,
    at: performance.now() + delay,
    duration: Math.min(2400, 680 + text.length * 36),
  });
}
onFrame(({ now }) => {
  if (!decoding.size || now - lastTick < 58) return;
  lastTick = now;
  for (const [node, s] of decoding) {
    const progress = (now - s.at) / s.duration;
    if (progress >= 1 || reduced.matches || !node.isConnected) {
      node.textContent = s.text;
      node.classList.remove("decode-wrap");
      node.removeAttribute("aria-label");
      decoding.delete(node);
      continue;
    }
    if (progress < 0) continue;
    const fixed = Math.floor(progress * s.text.length),
      end = Math.min(s.text.length, fixed + 3);
    const noise = document.createElement("em");
    noise.textContent = [...s.text.slice(fixed, end)]
      .map((c) =>
        c === " "
          ? " "
          : characters[Math.floor(Math.random() * characters.length)],
      )
      .join("");
    s.ink.replaceChildren(
      document.createTextNode(s.text.slice(0, fixed)),
      noise,
    );
  }
});
export function revealText() {
  ready = true;
  const startObserving = () => {
    const seen = new Set();
    const observe = new IntersectionObserver((entries) => {
      for (const e of entries)
        if (e.isIntersecting && !seen.has(e.target)) {
          seen.add(e.target);
          const heading = e.target.closest("h1");
          const line = heading ? [...heading.children].indexOf(e.target) : -1;
          const footerHeading = e.target.closest(".contact h2");
          const footerLine = footerHeading ? [...footerHeading.children].indexOf(e.target) : -1;
          const delay = line >= 0 ? [120, 320, 520][line] : footerLine >= 0 ? [90, 290][footerLine] : 60;
          decode(e.target, delay);
          observe.unobserve(e.target);
        }
    });
    document
      .querySelectorAll("[data-decode]")
      .forEach((el) => observe.observe(el));
  };
  const loader = document.getElementById("portfolio-loader");
  if (!loader || loader.dataset.phase !== "loading" || reduced.matches) {
    startObserving();
    return;
  }
  const wait = new MutationObserver(() => {
    if (loader.dataset.phase !== "loading") {
      wait.disconnect();
      startObserving();
    }
  });
  wait.observe(loader, { attributes: true, attributeFilter: ["data-phase"] });
}
