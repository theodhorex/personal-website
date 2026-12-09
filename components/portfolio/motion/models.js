import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { footerLettering } from "../footer-lettering.js";
import { techLogoPaths } from "./tech-logo-paths.js";

function tube(pathString, radius, map, samples = 160) {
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
  curve.arcLengthDivisions = Math.max(192, samples * 2);
  const radial = samples > 120 ? 28 : 22;
  const shape = new THREE.TubeGeometry(curve, samples, radius, radial, false);
  const ends = [points[0], points[points.length - 1]].map((p) =>
    new THREE.SphereGeometry(radius, radial, 16).translate(p.x, p.y, p.z),
  );
  return [shape, ...ends];
}
export const helloRadius = 25.5;

const greetingCurves = [
  {
    label: "hello",
    accent:
      "M268 482 C324 455 392 388 424 320 C443 280 415 284 399 301 C366 334 348 422 329 506",
    joined:
      "M329 506 C343 464 362 420 392 411 C439 390 449 427 437 461 C422 508 445 530 484 507 C523 486 553 458 563 433 C574 404 545 394 525 411 C495 434 490 469 506 492 C526 528 579 522 613 492 C651 462 690 389 704 329 C713 282 697 284 684 299 C655 327 629 415 631 464 C631 508 651 523 681 513 C726 497 776 399 799 332 C813 290 807 282 791 295 C760 321 734 414 739 466 C742 516 762 526 793 509 C817 496 833 467 845 446 C860 415 886 403 909 414 C945 431 934 484 906 505 C879 526 849 510 846 481 C841 447 864 417 889 411 C924 400 949 436 995 415",
  },
  {
    label: "halo",
    accent:
      "M268 482 C324 455 392 388 424 320 C443 280 415 284 399 301 C366 334 348 422 329 506",
    joined:
      "M329 506 C343 464 362 420 392 411 C439 390 449 427 437 461 C422 508 446 524 482 504 C500 494 514 470 526 446 C546 406 588 400 614 420 C590 394 526 410 520 468 C515 516 572 526 604 486 C616 470 622 440 624 418 C614 460 612 502 640 514 C676 526 725 478 756 420 C782 372 798 320 794 294 C789 278 773 288 759 312 C736 355 721 430 726 476 C731 516 755 524 786 506 C810 492 827 462 840 442 C856 413 882 403 905 414 C941 431 930 484 902 505 C875 526 845 510 842 481 C837 447 860 417 885 411 C920 400 949 436 992 415",
  },
  {
    label: "hola",
    accent:
      "M274 482 C330 455 398 388 430 320 C449 280 421 284 405 301 C372 334 354 422 335 506",
    joined:
      "M335 506 C349 464 368 420 398 411 C445 390 455 427 443 461 C428 508 451 526 484 505 C502 492 518 465 528 444 C543 413 569 403 592 414 C628 431 617 484 589 505 C562 526 532 510 529 481 C524 447 547 417 572 411 C602 403 630 438 660 432 C693 424 724 365 736 320 C745 282 729 284 716 299 C689 329 665 414 668 464 C670 508 696 524 732 507 C752 496 766 472 778 448 C798 408 840 400 866 420 C842 394 778 410 772 468 C767 516 824 526 856 486 C868 470 874 440 876 418 C866 460 866 502 894 514 C924 526 958 490 988 435",
  },
  {
    label: "ciao",
    accent: "M538 338 C544 330 554 332 550 342 C546 350 534 346 538 338",
    joined:
      "M436 426 C408 400 364 414 352 454 C340 494 368 522 412 513 C450 505 488 468 520 412 C500 456 490 498 514 514 C536 526 562 498 584 450 C604 408 646 400 672 420 C648 394 584 410 578 468 C573 516 630 526 662 486 C674 470 680 440 682 418 C672 460 672 502 700 514 C728 526 756 492 776 444 C791 413 817 403 840 414 C876 431 865 484 837 505 C810 526 780 510 777 481 C772 447 795 417 820 411 C855 400 881 436 922 415",
  },
  {
    label: "salut",
    accent: "M840 362 C886 358 928 352 970 350",
    joined:
      "M286 502 C314 488 344 442 358 408 C372 388 392 418 394 456 C396 496 360 522 324 512 C356 518 390 500 418 450 C438 410 482 400 508 420 C484 394 420 410 414 468 C409 516 466 526 498 486 C510 470 516 440 518 418 C508 460 510 502 538 514 C570 526 610 480 640 422 C666 370 682 318 678 292 C673 276 657 286 643 310 C620 353 605 428 610 474 C615 514 640 524 670 504 C690 490 710 454 722 416 C710 454 702 496 722 512 C744 526 776 494 792 420 C780 456 774 496 794 512 C818 526 854 492 878 424 C904 344 922 290 926 284 C906 346 884 446 890 488 C894 518 924 520 954 484",
  },
  {
    label: "olá",
    accent: "M802 350 C828 328 854 308 874 298",
    joined:
      "M392 480 C387 446 410 416 435 410 C471 402 488 436 478 474 C468 510 430 524 406 504 C386 488 388 450 414 434 C448 424 498 442 532 432 C570 420 600 360 612 318 C621 282 605 284 592 299 C565 329 541 414 544 464 C546 508 572 524 606 507 C628 496 642 472 654 448 C674 408 716 400 742 420 C718 394 654 410 648 468 C643 516 700 526 732 486 C744 470 750 440 752 418 C742 460 742 502 770 514 C800 526 838 490 870 435",
  },
];

