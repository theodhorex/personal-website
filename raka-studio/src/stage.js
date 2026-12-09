import * as THREE from "three";
import { initFallbackSky } from "./fallback-sky.js";
import { createSkyFlow, fluidSkyFragment } from "./fluid-sky.js";
import { onFrame } from "./frames.js";
import {
  helloGeometry,
  footerGeometry,
  arrowModel,
  stickers,
} from "./models.js";
import skyUrl from "../assets/sky.webp";
import "./stage.css";

const tau = Math.PI * 2;

// Render the sky and sticker atlas into a small, separate target. Refraction
// samples only this layer, so a letter never feeds its own image back into itself.
const glassVertex = `
uniform sampler2D flowMap;
uniform vec4 flowRegion;
uniform vec2 flowTexel;
uniform float glassWakeScale;
varying vec3 vNormal;
varying vec3 vLocal;

vec3 glassOffset(vec2 uv) {
  vec2 wake = (texture2D(flowMap, uv).rg * 255. - 128.) / 127.;
  return glassWakeScale * vec3(wake, .28 * dot(wake, wake));
}

void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.);
  vNormal = normalMatrix * normal;
  if (glassWakeScale > 0.) {
    // In this orthographic camera a view-space unit is one CSS pixel.
    // Sample after the word's flip so the stroke under the cursor bends.
    vec2 uv = (view.xy - flowRegion.xy) / flowRegion.zw;
    vec3 offset = glassOffset(uv);
    vec2 stepPx = flowTexel * flowRegion.zw;
    vec3 dx = (glassOffset(uv + vec2(flowTexel.x, 0.)) - offset) / stepPx.x;
    vec3 dy = (glassOffset(uv + vec2(0., flowTexel.y)) - offset) / stepPx.y;
    vec3 tangentX = vec3(1., 0., 0.) + dx;
    vec3 tangentY = vec3(0., 1., 0.) + dy;
    const vec3 depthAxis = vec3(0., 0., 1.);
    // Transform the surface normal with the same deformation as the outline.
    vNormal = cross(tangentY, depthAxis) * vNormal.x
            + cross(depthAxis, tangentX) * vNormal.y
            + cross(tangentX, tangentY) * vNormal.z;
    view.xyz += offset;
  }
  vLocal = position;
  gl_Position = projectionMatrix * view;
}`;
// Use the same light for the colour pass and the optical highlights. That
// keeps streaks attached to the surface as the word or the pointer turns.
const lightGLSL = `
  uniform vec2 ring;
  varying vec3 vNormal;
  float highlight(vec3 normal) {
    vec3 reflected = reflect(vec3(0., 0., -1.), normal);
    vec3 key = normalize(vec3(ring * .9, .68));
    return max(dot(reflected, key), 0.);
  }
`;
const glassFragment = `
uniform sampler2D backdrop;
uniform vec2 outputSize;
uniform float diameter;
uniform float night;
uniform float span;
uniform float closing;
varying vec3 vLocal;
${lightGLSL}
void main() {
  vec3 n = normalize(vNormal);
  float facing = clamp(n.z, 0., 1.);
  vec2 uv = gl_FragCoord.xy / outputSize;
  vec2 bend = n.xy * diameter / outputSize * (.55 + .95 * facing);
  vec3 transmitted = vec3(
    texture2D(backdrop, clamp(uv - bend * 1.21, .002, .998)).r,
    texture2D(backdrop, clamp(uv - bend * 1.01, .002, .998)).g,
    texture2D(backdrop, clamp(uv - bend * .82, .002, .998)).b
  );
  vec3 r = reflect(vec3(0.,0.,-1.), n);
  float elevation = smoothstep(-.125,.16,vLocal.y / span);
  elevation = mix(elevation, 1. - smoothstep(-.30,.27,vLocal.y / span), closing);
  vec3 warm = vec3(.89,.87,.84);
  vec3 blue = vec3(.28,.52,.84);
  vec3 frost = mix(warm,blue,elevation);
  float edge = pow(1. - facing, 1.55);
  float sticker = 1. - smoothstep(.43,.79,min(transmitted.r, min(transmitted.g, transmitted.b)));
  vec3 body = mix(transmitted, frost, (.64 + .17 * elevation) * (1. - .77 * sticker));
  body += .095 * (r.y * .55 + r.x * .19 + .1);
  body = mix(body, vec3(.75,.86,.97), .22 * edge);
  vec3 nightGlass = vec3(.037,.051,.35) + transmitted * .16 + vec3(.08,.16,.55) * edge;
  nightGlass += vec3(.032,.055,.20) * (.5 + .5 * r.y);
  float spot = highlight(n);
  body = mix(body, nightGlass, night);
  body += vec3(1.,.97,.95) * (pow(spot,110.) * .97 + pow(spot,19.) * .16);
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  gl_FragColor = vec4(clamp(body + (dither - .5) / 255., 0.,1.),1.);
}`;

