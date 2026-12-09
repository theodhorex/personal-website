import { onFrame } from "./frames.js";
import skyUrl from "../assets/sky.webp";
import "./paper.css";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const atlasWidth = 256,
  atlasHeight = 160;
const flowColumns = 48,
  flowRows = 28;

function loadClouds(onLoad) {
  const image = new Image();
  image.onload = () => {
    const atlas = document.createElement("canvas");
    atlas.width = atlasWidth;
    atlas.height = atlasHeight;
    const ctx = atlas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, atlasWidth, atlasHeight);
    const { data } = ctx.getImageData(0, 0, atlasWidth, atlasHeight);
    const tone = new Uint8Array(atlasWidth * atlasHeight);
    for (let i = 0; i < tone.length; i++) {
      // The sky plate goes from blue air to pale, cream-colored clouds.
      const density = clamp((data[i * 4] - 192) / 63, 0, 1);
      tone[i] = Math.round(255 * density * density * (3 - 2 * density));
    }
    onLoad(tone);
  };
  image.src = skyUrl;
}

function createWake() {
  const size = flowColumns * flowRows;
  const x = new Float32Array(size),
    y = new Float32Array(size);
  const nextX = new Float32Array(size),
    nextY = new Float32Array(size);
  let lastX = null,
    lastY = null;
  return {
    x,
    y,
    reset() {
      x.fill(0);
      y.fill(0);
      lastX = lastY = null;
    },
    update(pointer, dt) {
      const px = pointer.u * (flowColumns - 1),
        py = pointer.v * (flowRows - 1);
      const dx =
        pointer.inside && lastX !== null ? clamp(px - lastX, -5, 5) : 0;
      const dy =
        pointer.inside && lastY !== null ? clamp(py - lastY, -5, 5) : 0;
      lastX = pointer.inside ? px : null;
      lastY = pointer.inside ? py : null;
      const decay = Math.exp(-2.8 * dt);
      // Backtrace each cell through the previous velocity field. Bilinear sampling
      // softens the wake left by a moving pointer.
      for (let row = 1; row < flowRows - 1; row++) {
        for (let col = 1; col < flowColumns - 1; col++) {
          const i = row * flowColumns + col;
          const sourceX = clamp(col - x[i] * dt * 5, 0, flowColumns - 1);
          const sourceY = clamp(row - y[i] * dt * 5, 0, flowRows - 1);
          const l = Math.floor(sourceX),
            t = Math.floor(sourceY);
          const base = t * flowColumns + l;
          const right = t * flowColumns + Math.min(l + 1, flowColumns - 1);
          const bottom =
            Math.min(t + 1, flowRows - 1) * flowColumns - t * flowColumns;
          const u = sourceX - l,
            v = sourceY - t;
          const weight = pointer.inside
            ? Math.max(0, 1 - ((px - col) ** 2 + (py - row) ** 2) / 23) ** 2
            : 0;
          nextX[i] =
            decay *
              ((1 - v) * (x[base] * (1 - u) + x[right] * u) +
                v * (x[base + bottom] * (1 - u) + x[right + bottom] * u)) +
            dx * weight;
          nextY[i] =
            decay *
              ((1 - v) * (y[base] * (1 - u) + y[right] * u) +
                v * (y[base + bottom] * (1 - u) + y[right + bottom] * u)) +
            dy * weight;
        }
      }
      x.set(nextX);
      y.set(nextY);
    },
  };
}

