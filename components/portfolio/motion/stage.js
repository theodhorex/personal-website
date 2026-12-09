import * as THREE from "three";
import { footerLettering } from "../footer-lettering.js";
import { initFallbackSky } from "./fallback-sky.js";
import { createSkyFlow, fluidSkyFragment } from "./fluid-sky.js";
import { onFrame } from "./frames.js";
import {
  helloGreetings,
  helloRadius,
  footerGeometry,
  arrowModel,
  fallingTechLogos,
} from "./models.js";

const skyUrl = "/theo/sky.webp";

const tau = Math.PI * 2;

// Refraction only samples the sky and logos behind the lettering.
const glassVertex = `
attribute vec3 targetPos;
attribute vec3 targetNormal;
uniform sampler2D flowMap;
uniform vec4 flowRegion;
uniform vec2 flowTexel;
uniform float glassWakeScale;
uniform float morph;
uniform float morphWaveTime;
varying vec3 vNormal;
varying vec3 vLocal;

vec3 glassOffset(vec2 uv) {
  vec2 wake = (texture2D(flowMap, uv).rg * 255. - 128.) / 127.;
  return glassWakeScale * vec3(wake, .28 * dot(wake, wake));
}

void main() {
  vec3 basePos = position;
  vec3 baseNorm = normal;
  if (morph > .0001) {
    float sweep = clamp((position.x + 360.) / 720., 0., 1.);
    float m = smoothstep(sweep * .34, sweep * .34 + .66, morph);
    float melt = sin(m * 3.14159265);
    basePos = mix(position, targetPos, m);
    baseNorm = normalize(mix(normal, targetNormal, m));
    float flowA = sin(basePos.x * .026 - morphWaveTime * 4.2 + basePos.y * .018);
    float flowB = cos(basePos.y * .034 + morphWaveTime * 3.5 - basePos.x * .014);
    float swell = 1. + .22 * melt * (flowA * .65 + flowB * .35);
    basePos += baseNorm * (melt * (6.5 + 8.5 * flowA * flowB));
    basePos.y += melt * 18. * flowA;
    basePos.z += melt * 24. * flowB;
    basePos.xy *= swell;
    baseNorm = normalize(baseNorm + vec3(flowB * .32, flowA * .32, .12) * melt);
  }
  vec4 view = modelViewMatrix * vec4(basePos, 1.);
  vNormal = normalMatrix * baseNorm;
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
  vLocal = basePos;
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
uniform float liquidPhase;
uniform float tubeRadius;
varying vec3 vLocal;
${lightGLSL}
void main() {
  vec3 n = normalize(vNormal);
  float facing = clamp(n.z, 0., 1.);
  vec2 uv = gl_FragCoord.xy / outputSize;
  vec2 scale = diameter / outputSize;
  vec2 bend = n.xy * scale * (.55 + .95 * facing);
  vec3 transmitted = vec3(
    texture2D(backdrop, clamp(uv - bend * 1.21, .002, .998)).r,
    texture2D(backdrop, clamp(uv - bend * 1.01, .002, .998)).g,
    texture2D(backdrop, clamp(uv - bend * .82, .002, .998)).b
  );
  vec3 r = reflect(vec3(0.,0.,-1.), n);
  float elevation = smoothstep(-.125,.16,vLocal.y / span);
  elevation = mix(elevation, 1. - smoothstep(-.30,.27,vLocal.y / span), closing);
  vec3 warm = vec3(.59,.70,.83);
  vec3 blue = vec3(.24,.46,.80);
  vec3 frost = mix(warm,blue,elevation);
  float edge = pow(1. - facing, 1.55);
  vec3 body = mix(transmitted, frost, .64 + .17 * elevation);
  body += .095 * (r.y * .55 + r.x * .19 + .1);
  body = mix(body, vec3(.57,.73,.90), .22 * edge);
  vec3 nightGlass = vec3(.037,.051,.35) + transmitted * .16 + vec3(.08,.16,.55) * edge;
  nightGlass += vec3(.032,.055,.20) * (.5 + .5 * r.y);
  float spot = highlight(n);
  body = mix(body, nightGlass, night);

  // Smooth fluid waves aligned with tube curvature refract passing logos into silky chromatic ribbons.
  vec2 q = vLocal.xy / max(tubeRadius, 1.);
  float flowT = liquidPhase * .85;
  float warp = .42 * sin(q.x * 1.15 + n.y * 1.55 - flowT * .65)
             + .28 * cos(q.y * 1.05 - n.x * 1.35 + flowT * .48);
  float band1 = sin(q.y * 2.55 + n.x * 2.35 + warp + flowT);
  float band2 = cos(q.x * 2.05 - n.y * 2.10 + .55 * band1 - flowT * .75);
  vec2 fluidWave = vec2(band1 + .32 * band2, band2 * .78 + .34 * band1);
  vec2 lens = uv - scale * (n.xy * (.82 + .95 * facing) + fluidWave * (.60 + .40 * facing));
  vec2 prism = scale * (n.xy * .36 + fluidWave * .34);
  vec4 s0 = texture2D(backdrop, clamp(lens - prism, .002, .998));
  vec4 s1 = texture2D(backdrop, clamp(lens - prism * .5, .002, .998));
  vec4 s2 = texture2D(backdrop, clamp(lens, .002, .998));
  vec4 s3 = texture2D(backdrop, clamp(lens + prism * .5, .002, .998));
  vec4 s4 = texture2D(backdrop, clamp(lens + prism, .002, .998));
  vec3 dispColor = vec3(
    s0.r * .42 + s1.r * .36 + s2.r * .16 + s3.r * .04 + s4.r * .02,
    s0.g * .08 + s1.g * .28 + s2.g * .40 + s3.g * .20 + s4.g * .04,
    s1.b * .02 + s2.b * .18 + s3.b * .38 + s4.b * .42
  );
  float dispAlpha = (s0.a + s1.a + s2.a + s3.a + s4.a) * .2;
  float logoMask = smoothstep(.04, .82, dispAlpha);
  float ribbonLight = .08 * smoothstep(.15, .95, band1) * facing;
  vec3 lightGlassTint = dispColor * vec3(.88, .94, 1.02) + vec3(.04, .07, .12) * ribbonLight;
  vec3 darkGlassTint = dispColor * vec3(.94, .88, 1.05) + vec3(.06, .12, .38) * (1. - .35 * facing) + vec3(.14, .22, .38) * ribbonLight;
  vec3 throughGlass = mix(lightGlassTint, darkGlassTint, night);
  float glassBlend = logoMask * (.72 + .24 * facing) * (1. - .40 * edge);
  body = mix(body, throughGlass, glassBlend);
  body += vec3(.04, .08, .18) * (.5 + .5 * band1) * facing * (1. - logoMask) * .35;

  float glint = pow(spot,110.) * mix(.27,.97,night);
  float sheen = pow(spot,19.) * mix(.07,.16,night);
  body += vec3(1.,.97,.95) * (glint + sheen) * mix(1.,.70,closing);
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
    backdropAlpha: { value: 1 },
    night: { value: 0 },
  };
  const ready = new Promise((resolve) => {
    new THREE.TextureLoader().load(skyUrl, (texture) => {
      uniform.sky.value = texture;
      uniform.skyAspect.value = texture.image.width / texture.image.height;
      uniform.ready.value = 1;
      resolve();
    }, undefined, () => resolve());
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
  return { sky, uniform, flow, ready };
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
        float peak = pow(highlight(normalize(vNormal)), 24.);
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
        for (int i=1; i<=14; i++) {
          float f=float(i)/14.;
          vec2 stepUv=radius*dir*f;
          float falloff=(1.-f)*(1.-.45*f);
          float hi=texture2D(sources,uvScreen+stepUv).r;
          float lo=texture2D(sources,uvScreen-stepUv).r;
          strongest=max(strongest, max(hi,lo)*falloff);
          sum+=(hi+lo)*falloff*.11;
        }
        return strongest*.72 + sum;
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
      const scale = Math.min(.45, 560 / Math.max(w, h));
      sources.setSize(Math.max(1, Math.round(w*scale)), Math.max(1, Math.round(h*scale)));
      streaks.setSize(sources.width, sources.height);
    },
    render(renderer, scene, camera, arrow, viewport, wordWidth, night, closing) {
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
      // The pale sky needs shorter, dimmer streaks to keep the glass readable.
      const radius = THREE.MathUtils.lerp(.048, .068, night) * wordWidth * (closing ? .62 : 1);
      uniforms.radius.value.set(radius / viewport.width, radius / viewport.height);
      const portraitStrength = viewport.width / viewport.height < .8 ? .11 : 1;
      overlay.uniforms.strength.value = portraitStrength * THREE.MathUtils.lerp(.22, .62, night) * (closing ? .64 : 1);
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
  const loader = document.getElementById("portfolio-loader");
  const root = document.documentElement;
  const project = document.querySelector("#project");
  const front = THREE.MathUtils.degToRad(4);
  const introSweep = THREE.MathUtils.degToRad(-84) - front;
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
      if (loader?.dataset.phase !== "loading") {
        introTime = Math.min(1.5, introTime + dt);
      }
      const revealed = THREE.MathUtils.smootherstep(introTime, 0.06, 1.3);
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
  function activateFallback() {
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
    let fallbackTime = 0;
    onFrame(({ dt, reduced }) => {
      const section = visible.has(hero) ? hero : visible.has(contact) ? contact : null;
      if (!section || project.open) {
        currentWord = null;
        return;
      }
      if (!reduced) fallbackTime += dt;
      const isHero = section === hero;
      const flip = updateFlip(isHero, section.getBoundingClientRect().top, innerHeight, dt, reduced);
      spin.angle = THREE.MathUtils.damp(spin.angle, spin.target, reduced ? 1000 : 9, dt);
      const sculpture = isHero ? anchor : footerAnchor;
      const rotation = (isHero ? flip + spin.angle : flip).toFixed(5) + "rad";
      const floatPx = reduced ? "0px" : (Math.sin(fallbackTime * 1.35) * 9).toFixed(2) + "px";
      if (sculpture.style.getPropertyValue("--glass-rotation") !== rotation) {
        sculpture.style.setProperty("--glass-rotation", rotation);
      }
      if (sculpture.style.getPropertyValue("--glass-float") !== floatPx) {
        sculpture.style.setProperty("--glass-float", floatPx);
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
    activateFallback();
    return;
  }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, ...attributes });
  } catch {
    activateFallback();
    return;
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    activateFallback();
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
  const { sky, uniform: skyUniform, flow, ready } = createBackdrop(),
    techLogos = fallingTechLogos();
  backScene.add(sky, techLogos.mesh);
  const wakeUniforms = {
    flowMap: skyUniform.flowMap,
    flowRegion: { value: new THREE.Vector4() },
    flowTexel: { value: new THREE.Vector2(1 / flow.width, 1 / flow.height) },
    glassWakeScale: { value: 0 },
    morph: { value: 0 },
    morphWaveTime: { value: 0 },
  };
  const glassUniform = {
    ...wakeUniforms,
    backdrop: { value: fbo.texture },
    liquidPhase: skyUniform.phase,
    outputSize: { value: new THREE.Vector2() },
    ring: { value: new THREE.Vector2() },
    diameter: { value: 30 },
    night: { value: 0 },
    span: { value: 770 },
    closing: { value: 0 },
    tubeRadius: { value: helloRadius },
  };
  const glassMaterial = new THREE.ShaderMaterial({
    uniforms: glassUniform,
    vertexShader: glassVertex,
    fragmentShader: glassFragment,
  });
  const greetings = helloGreetings();
  const mainWord = new THREE.Mesh(greetings.geometry, glassMaterial);
  const footerGeom = footerGeometry();
  footerGeom.setAttribute("targetPos", footerGeom.getAttribute("position"));
  footerGeom.setAttribute("targetNormal", footerGeom.getAttribute("normal"));
  const closingWord = new THREE.Mesh(footerGeom, glassMaterial);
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
    elapsed = 0,
    greetingIndex = 0,
    greetingTimer = 0,
    heroMorph = 0;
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
  root.classList.remove("no-stage");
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
    const logoOpacity = THREE.MathUtils.lerp(
      showingFooter ? 0.68 : 0.74 + 0.065 * spin.spark,
      0.42,
      lightLevel,
    );
    techLogos.update(
      elapsed,
      section.width,
      section.height,
      center,
      reduced ? 0 : logoOpacity,
    );
    heroRig.visible = arrow.visible = showingHero;
    closingWord.visible = showingFooter;
    if (showingHero && !reduced && introTime >= 1.35) {
      greetingTimer += dt;
      const holdSeconds = 2.8;
      const morphSeconds = 1.25;
      if (greetingTimer > holdSeconds) {
        heroMorph = Math.min(1, (greetingTimer - holdSeconds) / morphSeconds);
        if (heroMorph >= 1) {
          greetingIndex = (greetingIndex + 1) % greetings.frames.length;
          const nextIndex = (greetingIndex + 1) % greetings.frames.length;
          const currentFrame = greetings.frames[greetingIndex];
          const nextFrame = greetings.frames[nextIndex];
          greetings.geometry.setAttribute("position", currentFrame.position);
          greetings.geometry.setAttribute("normal", currentFrame.normal);
          greetings.geometry.setAttribute("targetPos", nextFrame.position);
          greetings.geometry.setAttribute("targetNormal", nextFrame.normal);
          anchor.setAttribute(
            "aria-label",
            `Glass lettering reading ${currentFrame.label}. Drag or use the left and right arrow keys to rotate.`,
          );
          heroMorph = 0;
          greetingTimer = 0;
        }
      }
    } else if (reduced && greetingIndex !== 0) {
      greetingIndex = 0;
      greetingTimer = 0;
      heroMorph = 0;
      greetings.geometry.setAttribute("position", greetings.frames[0].position);
      greetings.geometry.setAttribute("normal", greetings.frames[0].normal);
      greetings.geometry.setAttribute("targetPos", greetings.frames[1].position);
      greetings.geometry.setAttribute("targetNormal", greetings.frames[1].normal);
    }
    wakeUniforms.morph.value = showingHero && !reduced ? heroMorph : 0;
    wakeUniforms.morphWaveTime.value = elapsed;
    const object = showingHero ? heroRig : closingWord;
    const basis = showingHero ? 782 : footerLettering.width;
    const radius = showingHero ? helloRadius : footerLettering.radius;
    glassUniform.closing.value = showingHero ? 0 : 1;
    glassUniform.tubeRadius.value = radius;
    place(object, item, viewport, basis);
    const floatAmp = reduced ? 0 : Math.min(item.height * 0.036, 12);
    const floatPhase = elapsed * 1.35 + (showingHero ? 0 : 0.9);
    object.position.y += Math.sin(floatPhase) * floatAmp;
    const flip = updateFlip(showingHero, section.top, viewport.height, dt, reduced);
    const floatSwayZ = reduced ? 0 : Math.cos(floatPhase) * 0.015;
    const floatTiltX = reduced ? 0 : Math.sin(elapsed * 0.95) * 0.024;
    const tiltY = showingHero ? flip + spin.angle + 0.12 * px : 0.22 * px;
    const tiltX = (showingHero ? -0.04 : flip) - 0.13 * py + floatTiltX;
    object.rotation.set(tiltX, tiltY, (showingHero ? 0.002 : 0.003) + floatSwayZ, "YXZ");
    glassUniform.span.value = basis;
    glassUniform.diameter.value =
      (item.width / basis) * (2 * radius) * renderer.getPixelRatio();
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
    stars.render(renderer, faceScene, camera, arrow, viewport, item.width, lightLevel, showingFooter);
    // The sky contributes colour while logos retain alpha and high contrast in the backdrop target.
    skyUniform.backdropAlpha.value = 0;
    techLogos.setFade(reduced ? 0 : 0.96);
    renderer.setRenderTarget(fbo);
    renderer.clear();
    renderer.render(backScene, camera);
    techLogos.setFade(reduced ? 0 : logoOpacity);
    skyUniform.backdropAlpha.value = 1;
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
  return ready;
}
