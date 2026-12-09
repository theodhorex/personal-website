import { onFrame } from "./frames.js";
import { initPaper } from "./paper.js";

const clamp = (value) => Math.max(0, Math.min(1, value));
function ramp(value, start, end) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

// Map the image to the DOM cover, then narrow its sampled area near both ends.
// Sampling horizontal strips keeps the canvas in the same layout as the link.
function paintImage(ctx, image, width, height, curl, rect, resolution) {
  const scale = Math.max(
    width / image.naturalWidth,
    height / image.naturalHeight,
  );
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const left = (image.naturalWidth - sourceWidth) / 2;
  const top = (image.naturalHeight - sourceHeight) / 2;
  if (curl < 0.015) {
    ctx.drawImage(
      image,
      left,
      top,
      sourceWidth,
      sourceHeight,
      0,
      0,
      width,
      height,
    );
    return;
  }
  const bands = 28;
  for (let i = 0; i < bands; i++) {
    const screenY = rect.top + ((i + 0.5) * rect.height) / bands;
    const row = clamp(screenY / innerHeight) * 2 - 1;
    const compression = 0.06 * curl * (1 - Math.sqrt(1 - row * row));
    const inset =
      (((innerWidth / 2 - rect.left) * resolution) / scale) * compression;
    const sampleWidth = sourceWidth * (1 - compression);
    const y = Math.floor((height * i) / bands);
    const bandHeight = Math.floor((height * (i + 1)) / bands) - y;
    ctx.drawImage(
      image,
      Math.max(0, Math.min(image.naturalWidth - sampleWidth, left + inset)),
      top + y / scale,
      sampleWidth,
      bandHeight / scale,
      0,
      y,
      width,
      bandHeight,
    );
  }
}

function matrixMask(ctx, width, height, progress, resolution, rect) {
  const cx = width / 2,
    cy = height / 2;
  const cell = 18 * resolution;
  const band =
    (height / 2) *
    Math.max(0.08, Math.hypot(18 / innerWidth, 18 / innerHeight) * 18);
  // Anchor the cells to the viewport as their containing card scrolls.
  const firstX = cell / 2 - ((((rect.left * resolution) % cell) + cell) % cell);
  const firstY =
    cell / 2 -
    (((((rect.top - innerHeight) * resolution) % cell) + cell) % cell);
  const radius = (Math.hypot(cx, cy) + band) * progress;
  const solid = Math.max(0, radius - band);
  ctx.beginPath();
  if (solid > 0) ctx.arc(cx, cy, solid, 0, Math.PI * 2);
  for (let y = firstY; y < height + cell; y += cell) {
    const dy = y - cy;
    if (Math.abs(dy) > radius + cell) continue;
    const outer = Math.sqrt(Math.max(0, (radius + cell) ** 2 - dy * dy));
    const start = Math.max(0, Math.floor((cx - outer - firstX) / cell));
    const end = Math.min(
      Math.ceil(width / cell),
      Math.ceil((cx + outer - firstX) / cell),
    );
    for (let i = start; i < end; i++) {
      const x = firstX + i * cell;
      const distance = Math.hypot(x - cx, dy);
      if (distance < solid - cell) continue;
      const side = ramp(radius - distance, 0, band) * (cell + 0.6);
      if (side > 0.05) ctx.rect(x - side / 2, y - side / 2, side, side);
    }
  }
  ctx.clip();
}