function buildGreetingGeometry({ accent, joined }) {
  function stroke(path, start, end, samples) {
    return tube(path, helloRadius, (x, y, t) => {
      const distance = THREE.MathUtils.lerp(start, end, t);
      const depth = 12 * Math.sin(distance * 23 - 1.1) + 5 * Math.cos(distance * 39);
      return new THREE.Vector3(x - 633, 404 - y, depth);
    }, samples);
  }
  const parts = [
    ...stroke(accent, 0, 0.17, 90),
    ...stroke(joined, 0.17, 1, 320),
  ];
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

export function helloGreetings() {
  const base = buildGreetingGeometry(greetingCurves[0]);
  const frames = greetingCurves.map((curve, index) => {
    const geom = index === 0 ? base : buildGreetingGeometry(curve);
    const frame = {
      label: curve.label,
      position: geom.getAttribute("position"),
      normal: geom.getAttribute("normal"),
    };
    if (index > 0) geom.dispose();
    return frame;
  });
  base.setAttribute("targetPos", frames[1].position);
  base.setAttribute("targetNormal", frames[1].normal);
  return { geometry: base, frames };
}
export function footerGeometry() {
  const { width, height, radius, strokes } = footerLettering;
  const parts = strokes.flatMap(({ path, x, y }) =>
    tube(path, radius, (px, py) => {
      const pxCentered = px + x - width / 2;
      const pyCentered = height / 2 - py - y;
      const depth = 1.9 * Math.sin(pxCentered * 0.075 + pyCentered * 0.06);
      return new THREE.Vector3(pxCentered, pyCentered, depth);
    }, 44),
  );
  const geometry = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return geometry;
}
function starShape(cx, cy, outerR, innerR, tilt = 0.13) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = Math.PI / 2 + tilt - (i * Math.PI) / 5;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      outer: i % 2 === 0,
    });
  }
  const shape = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i + pts.length - 1) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const len1 = Math.hypot(dx1, dy1) || 1;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len2 = Math.hypot(dx2, dy2) || 1;
    const pull = curr.outer ? outerR * 0.15 : innerR * 0.28;
    const ax = curr.x - (dx1 / len1) * pull;
    const ay = curr.y - (dy1 / len1) * pull;
    const bx = curr.x + (dx2 / len2) * pull;
    const by = curr.y + (dy2 / len2) * pull;
    if (i === 0) shape.moveTo(ax, ay);
    else shape.lineTo(ax, ay);
    shape.quadraticCurveTo(curr.x, curr.y, bx, by);
  }
  shape.closePath();
  return shape;
}