export function initPaper() {
  const profile = document.querySelector("#profil"),
    works = document.querySelector("#karya");
  if (!profile || !works || profile.nextElementSibling !== works) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const paper = document.createElement("div");
  paper.className = "gallery-paper";
  canvas.className = "gallery-raster";
  canvas.setAttribute("aria-hidden", "true");
  profile.before(paper);
  paper.append(canvas, profile, works);

  let top = 0,
    height = 0,
    cssHeight = 0;
  let pixels,
    cloud,
    last = -Infinity,
    lastScroll = null,
    lastTheme,
    lastReduced,
    visible = false;
  let drift = 0;
  const wake = createWake();
  function resize() {
    const rect = paper.getBoundingClientRect();
    top = rect.top + scrollY;
    height = rect.height;
    cssHeight = canvas.clientHeight;
    const scale = Math.min(1 / 5, 280 / Math.max(1, rect.width));
    const w = Math.max(1, Math.ceil(rect.width * scale)),
      h = Math.max(1, Math.ceil(cssHeight * scale));
    if (canvas.width !== w || canvas.height !== h || !pixels) {
      canvas.width = w;
      canvas.height = h;
      pixels = ctx.createImageData(w, h);
    }
    last = -Infinity;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(paper);
  observer.observe(document.body);
  resize();
  loadClouds((tone) => {
    cloud = tone;
    paper.classList.add("has-raster");
  });
  const dialog = document.querySelector("#project");
  onFrame(({ now, y, pointer, reduced }) => {
    const offset = y - top;
    if (!cloud || offset < -cssHeight || offset > height || dialog?.open) {
      if (visible) wake.reset();
      visible = false;
      return;
    }
    const dark = document.documentElement.dataset.theme === "dark";
    if (visible && now - last < 1000 / 24) return;
    if (
      visible &&
      reduced &&
      lastReduced &&
      lastTheme === dark &&
      y === lastScroll &&
      Number.isFinite(last)
    )
      return;
    const dt = visible ? Math.min(0.08, (now - last) / 1000) : 0;
    visible = true;
    last = now;
    lastTheme = dark;
    lastScroll = y;
    lastReduced = reduced;
    if (!reduced) {
      drift += dt;
      wake.update(pointer, dt);
    }
    const phase = reduced ? 0 : drift;
    const parallax = reduced ? 0 : offset / Math.max(1, height);
    const xShift = Math.sin(phase * 0.065 + parallax * 5) * 0.09;
    const yShift = Math.sin(phase * 0.085 + parallax * 3) * 0.055;
    const warmX = 0.48 + 0.33 * Math.sin(phase * 0.085 + parallax * 7);
    const warmY = 0.44 + 0.29 * Math.cos(phase * 0.095 + parallax * 11);
    const w = canvas.width,
      h = canvas.height,
      data = pixels.data;
    const pigment = dark ? [76, 114, 212] : [114, 163, 212];
    const aspect = canvas.clientWidth / Math.max(1, cssHeight);
    const regionY =
      Math.max(-offset, 0) + Math.min(0, height - cssHeight - offset);
    // The CSS dot mask stays locked to the screen when a partial section is visible.
    canvas.style.setProperty("--raster-phase", (-regionY % 4) + "px");
    for (let row = 0; row < h; row++) {
      const v = (row + 0.5) / h;
      const fy = v * (flowRows - 1),
        y0 = Math.floor(fy),
        ty = fy - y0;
      for (let col = 0; col < w; col++) {
        const u = (col + 0.5) / w;
        const fx = u * (flowColumns - 1),
          x0 = Math.floor(fx),
          tx = fx - x0;
        const i = y0 * flowColumns + x0;
        const a = (1 - tx) * (1 - ty),
          b = tx * (1 - ty),
          c = (1 - tx) * ty,
          d = tx * ty;
        const vx = reduced
          ? 0
          : a * wake.x[i] +
            b * wake.x[i + 1] +
            c * wake.x[i + flowColumns] +
            d * wake.x[i + flowColumns + 1];
        const vy = reduced
          ? 0
          : a * wake.y[i] +
            b * wake.y[i + 1] +
            c * wake.y[i + flowColumns] +
            d * wake.y[i + flowColumns + 1];
        const displacedU = u - vx * 0.022,
          displacedV = v - vy * 0.035;
        const sx = clamp(
          Math.floor(
            (0.5 +
              (displacedU - 0.5) * Math.min(0.78, aspect * 0.55) +
              xShift) *
              atlasWidth,
          ),
          0,
          atlasWidth - 1,
        );
        const sy = clamp(
          Math.floor(
            (0.5 + (displacedV - 0.5) * Math.min(0.82, 1.2 / aspect) + yShift) *
              atlasHeight,
          ),
          0,
          atlasHeight - 1,
        );
        const density = cloud[sy * atlasWidth + sx] / 255;
        const spot = Math.max(
          0,
          1 -
            ((displacedU - warmX) * aspect) ** 2 / 0.031 -
            (displacedV - warmY) ** 2 / 0.018,
        );
        const warmth = spot * spot * density;
        const k = (row * w + col) * 4;
        data[k] = pigment[0] + warmth * 100;
        data[k + 1] = pigment[1] - warmth * 14;
        data[k + 2] = pigment[2] - warmth * 92;
        data[k + 3] =
          (dark ? 145 : 175) * density + Math.min(30, Math.hypot(vx, vy) * 5);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
}