function initGallery() {
  const surfaces = new Map();
  const active = new Set();
  const visibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const surface = surfaces.get(target);
      if (isIntersecting) {
        surface.entered = performance.now();
        surface.lastDraw = "";
        active.add(surface);
      } else {
        active.delete(surface);
        target.classList.remove("matrix-ready");
        surface.reveal = 0;
      }
    }
  });
  const resize = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const surface = surfaces.get(target);
      surface.width = contentRect.width;
      surface.height = contentRect.height;
      surface.lastDraw = "";
    }
  });
  const fineHover = matchMedia("(hover: hover)");
  for (const cover of document.querySelectorAll("#project-grid .cover")) {
    const original = cover.querySelector(".cover-image");
    const alternate = cover.querySelector(".cover-alt");
    if (!original || !alternate) continue;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) continue;
    canvas.className = "matrix-image";
    canvas.setAttribute("aria-hidden", "true");
    cover.append(canvas);
    const surface = {
      cover,
      canvas,
      ctx,
      original,
      alternate,
      reveal: 0,
      hovered: false,
      focused: false,
      width: 0,
      height: 0,
      entered: 0,
      lastDraw: "",
    };
    const card = cover.closest("a");
    card.addEventListener("pointerenter", (event) => {
      surface.hovered = fineHover.matches && event.pointerType !== "touch";
    });
    card.addEventListener("pointerleave", () => {
      surface.hovered = false;
    });
    card.addEventListener("focus", () => {
      surface.focused = card.matches(":focus-visible");
    });
    card.addEventListener("blur", () => {
      surface.focused = false;
    });
    surfaces.set(cover, surface);
    resize.observe(cover);
    visibility.observe(cover);
  }

  onFrame(({ now, dt, activity, reduced: motionOff }) => {
    for (const s of active) {
      const { canvas, ctx, cover, original, alternate } = s;
      if (motionOff) {
        cover.classList.remove("matrix-ready");
        s.lastDraw = "";
        continue;
      }
      if (!s.width || !s.height || !original.complete || !original.naturalWidth)
        continue;
      const hasAlternate = alternate.complete && alternate.naturalWidth > 0;
      const goal = hasAlternate && (s.hovered || s.focused) ? 1 : 0;
      const direction = Math.sign(goal - s.reveal);
      s.reveal = clamp(s.reveal + (direction * dt) / 0.42);
      const reveal = 0.5 - 0.5 * Math.cos(Math.PI * s.reveal);
      const polarity = 1 - ramp(now - s.entered, 0, 800);
      const curl = Math.round(activity * 40) / 40;
      const stamp = [
        s.reveal,
        Math.round(polarity * 100),
        curl,
        curl || (s.reveal > 0 && s.reveal < 1) ? scrollY : 0,
        s.width,
        s.height,
      ].join("/");
      if (s.lastDraw === stamp) continue;
      s.lastDraw = stamp;
      const resolution = Math.min(devicePixelRatio || 1, 1.5, 1280 / s.width);
      const w = Math.max(1, Math.round(s.width * resolution));
      const h = Math.max(1, Math.round(s.height * resolution));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      // At rest, leave the browser's own high-resolution images on display.
      const settled = s.reveal === goal && (goal === 0 || hasAlternate);
      if (settled && polarity < 0.001 && curl === 0) {
        cover.classList.remove("matrix-ready");
        continue;
      }
      const rect = cover.getBoundingClientRect();
      paintImage(
        ctx,
        s.reveal === 1 ? alternate : original,
        w,
        h,
        curl,
        rect,
        resolution,
      );
      if (s.reveal > 0 && s.reveal < 1 && hasAlternate) {
        ctx.save();
        matrixMask(ctx, w, h, reveal, resolution, rect);
        paintImage(ctx, alternate, w, h, curl, rect, resolution);
        ctx.restore();
      }
      canvas.style.filter =
        polarity > 0 ? "invert(" + polarity.toFixed(3) + ")" : "";
      cover.classList.add("matrix-ready");
    }
  });
}

const rays = Array.from({ length: 210 }, (_, index) => {
  const angle = (index * Math.PI * 2) / 210;
  const hash = (n) => (Math.sin((index + 1) * n) * 43758.5453) % 1;
  return {
    x: Math.cos(angle),
    y: Math.sin(angle),
    order: (index * 0.618033989) % 1,
    phase: Math.abs(hash(12.8)),
    spacing: 0.25 + Math.abs(hash(31.7)) * 1.5,
    hue: hash(9.1) * 45,
  };
});