export function arrowModel() {
  const group = new THREE.Group();
  const cx = -0.24;
  const cy = -0.11;

  // Coral-red 3-prong comet tail (back layer)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.19, -0.02);
  tailShape.quadraticCurveTo(0.03, 0.26, 0.36, 0.34);
  tailShape.quadraticCurveTo(0.27, 0.25, 0.21, 0.19);
  tailShape.quadraticCurveTo(0.35, 0.22, 0.48, 0.21);
  tailShape.quadraticCurveTo(0.32, 0.13, 0.24, 0.07);
  tailShape.quadraticCurveTo(0.32, 0.06, 0.39, 0.02);
  tailShape.quadraticCurveTo(0.28, -0.01, 0.23, -0.06);
  tailShape.quadraticCurveTo(0.06, -0.09, -0.12, -0.23);
  tailShape.closePath();

  const tailMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 16,
    }),
    new THREE.MeshPhongMaterial({
      color: 0xf16660,
      shininess: 78,
      specular: 0xffc6bf,
    }),
  );
  tailMesh.position.z = -0.055;

  // Warm golden 2-prong inner flame (mid layer)
  const flameShape = new THREE.Shape();
  flameShape.moveTo(-0.16, -0.04);
  flameShape.quadraticCurveTo(0.0, 0.13, 0.17, 0.18);
  flameShape.quadraticCurveTo(0.07, 0.09, 0.01, 0.04);
  flameShape.quadraticCurveTo(0.11, 0.05, 0.19, 0.01);
  flameShape.quadraticCurveTo(0.05, -0.06, -0.11, -0.21);
  flameShape.closePath();

  const flameMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(flameShape, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 4,
      curveSegments: 16,
    }),
    new THREE.MeshPhongMaterial({
      color: 0xffcb47,
      shininess: 78,
      specular: 0xfff3b8,
    }),
  );
  flameMesh.position.z = -0.012;

  // Sculpted amber-orange star border
  const rimMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape(cx, cy, 0.281, 0.148), {
      depth: 0.066,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.025,
      bevelSegments: 4,
      curveSegments: 16,
    }),
    new THREE.MeshPhongMaterial({
      color: 0xf59d1a,
      shininess: 74,
      specular: 0xffe194,
    }),
  );
  rimMesh.position.z = 0.048;

  // Front golden star body
  const starMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape(cx, cy, 0.244, 0.128), {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 4,
      curveSegments: 16,
    }),
    new THREE.MeshPhongMaterial({
      color: 0xffd554,
      shininess: 82,
      specular: 0xfff8d1,
    }),
  );
  starMesh.position.z = 0.066;

  group.add(tailMesh, flameMesh, rimMesh, starMesh);
  const center = new THREE.Vector3();
  new THREE.Box3().setFromObject(group).getCenter(center);
  for (const child of group.children) {
    child.position.x -= center.x;
    child.position.y -= center.y;
    child.position.z -= center.z;
  }
  group.scale.setScalar(1.08);
  return group;
}
export function fallingTechLogos() {
  const count = techLogoPaths.length;
  const tileSize = 128;
  const atlas = document.createElement("canvas");
  atlas.width = count * tileSize;
  atlas.height = tileSize;
  const ctx = atlas.getContext("2d");

  // Give each tech badge a die-cut sticker rim so silhouettes stay crisp over the sky and through glass.
  techLogoPaths.forEach(({ path, ink, plate, rim }, index) => {
    ctx.save();
    ctx.translate(index * tileSize, 0);
    ctx.beginPath();
    ctx.roundRect(7, 7, 114, 114, 29);
    ctx.fillStyle = rim;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#2b375e44";
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(14, 14, 100, 100, 23);
    ctx.fillStyle = plate;
    ctx.fill();

    ctx.translate(30, 30);
    ctx.scale(2.8333, 2.8333);
    ctx.fillStyle = ink;
    ctx.fill(new Path2D(path));
    ctx.restore();
  });

  const map = new THREE.CanvasTexture(atlas);
  const geo = new THREE.PlaneGeometry(1, 1);
  const tile = Float32Array.from(techLogoPaths, (_, index) => index);
  geo.setAttribute("tile", new THREE.InstancedBufferAttribute(tile, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { map: { value: map }, fade: { value: 1 } },
    vertexShader:
      `attribute float tile;
      varying vec2 st;
      void main() {
        st = vec2((tile + uv.x) / ${count.toFixed(1)}, uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader:
      "uniform sampler2D map;uniform float fade;varying vec2 st;void main(){vec4 c=texture2D(map,st);if(c.a<.02)discard;gl_FragColor=vec4(c.rgb,c.a*fade);}",
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  return {
    mesh,
    setFade(alpha) {
      mat.uniforms.fade.value = alpha;
    },
    update(seconds, w, h, center, alpha) {
      mesh.visible = alpha > 0.05;
      mat.uniforms.fade.value = alpha;
      if (!mesh.visible) return;
      const cadence = 1.43;
      const lifetime = 7.65;
      for (let i = 0; i < count; i++) {
        // Stagger the logos so their paths leave most of the sky clear.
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
        const size = Math.min(w * .14, 112) * (.9 + .12 * Math.cos(i));
        dummy.position.set(
          (lane * (w / h < .8 ? .39 : .34) + wobble) * w,
          center + h * (.60 - .43 * t - .87 * t * t),
          -60 + i,
        );
        dummy.rotation.set(
          .11 * Math.sin(i + t * 6),
          .24 * Math.sin(t * 5 + i),
          .29 * Math.sin(t * 4.1 + i),
        );
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
