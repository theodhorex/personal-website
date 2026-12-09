import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function tube(pathString, radius, map, samples = 200) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pathString);
  const length = path.getTotalLength(),
    points = [];
  for (let k = 0; k <= samples; k++) {
    const f = k / samples,
      p = path.getPointAtLength(f * length);
    points.push(map(p.x, p.y, f));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  // Three uses a separate arc-length lookup for TubeGeometry. Keep the
  // sampling dense at tight loops so the rounded ascenders do not get faceted.
  curve.arcLengthDivisions = Math.max(256, samples * 3);
  const radial = samples > 150 ? 48 : 32;
  const shape = new THREE.TubeGeometry(curve, samples, radius, radial, false);
  const ends = [points[0], points[points.length - 1]].map((p) =>
    new THREE.SphereGeometry(radius, radial, 22).translate(p.x, p.y, p.z),
  );
  return [shape, ...ends];
}
export function helloGeometry() {
  // Separate the upstroke at the foot of the h so each brush end stays round.
  const downstroke =
    "M268 482 C324 455 392 388 424 320 C443 280 415 284 399 301 C366 334 348 422 329 506";
  const joined =
    "M329 506 C343 464 362 420 392 411 C439 390 449 427 437 461 C422 508 445 530 484 507 C523 486 553 458 563 433 C574 404 545 394 525 411 C495 434 490 469 506 492 C526 528 579 522 613 492 C651 462 690 389 704 329 C713 282 697 284 684 299 C655 327 629 415 631 464 C631 508 651 523 681 513 C726 497 776 399 799 332 C813 290 807 282 791 295 C760 321 734 414 739 466 C742 516 762 526 793 509 C817 496 833 467 845 446 C860 415 886 403 909 414 C945 431 934 484 906 505 C879 526 849 510 846 481 C841 447 864 417 889 411 C924 400 949 436 995 415";
  function stroke(path, start, end, samples) {
    return tube(path, 23.5, (x, y, t) => {
      const distance = THREE.MathUtils.lerp(start, end, t);
      const depth = 12 * Math.sin(distance * 23 - 1.1) + 5 * Math.cos(distance * 39);
      return new THREE.Vector3(x - 633, 404 - y, depth);
    }, samples);
  }
  return mergeGeometries([
    ...stroke(downstroke, 0, 0.17, 160),
    ...stroke(joined, 0.17, 1, 640),
  ]);
}
const capitals = {
  C: ["M57 12 C43 -2 10 0 7 39 C3 81 22 102 57 84"],
  R: ["M9 90 V12 Q21 5 36 5 C72 5 76 50 38 54 H12", "M34 52 Q49 68 62 90"],
  A: ["M4 92 Q21 34 29 12 Q34 -1 40 12 Q48 30 65 92", "M16 60 Q34 54 52 57"],
  F: ["M9 90 V18 Q9 10 17 9 Q34 6 61 5", "M11 50 Q30 46 52 47"],
  T: ["M3 8 Q32 5 64 5", "M35 9 Q33 41 34 90"],
  S: ["M59 12 C36 -3 5 4 9 29 C12 47 56 47 60 68 C66 96 26 100 6 86"],
  E: ["M59 7 Q27 6 14 8 Q9 9 9 19 V79 Q9 90 18 90 Q38 92 60 90", "M11 49 Q31 46 52 48"],
};
export function footerGeometry() {
  const parts = [];
  function pen(path, dx, dy, radius, z) {
    parts.push(...tube(path, radius, (x, y) => new THREE.Vector3(
      dx + x, 124 - dy - y, z + 2.8 * Math.sin((x + y) * .034),
    ), 70));
  }
  for (const [row, y] of [["CRAFT", 5], ["TASTE", 143]]) {
    [...row].forEach((letter, i) => {
      for (const path of capitals[letter]) pen(path, -184 + i * 76, y, 16.8, 0);
    });
  }
  // The two rows of block capitals frame a smaller joined script.
  pen("M5 143 C10 127 26 105 44 111 C63 120 47 160 29 172 C10 181 -1 171 5 150 C12 127 29 109 47 110 M52 111 Q28 204 69 158 C87 136 96 107 99 111 C99 119 88 159 88 172 C104 143 120 107 136 111 C157 118 115 180 145 172 Q156 169 170 145 C174 124 189 108 204 110 C224 113 216 148 200 165 C180 185 157 181 168 146 C178 117 213 101 225 76 C247 34 265 46 249 87 C233 123 210 144 211 166 C211 184 226 179 241 158", -122, 0, 11.4, 21);
  return mergeGeometries(parts);
}
export function arrowModel() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.47, 0.49);
  shape.quadraticCurveTo(-0.53, 0.53, -0.49, 0.36);
  shape.lineTo(-0.22, -0.45);
  shape.quadraticCurveTo(-0.18, -0.57, -0.1, -0.47);
  shape.lineTo(0.065, -0.17);
  shape.lineTo(0.43, -0.1);
  shape.quadraticCurveTo(0.57, -0.07, 0.45, 0.02);
  shape.lineTo(-0.47, 0.49);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.034,
    bevelSize: 0.034,
    bevelSegments: 4,
    curveSegments: 12,
  });
  return new THREE.Mesh(
    geo,
    new THREE.MeshPhongMaterial({
      color: 0x419aee,
      shininess: 78,
      specular: 0xa8d6ff,
    }),
  );
}
export function stickers() {
  const atlas = document.createElement("canvas");
  atlas.width = 768;
  atlas.height = 128;
  const c = atlas.getContext("2d");
  // Six die-cut designs share a texture. A pale paper rim keeps their silhouettes
  // distinct when they pass behind the glass in either theme.
  const designs = [
    [
      "M0 49 C-10 36 -57 10 -52 -17 C-47 -45 -18 -55 0 -28 C18 -55 49 -44 52 -19 C58 9 15 39 0 49Z",
      "#ff3365",
      "#902a86",
    ],
    [
      "M0 -55 L14 -19 L51 -13 L25 12 L31 50 L0 32 L-34 50 L-26 11 L-53 -13 L-15 -20 Z",
      "#ffc32d",
      "#ff851b",
    ],
    ["M-52 0 A52 52 0 1 1 52 0 A52 52 0 1 1 -52 0 Z", "#ffd793", "#ffaa40"],
    [
      "M-47 -25 Q-18 -47 19 -37 Q58 -36 53 -3 Q48 27 15 37 Q-19 47 -45 34 Q-62 22 -51 -4Z",
      "#d8ff51",
      "#75e268",
    ],
    [
      "M-43 -48 H-23 V-36 H-10 V-24 H2 V-13 H15 V-1 H30 V10 H44 V23 H11 L24 46 L6 54 L-9 26 L-29 45 L-29 25 L-43 38Z",
      "#f3f4ff",
      "#9cadff",
    ],
    [
      "M-10 -48 C-1 -61 15 -55 16 -36 C35 -53 51 -43 44 -25 C65 -27 65 -6 46 2 C66 13 53 33 33 26 C39 49 18 54 8 37 C-1 60 -21 55 -23 35 C-45 48 -58 27 -39 13 C-64 7 -59 -15 -39 -16 C-56 -35 -37 -51 -20 -37 Z",
      "#e9bcff",
      "#ba87f7",
    ],
  ];
  for (const [j, [outline, light, dark]] of designs.entries()) {
    c.save();
    c.translate(j * 128 + 64, 64);
    const shape = new Path2D(outline);
    const tint = c.createLinearGradient(-23, -38, 26, 59);
    tint.addColorStop(0, light);
    tint.addColorStop(1, dark);
    c.lineJoin = "round";
    c.lineWidth = 7;
    c.strokeStyle = "#fcf2d9";
    c.stroke(shape);
    c.fillStyle = tint;
    c.fill(shape);
    c.lineWidth = 1.2;
    c.strokeStyle = "#332d5066";
    c.stroke(shape);
    c.fillStyle = "#252234";
    c.strokeStyle = "#252234";
    if (j === 1 || j === 2 || j === 5) {
      for (const x of [-11, 11]) {
        c.beginPath();
        c.ellipse(x, -4, 3.7, 8.4, -0.12, 0, Math.PI * 2);
        c.fill();
      }
      if (j === 2) {
        c.lineWidth = 3.6;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-23, 11);
        c.bezierCurveTo(-13, 35, 16, 33, 25, 8);
        c.stroke();
      }
    } else if (j === 3) {
      c.rotate(-0.19);
      c.font = "italic 900 32px sans-serif";
      c.textAlign = "center";
      c.fillText("Rasa", 0, 9);
    } else if (j === 4) {
      c.strokeStyle = "#455ddd";
      c.lineWidth = 3.5;
      c.stroke(shape);
    } else {
      c.strokeStyle = "#fff9";
      c.lineWidth = 3.5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-40, -18);
      c.quadraticCurveTo(-37, -33, -24, -33);
      c.stroke();
    }
    c.restore();
  }
  const map = new THREE.CanvasTexture(atlas);
  const geo = new THREE.PlaneGeometry(1, 1);
  const count = 6;
  const tile = new Float32Array([1, 0, 2, 4, 5, 3]);
  geo.setAttribute("tile", new THREE.InstancedBufferAttribute(tile, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: map }, fade: { value: 1 } },
    vertexShader:
      "attribute float tile;varying vec2 st;void main(){st=vec2((tile+uv.x)/6.,uv.y);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader:
      "uniform sampler2D map;uniform float fade;varying vec2 st;void main(){vec4 c=texture2D(map,st);if(c.a<.02)discard;gl_FragColor=vec4(c.rgb,c.a*fade);}",
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  return {
    mesh,
    update(seconds, w, h, center, alpha) {
      mesh.visible = alpha > 0.05;
      mat.uniforms.fade.value = alpha;
      if (!mesh.visible) return;
      const cadence = 1.43;
      const lifetime = 7.65;
      for (let i = 0; i < count; i++) {
        // Start above the stage. Staggered births leave most of the sky clear
        // while a sticker occasionally crosses the front-facing strokes.
        const age = (seconds - .65 - i * cadence) % (count * cadence);
        if (age < 0 || age > lifetime) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const t = age / lifetime;
        const cycle = Math.floor((seconds - .65 - i * cadence) / (count * cadence));
        const lane = Math.sin(i * 64.023 + cycle * 33.73 - 1.32);
        const wobble = .047 * Math.sin(t*4.2 + i);
        const size = Math.min(w * .14, 125) * (.9 + .12 * Math.cos(i));
        dummy.position.set(
          (lane * (w / h < .8 ? .39 : .34) + wobble) * w,
          center + h * (.60 - .43 * t - .87 * t * t),
          -60 + i,
        );
        dummy.rotation.set(.14 * Math.sin(i + t * 6), .36 * Math.sin(t * 5 + i),
          t * (i % 2 ? 1.8 : -1.5) + i * 2.1);
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