const starParticles = Array.from({ length: 220 }, (_, index) => {
  const hash = (n) => Math.abs((Math.sin((index + 1) * n) * 43758.5453) % 1);
  return {
    angle: hash(19.3) * Math.PI * 2,
    phase: hash(12.8),
    speed: 0.42 + hash(31.7) * 0.68,
    size: 0.85 + hash(7.4) * 1.55,
    hue: 192 + hash(23.1) * 68,
    sat: hash(41.9) > 0.45 ? 78 : 22,
    twinkleOffset: hash(53.2) * Math.PI * 2,
    diamond: hash(67.1) > 0.76,
  };
});

function cursorPath() {
  return new Path2D(
    "M-.44 -.49 Q-.53 -.53 -.49 -.39 L-.20 .45 Q-.17 .55 -.12 .46 L.03 .14 L.44 .04 Q.54 .01 .45 -.05 Z",
  );
}
const arrow = cursorPath();

function drawRays(ctx, width, height, progress) {
  const unit = Math.min(width, height) / 2;
  const density = 0.18 + 0.82 * ramp(progress, 0, 1);
  const advance = 2 * progress * (0.7 + 2.9 * ramp(progress, 0, 1));
  const trail = 0.24 + 0.57 * progress;
  for (const ray of rays) {
    if (ray.order > density) continue;
    const reach = Math.min(
      width / (2 * Math.max(0.001, Math.abs(ray.x))),
      height / (2 * Math.max(0.001, Math.abs(ray.y))),
    );
    const period = ray.spacing * unit;
    const phase = (ray.phase + advance) % 1;
    const hue = 201 + ray.hue + Math.sin(advance + ray.phase * 4) * 22;
    for (let outer = phase * period; outer - period < reach; outer += period) {
      const inner = Math.max(0, outer - period * trail);
      if (outer < unit * 0.1) continue;
      const light = Math.min(1, outer / unit);
      ctx.fillStyle =
        "hsl(" + hue + " 100% " + (24 + 44 * light) + "% / " + light + ")";
      const near = inner * 0.0038,
        far = outer * 0.0038;
      ctx.beginPath();
      ctx.moveTo(ray.x * inner - ray.y * near, ray.y * inner + ray.x * near);
      ctx.lineTo(ray.x * outer - ray.y * far, ray.y * outer + ray.x * far);
      ctx.lineTo(ray.x * outer + ray.y * far, ray.y * outer - ray.x * far);
      ctx.lineTo(ray.x * inner + ray.y * near, ray.y * inner - ray.x * near);
      ctx.fill();
    }
  }
}

