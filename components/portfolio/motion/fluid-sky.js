const width = 64;
const height = 52;
const maxDisplacement = 0.22;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

// A coarse displacement field in fractions of the section's short edge. Both
// renderers sample the same wake. Row zero is the bottom row of the sky.
export function createSkyFlow() {
  const cells = width * height;
  let current = new Float32Array(cells * 2);
  let next = new Float32Array(cells * 2);
  const data = new Uint8Array(cells * 4);
  let moving = false;
  let lastX = null;
  let lastY = null;

  function clearPixels() {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = data[i + 1] = 128;
      data[i + 3] = 255;
    }
  }
  clearPixels();

  function reset() {
    lastX = lastY = null;
    if (!moving) return false;
    moving = false;
    current.fill(0);
    clearPixels();
    return true;
  }

  function update(pointer, rect, dt, reduced) {
    if (reduced || rect.width <= 0 || rect.height <= 0) return reset();
    const edge = Math.min(rect.width, rect.height);
    const spanX = rect.width / edge;
    const spanY = rect.height / edge;
    const px = (pointer.x - rect.left) / edge;
    const py = (rect.top + rect.height - pointer.y) / edge;
    const inside = pointer.inside && px >= 0 && px <= spanX && py >= 0 && py <= spanY;
    // Use screen-space velocity: a stationary mouse should not stir the sky
    // when the visitor scrolls a section underneath it.
    const dx = inside && lastX !== null ? (pointer.x - lastX) / edge : 0;
    const dy = inside && lastY !== null ? (lastY - pointer.y) / edge : 0;
    lastX = inside ? pointer.x : null;
    lastY = inside ? pointer.y : null;
    const distance = Math.hypot(dx, dy);
    const stroke = distance > 0.0001;
    if (!moving && !stroke) return false;
    const unitX = stroke ? dx / distance : 0;
    const unitY = stroke ? dy / distance : 0;
    const strength = Math.min(distance * 1.6, 0.14);
    const radius = 0.12 + Math.min(distance, 0.04);
    const decay = Math.exp(-2.05 * dt);
    const scaleX = (width - 1) / spanX;
    const scaleY = (height - 1) / spanY;
    let peak = 0;

    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const i = 2 * (row * width + col);
        // Backtrace through the old field so the wake drifts after release.
        const x = clamp(col - current[i] * dt * 2.4 * scaleX, 0, width - 1);
        const y = clamp(row - current[i + 1] * dt * 2.4 * scaleY, 0, height - 1);
        const left = Math.min(Math.floor(x), width - 2);
        const bottom = Math.min(Math.floor(y), height - 2);
        const s = x - left;
        const t = y - bottom;
        const base = 2 * (bottom * width + left);
        const above = base + width * 2;
        const bl = (1 - s) * (1 - t) * decay, br = s * (1 - t) * decay;
        const tl = (1 - s) * t * decay, tr = s * t * decay;
        let fx = bl * current[base] + br * current[base + 2] +
          tl * current[above] + tr * current[above + 2];
        let fy = bl * current[base + 1] + br * current[base + 3] +
          tl * current[above + 1] + tr * current[above + 3];

        if (stroke) {
          // Deposit along the whole segment. The centre follows the mouse
          // and the shoulders curl back in opposite directions.
          const tailX = col / scaleX - px;
          const tailY = row / scaleY - py;
          const along = tailX * unitX + tailY * unitY;
          const longitudinal = (along - clamp(along, -distance, 0)) / radius;
          const lateral = (tailY * unitX - tailX * unitY) / radius;
          const kernel = Math.max(0, 1 - longitudinal ** 2 - lateral ** 2);
          const force = strength * kernel ** 2;
          const forward = force * (1 - 3.2 * lateral ** 2);
          const sideways = force * 3.2 * lateral * longitudinal;
          fx += forward * unitX - sideways * unitY;
          fy += forward * unitY + sideways * unitX;
        }

        fx = clamp(fx, -maxDisplacement, maxDisplacement);
        fy = clamp(fy, -maxDisplacement, maxDisplacement);
        next[i] = fx;
        next[i + 1] = fy;
        peak = Math.max(peak, Math.abs(fx), Math.abs(fy));
        const pixel = 2 * i;
        data[pixel] = 128 + Math.round(127 * fx / maxDisplacement);
        data[pixel + 1] = 128 + Math.round(127 * fy / maxDisplacement);
      }
    }
    [current, next] = [next, current];
    moving = true;
    if (peak < 0.0008) reset();
    return true;
  }
  return { width, height, data, reset, update, get active() { return moving; } };
}

export const fluidSkyFragment = `
  varying vec2 st;
  uniform sampler2D sky, flowMap;
  uniform float aspect, skyAspect, night, ready, phase, backdropAlpha;
  void main() {
    vec2 span = vec2(max(1., aspect), max(1., 1. / aspect));
    vec2 wake = (texture2D(flowMap, st).rg * 255. - 128.) * (.22 / 127.);
    vec2 p = (st - .5) * span - wake;
    float t = phase * .28;
    vec2 eddy = vec2(sin(3.1*p.y + .85*t + .72*sin(2.7*p.x - t)),
                     cos(2.9*p.x - .73*t + .89*sin(2.3*p.y + t)));
    vec2 fold = vec2(sin(5.6*p.y + 1.9*eddy.y - t),
                     sin(4.4*p.x + 1.7*eddy.x + .67*t));
    vec2 folded = p + .075*eddy + .042*fold;
    vec2 cover = vec2(min(aspect/skyAspect, 1.), min(skyAspect/aspect, 1.));
    vec2 uv = clamp(.5 + .91 * cover * folded / span, .002, .998);
    vec3 cloud = mix(vec3(.74,.87,.95), texture2D(sky, uv).rgb, ready);
    float density = smoothstep(.73,.995,cloud.r);
    float veil = .5 + .5*sin(7.4*folded.y + 3.6*folded.x + 1.8*fold.x - .4*t);
    float stress = smoothstep(.001,.115,length(wake));
    // Grazing light reveals the wake even where the sky plate is nearly flat.
    float sheen = smoothstep(.18,.92,veil);
    vec3 daylight = cloud + (.018 + .09*stress) * vec3(.76,.63,.47) * (veil - .45);
    daylight = mix(daylight, mix(vec3(.56,.76,.94),vec3(.99,.96,.89),sheen), .34*stress);
    vec3 moonlit = mix(vec3(.019,.027,.14),vec3(.06,.085,.255),density);
    moonlit += (.015 + .095*stress) * vec3(.5,.75,1.) * sheen;
    gl_FragColor = vec4(mix(daylight,moonlit,night),backdropAlpha);
  }`;
