import skyUrl from "../assets/sky.webp";
import { onFrame } from "./frames.js";
import { createSkyFlow } from "./fluid-sky.js";
import { createLetterWake } from "./fallback-letter-wake.js";

const plateWidth = 384;
const plateHeight = 240;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// The sky has soft edges, so a small source and a smoothly upscaled canvas
// preserve its shape without doing a full-screen pixel loop on the CPU.
export function initFallbackSky(hero, contact) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;
  canvas.className = "fallback-sky";
  canvas.setAttribute("aria-hidden", "true");

  const image = new Image();
  const flow = createSkyFlow();
  const letterWake = createLetterWake(flow);
  const heroWord = hero.querySelector(".sculpture");
  const contactWord = contact.querySelector(".footer-sculpture");
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
  });
  observer.observe(hero);
  observer.observe(contact);
  const dialog = document.querySelector("#project");
  let plate, pixels, sway, roll, section;
  let previous = null, time = 0;

  image.onload = () => {
    const atlas = document.createElement("canvas");
    atlas.width = plateWidth;
    atlas.height = plateHeight;
    const read = atlas.getContext("2d", { willReadFrequently: true });
    if (!read) return;
    read.drawImage(image, 0, 0, plateWidth, plateHeight);
    plate = read.getImageData(0, 0, plateWidth, plateHeight).data;
  };
  image.src = skyUrl;

  onFrame(({ now, pointer, reduced }) => {
    if (!plate) return;
    const active = visible.has(hero) ? hero : visible.has(contact) ? contact : null;
    if (!active || reduced || dialog?.open) {
      if (section) {
        canvas.hidden = true;
        letterWake.clear();
        flow.reset();
        section = previous = null;
      }
      return;
    }
    if (active !== section) {
      flow.reset();
      section = active;
      section.prepend(canvas);
      canvas.hidden = false;
      previous = null;
    }
    if (previous !== null && now - previous < 1000 / 24) return;
    const dt = previous === null ? 0 : Math.min(.08, (now - previous) / 1000);
    previous = now;
    time += dt;
    const rect = section.getBoundingClientRect();
    const scale = Math.min(1, 256 / Math.max(rect.width, rect.height, 1));
    const w = Math.max(1, Math.round(rect.width * scale));
    const h = Math.max(1, Math.round(rect.height * scale));
    if (!pixels || canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      pixels = ctx.createImageData(w, h);
      sway = new Float32Array(w);
      roll = new Float32Array(w);
    }

    flow.update(pointer, rect, dt, false);
    letterWake.update(active === hero ? heroWord : contactWord, rect);
    const cover = Math.min(plateWidth / w, plateHeight / h) * .90;
    const left = (plateWidth - cover * w) * .5;
    const top = (plateHeight - cover * h) * .5;
    const edge = Math.min(w, h);
    const displacement = .22 / 127 * edge;
    const dark = document.documentElement.dataset.theme === "dark";
    const output = pixels.data;
    for (let x = 0; x < w; x++) {
      sway[x] = Math.sin((x / w) * 6.4 - time * .30);
      roll[x] = Math.sin((x / w) * 4.2 + time * .26);
    }
    for (let y = 0; y < h; y++) {
      const v = (y + .5) / h;
      // The flow texture starts at the bottom; canvas pixels start at the top.
      const fy = (1 - v) * (flow.height - 1);
      const row = Math.floor(fy);
      const yWeight = fy - row;
      const ribbon = Math.sin(v * 5.7 + time * .34);
      const fold = Math.cos(v * 4.3 - time * .22);
      for (let x = 0; x < w; x++) {
        const fx = (x + .5) / w * (flow.width - 1);
        const col = Math.floor(fx);
        const xWeight = fx - col;
        const a = 4 * (row * flow.width + col);
        const b = a + flow.width * 4;
        const field = flow.data;
        const upperX = field[a] + xWeight * (field[a + 4] - field[a]);
        const lowerX = field[b] + xWeight * (field[b + 4] - field[b]);
        const upperY = field[a + 1] + xWeight * (field[a + 5] - field[a + 1]);
        const lowerY = field[b + 1] + xWeight * (field[b + 5] - field[b + 1]);
        const dx = upperX + yWeight * (lowerX - upperX) - 128;
        const dy = upperY + yWeight * (lowerY - upperY) - 128;
        const u = x + edge * (.042 * ribbon + .027 * fold * sway[x]) - dx * displacement;
        const t = y + edge * (.042 * roll[x] + .024 * ribbon * sway[x]) + dy * displacement;
        const px = clamp(Math.floor(left + u * cover), 0, plateWidth - 1);
        const py = clamp(Math.floor(top + t * cover), 0, plateHeight - 1);
        const src = 4 * (py * plateWidth + px);
        const dst = 4 * (y * w + x);
        // A little reflected light keeps the wake visible over open blue sky.
        const shine = clamp((dx * .45 + dy * .35), -18, 22);
        if (dark) {
          const cloud = (plate[src] - 186) / 69;
          output[dst] = 6 + cloud * 15 + shine * .33;
          output[dst + 1] = 10 + cloud * 18 + shine * .41;
          output[dst + 2] = 43 + cloud * 35 + shine * .77;
        } else {
          output[dst] = plate[src] + shine;
          output[dst + 1] = plate[src + 1] + shine * .65;
          output[dst + 2] = plate[src + 2] + shine * .42;
        }
        output[dst + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
}