function drawSpaceBackdrop(ctx, width, height, progress) {
  const maxR = Math.hypot(width, height) * 0.62;
  const base = ctx.createRadialGradient(0, 0, 0, 0, 0, maxR);
  base.addColorStop(0, "#071029");
  base.addColorStop(0.45, "#030715");
  base.addColorStop(1, "#000105");
  ctx.fillStyle = base;
  ctx.fillRect(-width / 2, -height / 2, width, height);

  // Faint, drifting outer-space nebula wisps kept subtle behind the rays.
  const dim = Math.min(width, height);
  const wisps = [
    { a: progress * 1.1 + 0.4, d: 0.24, r: 0.58, c: "rgba(38, 96, 220, 0.20)" },
    { a: -progress * 0.8 + 2.6, d: 0.28, r: 0.54, c: "rgba(24, 168, 196, 0.15)" },
    { a: progress * 0.6 + 4.5, d: 0.22, r: 0.50, c: "rgba(112, 70, 214, 0.16)" },
  ];
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const w of wisps) {
    const wx = Math.cos(w.a) * dim * w.d;
    const wy = Math.sin(w.a) * dim * w.d;
    const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, dim * w.r);
    g.addColorStop(0, w.c);
    g.addColorStop(0.55, w.c.replace(/[\d.]+\)$/, "0.045)"));
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(wx, wy, dim * w.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStarParticles(ctx, width, height, progress, twinkleTime) {
  const reach = Math.hypot(width, height) * 0.58;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const star of starParticles) {
    const t = (star.phase + progress * star.speed * 2.2) % 1;
    const dist = Math.pow(t, 1.85) * reach;
    if (dist < 18) continue;
    const x = Math.cos(star.angle) * dist;
    const y = Math.sin(star.angle) * dist;
    if (Math.abs(x) > width * 0.53 || Math.abs(y) > height * 0.53) continue;

    const fade = Math.min(1, (dist - 18) / 55) * (1 - Math.max(0, t - 0.86) / 0.14);
    const twinkle = 0.62 + 0.38 * Math.sin(twinkleTime * 2.3 + star.twinkleOffset);
    const alpha = fade * twinkle * (0.45 + 0.45 * t);
    if (alpha <= 0.02) continue;

    const radius = star.size * (0.55 + 0.9 * t);
    ctx.fillStyle = `hsla(${star.hue.toFixed(0)} ${star.sat}% 86% / ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (star.diamond) {
      const arm = radius * 3.4;
      ctx.strokeStyle = `hsla(${star.hue.toFixed(0)} ${star.sat}% 92% / ${(alpha * 0.68).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.7, radius * 0.45);
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function paintTunnel(ctx, width, height, phase, expansion, twinkleTime) {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  // The tunnel is printed on the blue cursor. It stays inside the silhouette
  // as the cursor grows and rotates to surround the viewport.
  if (expansion < 0.999) {
    const size = 80 + expansion * Math.hypot(width, height) * 7;
    const rotation = ramp(expansion, 0, 0.42) * Math.PI * 2;
    ctx.save();
    ctx.rotate(-0.12);
    ctx.scale(size * (0.17 + 0.83 * Math.abs(Math.cos(rotation))), size);
    const shape = new Path2D();
    shape.addPath(arrow, ctx.getTransform());
    ctx.fillStyle = "#3282cf";
    ctx.fill(arrow);
    ctx.strokeStyle = "#8ac5f9";
    ctx.lineJoin = "round";
    ctx.lineWidth = 0.014;
    ctx.stroke(arrow);
    ctx.restore();
    const transform = ctx.getTransform();
    ctx.resetTransform();
    ctx.clip(shape);
    ctx.setTransform(transform);
    ctx.globalAlpha = ramp(expansion, 0.12, 0.83);
  }
  drawSpaceBackdrop(ctx, width, height, phase);
  drawStarParticles(ctx, width, height, phase, twinkleTime);
  drawRays(ctx, width, height, phase);
  ctx.restore();
}

function drawRings(ctx, width, height, phase) {
  const radius = Math.max(120, Math.min(width * 0.39, height * 0.22, 188));
  ctx.save();
  // A latitude enters at the north pole, travels around the sphere, then exits south.
  for (let ring = 0; ring < 6; ring++) {
    const distance = phase * 3.15 - ring / 6;
    if (distance <= 0 || (phase * 3.15 > 2 && distance >= 2)) continue;
    const latitude = (distance % 1) * 2 - 1;
    const rx = radius * Math.sqrt(Math.max(0, 1 - latitude * latitude));
    if (rx <= 0.5) continue;
    const ry = rx / 8.8;
    const cy = height / 2 + latitude * radius;
    const equatorWeight = 0.72 + 0.28 * (1 - Math.abs(latitude));
    const coreWidth = 6.8 * equatorWeight;

    ctx.beginPath();
    ctx.ellipse(width / 2, cy, rx, ry, 0, 0, Math.PI * 2);

    ctx.strokeStyle = "rgba(192, 254, 4, 0.22)";
    ctx.lineWidth = coreWidth * 2.3;
    ctx.stroke();

    ctx.strokeStyle = "#c0fe04";
    ctx.lineWidth = coreWidth;
    ctx.stroke();

    ctx.strokeStyle = "rgba(244, 255, 190, 0.78)";
    ctx.lineWidth = Math.max(1.8, coreWidth * 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

function chapterLine(line, row) {
  const group = document.createElement("span");
  group.setAttribute("aria-hidden", "true");
  Array.from(line).forEach((letter, i) => {
    const glyph = document.createElement("span");
    glyph.setAttribute("aria-hidden", "true");
    glyph.textContent = letter === " " ? "\u00a0" : letter;
    const jitter = Math.abs(Math.sin((i + 1) * letter.codePointAt(0)));
    glyph.style.animationDelay =
      100 * row + (200 * i) / Math.max(1, line.length - 1) + 90 * jitter + "ms";
    group.append(glyph);
  });
  return group;
}

function initTunnel() {
  const section = document.querySelector("#journey");
  if (!section) return;
  const pin = section.querySelector(".journey-pin");
  const canvas = section.querySelector("#tunnel");
  const title = section.querySelector(".journey-title");
  const notes = section.querySelector(".notes");
  notes.hidden = true;
  const ctx = canvas.getContext("2d");
  const root = document.documentElement;
  const chapters = [
    ["Start with", "the problem."],
    ["Sketch", "the system."],
    [],
    ["Ship it.", "Learn."],
  ];
  let lastStage = -1,
    lastOffset = null,
    lastTheme,
    lastReduced,
    lastTwinkle = -1;
  let top = 0,
    length = 1,
    width = 1,
    height = 1;
  function measure() {
    top = section.getBoundingClientRect().top + scrollY;
    width = pin.clientWidth;
    height = pin.clientHeight;
    length = section.offsetHeight;
    const resolution = Math.min(
      devicePixelRatio || 1,
      1.25,
      1750 / Math.max(1, width),
    );
    canvas.width = Math.max(1, Math.round(width * resolution));
    canvas.height = Math.max(1, Math.round(height * resolution));
    ctx?.setTransform(
      canvas.width / Math.max(1, width),
      0,
      0,
      canvas.height / Math.max(1, height),
      0,
      0,
    );
    lastOffset = null;
  }
  const observer = new ResizeObserver(measure);
  [document.body, section, pin].forEach((el) => observer.observe(el));
  measure();
  onFrame(({ now, y, reduced: motionOff }) => {
    const offset = y - top;
    const theme = root.dataset.theme;
    const scrollChanged =
      lastOffset !== offset ||
      lastTheme !== theme ||
      lastReduced !== motionOff;
    if (!height || !width || offset < -innerHeight || offset >= length) {
      root.classList.remove("in-journey");
      lastStage = -1;
      return;
    }
    if (!scrollChanged && (motionOff || now - lastTwinkle < 45)) return;
    lastOffset = offset;
    lastTheme = theme;
    lastReduced = motionOff;
    lastTwinkle = now;
    const stickyTravel = Math.max(1, length - height);
    // Fit the seven units of pinned animation into the available scroll distance.
    const screen = motionOff
      ? 1
      : Math.min(0, offset) / height +
        clamp(offset / stickyTravel) * 7 +
        Math.max(0, offset - stickyTravel) / height;
    const growth = ramp(screen, -0.5 + 120 / height, 0.5 + 120 / height);
    const shrink = ramp(screen, 6.5 - 120 / height, 7.5 - 120 / height);
    const expansion = growth * (1 - shrink);
    root.classList.toggle("in-journey", expansion > 0.63);
    pin.classList.toggle("expanded", expansion > 0.4);
    const stage = Math.max(0, Math.min(3, Math.floor(screen / 2)));
    if (lastStage !== stage) {
      title.replaceChildren(...chapters[stage].map(chapterLine));
      title.setAttribute("aria-label", chapters[stage].join(" "));
      title.hidden = stage === 2;
      notes.hidden = stage !== 2;
      lastStage = stage;
    }
    title.style.visibility = screen < -0.2 ? "hidden" : "";
    if (!ctx) return;
    paintTunnel(
      ctx,
      width,
      height,
      clamp((screen + 1) / 9),
      expansion,
      motionOff ? 0 : now * 0.001,
    );
    if (stage === 2) drawRings(ctx, width, height, clamp((screen - 4) / 2));
  });
}

export function initJourney() {
  initPaper();
  initGallery();
  initTunnel();
}
