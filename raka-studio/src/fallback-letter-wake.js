const svgNS = "http://www.w3.org/2000/svg";

// Apply the sky's small flow map after the sprite's CSS flip. The field stays
// aligned with the cursor even when the word is foreshortened or scrolled.
export function createLetterWake(flow) {
  const map = document.createElement("canvas");
  map.width = flow.width;
  map.height = flow.height;
  const ctx = map.getContext("2d");
  if (!ctx) return { update() {}, clear() {} };
  const pixels = ctx.createImageData(map.width, map.height);

  function node(tag, attrs) {
    const el = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  }
  const svg = node("svg", { width: 0, height: 0, "aria-hidden": true });
  svg.style.position = "absolute";
  const filter = node("filter", {
    id: "letter-wake",
    filterUnits: "userSpaceOnUse",
    primitiveUnits: "userSpaceOnUse",
    "color-interpolation-filters": "sRGB",
  });
  const image = node("feImage", { preserveAspectRatio: "none", result: "wake" });
  const warp = node("feDisplacementMap", {
    in: "SourceGraphic", in2: "wake", xChannelSelector: "R", yChannelSelector: "G",
  });
  filter.append(image, warp);
  svg.append(filter);
  document.body.append(svg);

  let active = null;
  function clear() {
    active?.classList.remove("has-letter-wake");
    active = null;
  }

  function update(word, section) {
    if (!flow.active || !word) { clear(); return; }
    const box = word.getBoundingClientRect();
    const reach = Math.min(box.width * .065, Math.min(section.width, section.height) * .085, 52);
    // The map stores +Y upward, and feDisplacementMap samples backward
    // from each displayed pixel to its source. Invert row order and red.
    for (let row = 0; row < map.height; row++) {
      let src = 4 * (map.height - 1 - row) * map.width;
      let dst = 4 * row * map.width;
      for (let x = 0; x < map.width; x++, src += 4, dst += 4) {
        pixels.data[dst] = 255 - flow.data[src];
        pixels.data[dst + 1] = flow.data[src + 1];
        pixels.data[dst + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    const pad = Math.ceil(reach + .36 * Math.max(box.width, box.height));
    filter.setAttribute("x", -pad);
    filter.setAttribute("y", -pad);
    filter.setAttribute("width", box.width + 2 * pad);
    filter.setAttribute("height", box.height + 2 * pad);
    image.setAttribute("x", section.left - box.left);
    image.setAttribute("y", section.top - box.top);
    image.setAttribute("width", section.width);
    image.setAttribute("height", section.height);
    image.setAttribute("href", map.toDataURL());
    warp.setAttribute("scale", 2 * reach);
    if (active !== word) {
      clear();
      active = word;
      active.classList.add("has-letter-wake");
    }
  }
  return { update, clear };
}
