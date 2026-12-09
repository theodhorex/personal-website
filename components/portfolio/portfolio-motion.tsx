"use client";

import { useEffect } from "react";

let startupPromise: Promise<void> | null = null;
let startupFinished = false;

function getStartupPromise() {
  if (!startupPromise) {
    startupPromise = import("./motion/start.js")
      .then(async ({ startPortfolio }) => {
        await Promise.all([startPortfolio(), document.fonts.ready]);
      })
      .catch((error) => {
        console.error("The portfolio animation could not start.", error);
      })
      .finally(() => {
        startupFinished = true;
      });
  }
  return startupPromise;
}

function startTwinkleDots(canvas: HTMLCanvasElement | null) {
  const ctx = canvas?.getContext("2d", { alpha: false });
  if (!canvas || !ctx) return () => {};

  const step = 16;
  const palette = Array.from({ length: 32 }, (_, i) => {
    const level = i / 31;
    const red = Math.round(25 + level * level * 195);
    const green = Math.round(33 + level * 52 + level * level * 145);
    const blue = Math.round(62 + level * 115 + Math.pow(level, 4) * 78);
    const alpha = (0.55 + 0.45 * level).toFixed(2);
    return `rgba(${red},${green},${blue},${alpha})`;
  });
  const sparklePalette = Array.from({ length: 32 }, (_, i) => {
    const level = i / 31;
    const red = Math.round(25 + level * level * 195);
    const green = Math.round(33 + level * 52 + level * level * 145);
    const blue = Math.round(62 + level * 115 + Math.pow(level, 4) * 78);
    return `rgba(${red},${green},${blue},${(0.32 * level).toFixed(2)})`;
  });

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let active = true;
  let lastDraw = 0;
  let grid: { x: number; y: number; s1: number; s2: number; fade: number }[] = [];

  function cellSeed(col: number, row: number) {
    const h = Math.imul(col + 17, 73856093) ^ Math.imul(row + 31, 19349663);
    return ((h >>> 0) % 10000) / 10000;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas!.width = Math.max(1, Math.round(width * dpr));
    canvas!.height = Math.max(1, Math.round(height * dpr));
    const cols = Math.ceil(width / step) + 1;
    const rows = Math.ceil(height / step) + 1;
    const ox = ((width - (cols - 1) * step) * 0.5) % step;
    const oy = ((height - (rows - 1) * step) * 0.5) % step;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxDist = Math.hypot(cx, cy) || 1;
    grid = [];
    for (let r = 0; r < rows; r++) {
      const y = oy + r * step;
      for (let c = 0; c < cols; c++) {
        const x = ox + c * step;
        const fade = 1 - 0.35 * Math.min(1, Math.hypot(x - cx, y - cy) / maxDist);
        grid.push({
          x,
          y,
          s1: cellSeed(c, r),
          s2: cellSeed(c + 101, r + 59),
          fade,
        });
      }
    }
  }

  function draw(now: number) {
    if (!active) return;
    rafId = requestAnimationFrame(draw);
    if (now - lastDraw < 32) return;
    lastDraw = now;
    if (width !== window.innerWidth || height !== window.innerHeight) resize();

    const t = now * 0.001;
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.fillStyle = "#1f2121";
    ctx!.fillRect(0, 0, width, height);

    for (let i = 0; i < grid.length; i++) {
      const cell = grid[i];
      const wave = 0.5 + 0.5 * Math.sin(t * (1.2 + cell.s1 * 2.4) + cell.s2 * 6.283);
      const sparkle =
        cell.s1 > 0.78
          ? Math.pow(Math.max(0, Math.sin(t * (1.9 + cell.s2 * 2.2) + cell.s1 * 18)), 8)
          : 0;
      const level = Math.min(1, (0.14 + 0.44 * wave + 0.85 * sparkle) * cell.fade);
      const idx = Math.min(31, Math.round(level * 31));

      ctx!.fillStyle = palette[idx];
      ctx!.fillRect(cell.x - 1, cell.y - 1, 2, 2);
      if (level > 0.45) {
        ctx!.fillStyle = sparklePalette[idx];
        ctx!.fillRect(cell.x - 2, cell.y - 0.5, 4, 1);
        ctx!.fillRect(cell.x - 0.5, cell.y - 2, 1, 4);
      }
    }
  }

  resize();
  rafId = requestAnimationFrame(draw);
  return () => {
    active = false;
    cancelAnimationFrame(rafId);
  };
}

export function PortfolioMotion() {
  useEffect(() => {
    const loader = document.getElementById("portfolio-loader");
    const track = loader?.querySelector("[role=progressbar]");
    const dotsCanvas =
      loader?.querySelector<HTMLCanvasElement>(".loader-dots") ?? null;
    const skipDelay =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      location.hash.startsWith("#work/");

    void getStartupPromise();

    if (!loader || loader.dataset.phase === "complete") return;

    if (skipDelay) {
      loader.style.setProperty("--load-progress", "1");
      track?.setAttribute("aria-valuenow", "100");
      loader.dataset.phase = "complete";
      return;
    }

    const stopDots = startTwinkleDots(dotsCanvas);
    let timedOut = false;
    let progress = 0.14;
    let finishedAt: number | null = null;
    let rafId = 0;
    let fadeStopTimer: ReturnType<typeof setTimeout> | undefined;
    const startTime = performance.now();
    const minimumShowMs = 880;

    const setProgress = (value: number) => {
      const clamped = Math.max(0.14, Math.min(1, value));
      loader.style.setProperty("--load-progress", clamped.toFixed(4));
      track?.setAttribute("aria-valuenow", String(Math.round(clamped * 100)));
    };

    const failsafe = setTimeout(() => {
      timedOut = true;
    }, 2300);

    function stepLoader(now: number) {
      const elapsed = now - startTime;
      const ready = startupFinished || timedOut;
      if (!ready || elapsed < minimumShowMs) {
        const cap = ready ? 0.86 : 0.78;
        progress = Math.max(
          progress,
          0.14 + (cap - 0.14) * (1 - Math.exp(-elapsed / 380)),
        );
        setProgress(progress);
        rafId = requestAnimationFrame(stepLoader);
        return;
      }
      if (finishedAt === null) finishedAt = now;
      const finishElapsed = now - finishedAt;
      const t = Math.min(1, finishElapsed / 240);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(progress + (1 - progress) * eased);
      if (finishElapsed < 330) {
        rafId = requestAnimationFrame(stepLoader);
        return;
      }
      setProgress(1);
      loader!.dataset.phase = "complete";
      fadeStopTimer = setTimeout(stopDots, 420);
    }

    rafId = requestAnimationFrame(stepLoader);

    return () => {
      clearTimeout(failsafe);
      clearTimeout(fadeStopTimer);
      cancelAnimationFrame(rafId);
      stopDots();
    };
  }, []);

  return null;
}