function createBackdrop() {
  const flow = createSkyFlow();
  const flowMap = new THREE.DataTexture(flow.data, flow.width, flow.height, THREE.RGBAFormat);
  flowMap.minFilter = flowMap.magFilter = THREE.LinearFilter;
  flowMap.needsUpdate = true;
  const uniform = {
    sky: { value: new THREE.Texture() },
    ready: { value: 0 },
    flowMap: { value: flowMap },
    phase: { value: 0 },
    aspect: { value: 1 },
    skyAspect: { value: 1.5 },
    night: { value: 0 },
  };
  new THREE.TextureLoader().load(skyUrl, (texture) => {
    uniform.sky.value = texture;
    uniform.skyAspect.value = texture.image.width / texture.image.height;
    uniform.ready.value = 1;
  });
  const material = new THREE.ShaderMaterial({
    uniforms: uniform,
    depthWrite: false,
    vertexShader:
      "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: fluidSkyFragment,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(), material);
  sky.position.z = -500;
  return { sky, uniform, flow };
}

function createStarFilter(ring, wakeUniforms) {
  // Only the glass writes to this small buffer. Bright clouds, grid lines,
  // and HTML text cannot create a flare of their own.
  const sources = new THREE.WebGLRenderTarget(1, 1);
  const streaks = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const sourceMaterial = new THREE.ShaderMaterial({
    uniforms: { ring, ...wakeUniforms },
    vertexShader: glassVertex,
    fragmentShader: `${lightGLSL}
      void main() {
        float peak = pow(highlight(normalize(vNormal)), 68.);
        gl_FragColor = vec4(vec3(peak), 1.);
      }`,
  });
  const uniforms = {
    sources: { value: sources.texture },
    radius: { value: new THREE.Vector2() },
  };
  const filterMaterial = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 uvScreen;
      void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D sources;uniform vec2 radius;varying vec2 uvScreen;
      float axis(vec2 dir) {
        float sum = 0.;
        float strongest = 0.;
        for (int i=1; i<=18; i++) {
          float f=float(i)/18.;
          vec2 stepUv=radius*dir*f;
          float falloff=(1.-f)*(1.-.4*f);
          float hi=texture2D(sources,uvScreen+stepUv).r;
          float lo=texture2D(sources,uvScreen-stepUv).r;
          strongest=max(strongest, max(hi,lo)*falloff);
          sum+=(hi+lo)*falloff*.095;
        }
        return strongest*.77 + sum;

      }
      void main() {
        float glow=axis(vec2(0.,1.))+axis(vec2(.866,.5))+axis(vec2(.866,-.5));
        gl_FragColor=vec4(vec3(glow),1.);
      }`,
  });
  const overlay = new THREE.ShaderMaterial({
    uniforms: { streaks: { value: streaks.texture }, strength: { value: 1 } },
    vertexShader: filterMaterial.vertexShader,
    fragmentShader: `uniform sampler2D streaks; uniform float strength; varying vec2 uvScreen;
      void main(){float amount=texture2D(streaks,uvScreen).r;gl_FragColor=vec4(vec3(1.,.96,.93)*amount*strength,1.);}`,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), filterMaterial);
  quad.frustumCulled = false;
  return {
    resize(w, h) {
      overlay.uniforms.strength.value = w / h < .8 ? .11 : 1;
      const scale = Math.min(.5, 640 / Math.max(w, h));
      sources.setSize(Math.max(1, Math.round(w*scale)), Math.max(1, Math.round(h*scale)));
      streaks.setSize(sources.width, sources.height);
    },
    render(renderer, scene, camera, arrow, viewport, wordWidth) {
      // Render before setting the final scissor. The composite is scissored
      // with the 3D content when the section leaves the viewport.
      const showArrow = arrow.visible;
      arrow.visible = false;
      scene.overrideMaterial = sourceMaterial;
      renderer.setRenderTarget(sources);
      renderer.clear();
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      arrow.visible = showArrow;
      uniforms.radius.value.set(.094 * wordWidth / viewport.width, .094 * wordWidth / viewport.height);
      renderer.setRenderTarget(streaks);
      quad.material = filterMaterial;
      renderer.render(quad, camera);
      renderer.setRenderTarget(null);
      quad.material = overlay;
    },
    composite(renderer, camera) { renderer.render(quad, camera); },
  };
}

function place(mesh, rect, viewport, units = 1) {
  mesh.position.x = rect.left + rect.width / 2 - viewport.width / 2;
  mesh.position.y = viewport.height / 2 - rect.top - rect.height / 2;
  mesh.scale.setScalar(rect.width / units);
}

function bindRotation(anchor, button) {
  const spin = { angle: 0, target: 0, drag: null, spark: 0 };
  anchor.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || spin.drag) return;
    spin.drag = { id: e.pointerId, x: e.clientX, initial: spin.target };
    anchor.setPointerCapture(e.pointerId);
  });
  anchor.addEventListener("pointermove", (e) => {
    if (spin.drag?.id !== e.pointerId) return;
    const delta = e.clientX - spin.drag.x;
    spin.target =
      spin.drag.initial +
      (delta * Math.PI * 2) / Math.max(180, anchor.clientWidth);
    if (Math.abs(delta) > 5) spin.spark = 1;
  });
  anchor.addEventListener("lostpointercapture", () => {
    spin.drag = null;
  });
  button.addEventListener("click", () => {
    spin.target += window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0.45
      : tau;
    spin.spark = 1;
  });
  anchor.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    spin.target += ((e.key === "ArrowRight" ? 1 : -1) * Math.PI) / 8;
    spin.spark = 1;
  });
  return spin;
}

export function initStage() {
  const host = document.querySelector("#stage");
  if (!host || host.dataset.active) return;
  host.dataset.active = "true";
  const hero = document.querySelector(".hero"),
    contact = document.querySelector(".contact");
  const anchor = document.querySelector(".sculpture"),
    footerAnchor = document.querySelector(".footer-sculpture");
  const arrowAnchor = document.querySelector(".turn"),
    spin = bindRotation(anchor, arrowAnchor);
  const root = document.documentElement;
  const boot = document.querySelector("#boot");
  const project = document.querySelector("#project");
  const front = THREE.MathUtils.degToRad(4);
  const introSweep = THREE.MathUtils.degToRad(240) - front;
  let introTime = 0, heroYaw = front, footerPitch = -Math.PI, currentWord = null;
  function updateFlip(isHero, sectionTop, viewportHeight, dt, reduced) {
    if (reduced) {
      currentWord = null;
      introTime = 1.5;
      return 0;
    }
    if (isHero) {
      const exit = THREE.MathUtils.clamp(-sectionTop / viewportHeight, 0, 1);
      const target = THREE.MathUtils.lerp(front, Math.PI / 2, exit);
      heroYaw = THREE.MathUtils.damp(heroYaw, target, 9, dt);
      // Wait for the lettering to emerge from the opening dot curtain.
      if (!boot?.isConnected) introTime = Math.min(1.5, introTime + dt);
      const revealed = THREE.MathUtils.smootherstep(introTime, 0.32, 1.5);
      currentWord = hero;
      return heroYaw + introSweep * (1 - revealed);
    }
    if (currentWord !== contact) footerPitch = -Math.PI;
    currentWord = contact;
    const remaining = THREE.MathUtils.clamp(sectionTop / viewportHeight, 0, 1);
    footerPitch = THREE.MathUtils.damp(footerPitch, -Math.PI * remaining, 8, dt);
    return footerPitch;
  }
  const canvas = document.createElement("canvas");
  let fallback = false;
  function useFallback() {
    if (fallback) return;
    fallback = true;
    root.classList.add("no-stage");
    root.classList.remove("webgl-stage");
    canvas.hidden = true;
    initFallbackSky(hero, contact);
    const visible = new Set();
    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
    });
    visibility.observe(hero);
    visibility.observe(contact);
    onFrame(({ dt, reduced }) => {
      const section = visible.has(hero) ? hero : visible.has(contact) ? contact : null;
      if (!section || project.open) {
        currentWord = null;
        return;
      }
      const isHero = section === hero;
      const flip = updateFlip(isHero, section.getBoundingClientRect().top, innerHeight, dt, reduced);
      spin.angle = THREE.MathUtils.damp(spin.angle, spin.target, reduced ? 1000 : 9, dt);
      const sculpture = isHero ? anchor : footerAnchor;
      const rotation = (isHero ? flip + spin.angle : flip).toFixed(5) + "rad";
      if (sculpture.style.getPropertyValue("--glass-rotation") !== rotation) {
        sculpture.style.setProperty("--glass-rotation", rotation);
      }
    });
  }
  const attributes = {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  };
  const context = canvas.getContext("webgl2", attributes);
  if (!context) {
    useFallback();
    return;
  }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, ...attributes });
  } catch {
    useFallback();
    return;
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    useFallback();
  });
  host.append(canvas);
  renderer.autoClear = false;
  renderer.setClearColor(0x000000, 0);
  const backScene = new THREE.Scene(),
    faceScene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  camera.position.z = 1700;
  const fbo = new THREE.WebGLRenderTarget(16, 16, {
    depthBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const { sky, uniform: skyUniform, flow } = createBackdrop(),
    labels = stickers();
  backScene.add(sky, labels.mesh);
  const wakeUniforms = {
    flowMap: skyUniform.flowMap,
    flowRegion: { value: new THREE.Vector4() },
    flowTexel: { value: new THREE.Vector2(1 / flow.width, 1 / flow.height) },
    glassWakeScale: { value: 0 },
  };
  const glassUniform = {
    ...wakeUniforms,
    backdrop: { value: fbo.texture },
    outputSize: { value: new THREE.Vector2() },
    ring: { value: new THREE.Vector2() },
    diameter: { value: 30 },
    night: { value: 0 },
    span: { value: 770 },
    closing: { value: 0 },
  };
  const glassMaterial = new THREE.ShaderMaterial({
    uniforms: glassUniform,
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
  });
  const mainWord = new THREE.Mesh(helloGeometry(), glassMaterial);
  const closingWord = new THREE.Mesh(footerGeometry(), glassMaterial);
  const heroRig = new THREE.Group();
  heroRig.add(mainWord);
  const stars = createStarFilter(glassUniform.ring, wakeUniforms);
  const arrow = arrowModel();
  const key = new THREE.DirectionalLight(0xfff8ed, 2.8);
  key.position.set(-2, 4, 5);
  const fill = new THREE.DirectionalLight(0x85b7ff, 1.1);
  fill.position.set(3, -2, 2);
  faceScene.add(
    heroRig,
    closingWord,
    arrow,
    key,
    fill,
    new THREE.AmbientLight(0xb7d9fb, 1.15),
  );
  const viewport = { width: 0, height: 0 };
  const restAngle = Math.atan2(9, 4);
  let ringAngle = restAngle,
    lightLevel = root.dataset.theme === "dark" ? 1 : 0,
    wasVisible = false,
    elapsed = 0;
  const layout = { dirty: true };
  let lastSkySection = null;
  const observer = new ResizeObserver(() => {
    layout.dirty = true;
  });
  for (const el of [
    document.body,
    host,
    hero,
    contact,
    anchor,
    footerAnchor,
    arrowAnchor,
  ])
    observer.observe(el);
  function readLayout(y) {
    function bounds(el) {
      const box = el.getBoundingClientRect();
      return {
        top: box.top + y,
        left: box.left,
        width: box.width,
        height: box.height,
      };
    }
    layout.hero = bounds(hero);
    layout.footer = bounds(contact);
    layout.word = bounds(anchor);
    layout.closeWord = bounds(footerAnchor);
    layout.arrow = bounds(arrowAnchor);
    layout.dirty = false;
  }
  function atScroll(rect, y) {
    return { ...rect, top: rect.top - y };
  }
  function resize() {
    viewport.width = host.clientWidth;
    viewport.height = host.clientHeight;
    camera.left = -viewport.width / 2;
    camera.right = viewport.width / 2;
    camera.top = viewport.height / 2;
    camera.bottom = -viewport.height / 2;
    camera.updateProjectionMatrix();
    const pixelRatio = Math.min(
      devicePixelRatio || 1,
      1.6,
      2200 / Math.max(1, viewport.width),
    );
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(viewport.width, viewport.height, false);
    renderer.getDrawingBufferSize(glassUniform.outputSize.value);
    stars.resize(viewport.width, viewport.height);
    const downsample = Math.min(
      1,
      920 / Math.max(viewport.width, viewport.height),
    );
    fbo.setSize(
      Math.max(1, Math.round(viewport.width * downsample)),
      Math.max(1, Math.round(viewport.height * downsample)),
    );
  }
  root.classList.add("webgl-stage");
  onFrame(({ y, dt, reduced, pointer }) => {
    if (fallback) return;
    if (
      viewport.width !== host.clientWidth ||
      viewport.height !== host.clientHeight
    ) {
      resize();
      layout.dirty = true;
    }
    if (layout.dirty) readLayout(y);
    const showingHero =
      y < layout.hero.top + layout.hero.height &&
      y + viewport.height > layout.hero.top;
    const showingFooter =
      y + viewport.height > layout.footer.top &&
      y < layout.footer.top + layout.footer.height;
    // Nothing from the stage is on screen between these two sections.
    if (
      (!showingHero && !showingFooter) ||
      project.open
    ) {
      currentWord = null;
      if (wasVisible) {
        lastSkySection = null;
        renderer.clear();
        wasVisible = false;
      }
      return;
    }
    wasVisible = true;
    const section = atScroll(showingHero ? layout.hero : layout.footer, y);
    const item = atScroll(showingHero ? layout.word : layout.closeWord, y);
    const theme = root.dataset.theme === "dark" ? 1 : 0;
    lightLevel = THREE.MathUtils.damp(
      lightLevel,
      theme,
      reduced ? 1000 : 9,
      dt,
    );
    spin.angle = THREE.MathUtils.damp(
      spin.angle,
      spin.target,
      reduced ? 1000 : spin.drag ? 18 : 6,
      dt,
    );
    spin.spark = Math.max(0, spin.spark - dt * 0.29);
    if (!reduced) elapsed += dt;

    const px = pointer.inside && !reduced ? pointer.u - 0.5 : 0,
      py = pointer.inside && !reduced ? 0.5 - pointer.v : 0;
    const angle =
      Math.abs(px) + Math.abs(py) > 0.02 ? Math.atan2(py, px) : restAngle;
    const delta = Math.atan2(
      Math.sin(angle - ringAngle),
      Math.cos(angle - ringAngle),
    );
    ringAngle += delta * (1 - Math.exp(-7 * dt));
    glassUniform.ring.value.set(Math.cos(ringAngle), Math.sin(ringAngle));
    glassUniform.night.value = skyUniform.night.value = lightLevel;
    skyUniform.aspect.value = section.width / section.height;
    if (lastSkySection !== showingHero) {
      if (flow.reset()) skyUniform.flowMap.value.needsUpdate = true;
      lastSkySection = showingHero;
    }
    skyUniform.phase.value = reduced ? 0 : elapsed;
    if (flow.update(pointer, section, dt, reduced)) skyUniform.flowMap.value.needsUpdate = true;
    wakeUniforms.flowRegion.value.set(
      section.left - viewport.width / 2,
      viewport.height / 2 - section.top - section.height,
      section.width,
      section.height,
    );
    wakeUniforms.glassWakeScale.value = flow.active
      ? Math.min(item.width * .065, Math.min(section.width, section.height) * .085, 52)
      : 0;
    place(sky, section, viewport);
    sky.scale.set(section.width, section.height, 1);
    const center = viewport.height / 2 - item.top - item.height / 2;
    const stickerOpacity = THREE.MathUtils.lerp(
      showingFooter ? 0.88 : 0.83 + 0.17 * spin.spark,
      0.075,
      lightLevel,
    );
    labels.update(
      reduced ? 0 : elapsed,
      section.width,
      section.height,
      center,
      stickerOpacity,
    );
    heroRig.visible = arrow.visible = showingHero;
    closingWord.visible = showingFooter;
    const object = showingHero ? heroRig : closingWord;
    const basis = showingHero ? 782 : 402;
    glassUniform.closing.value = showingHero ? 0 : 1;
    place(object, item, viewport, basis);
    const flip = updateFlip(showingHero, section.top, viewport.height, dt, reduced);
    const tiltY = showingHero ? flip + spin.angle + 0.12 * px : 0.22 * px;
    const tiltX = (showingHero ? -0.04 : flip) - 0.13 * py;
    object.rotation.set(tiltX, tiltY, showingHero ? 0.002 : 0.003, "YXZ");
    glassUniform.span.value = basis;
    glassUniform.diameter.value =
      (item.width / basis) * (showingHero ? 46 : 36) * renderer.getPixelRatio();
    if (showingHero) {
      const target = atScroll(layout.arrow, y);
      place(arrow, target, viewport, 1.1);
      arrow.position.z = 25;
      arrow.rotation.set(
        0.25 + py * 0.45,
        -0.38 + px * 0.72,
        -0.07 + 0.12 * Math.sin(elapsed * 1.2),
      );
    }
    stars.render(renderer, faceScene, camera, arrow, viewport, item.width);
    renderer.setRenderTarget(fbo);
    renderer.clear();
    renderer.render(backScene, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    const top = Math.max(0, section.top),
      bottom = Math.min(viewport.height, section.top + section.height);
    renderer.setScissor(
      0,
      viewport.height - bottom,
      viewport.width,
      Math.max(0, bottom - top),
    );
    renderer.setScissorTest(true);
    renderer.render(backScene, camera);
    renderer.clearDepth();
    renderer.render(faceScene, camera);
    stars.composite(renderer, camera);
    renderer.setScissorTest(false);
  });
}
