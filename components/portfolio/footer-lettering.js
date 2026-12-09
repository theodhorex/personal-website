export const footerSlogan = "Build Beyond";

const glyphs = {
  B: {
    width: 54,
    paths: ["M0 69 V1 H27 C59 1 58 33 27 34 H0", "M27 34 C62 34 61 69 27 69 H0"],
  },
  U: {
    width: 54,
    paths: ["M0 1 V42 C0 77 54 77 54 42 V1"],
  },
  I: {
    width: 30,
    paths: ["M0 1 H30", "M15 1 V69", "M0 69 H30"],
  },
  L: {
    width: 46,
    paths: ["M0 1 V69 H46"],
  },
  D: {
    width: 56,
    paths: ["M0 69 V1 H21 C68 1 68 69 21 69 H0"],
  },
  E: {
    width: 50,
    paths: ["M50 1 H0 V69 H50", "M0 34 H41"],
  },
  Y: {
    width: 54,
    paths: ["M0 1 L27 37 L54 1", "M27 37 V69"],
  },
  O: {
    width: 58,
    paths: ["M29 1 C67 1 67 69 29 69 C-9 69 -9 1 29 1 Z"],
  },
  N: {
    width: 52,
    paths: ["M0 69 V1", "M0 1 L52 69", "M52 69 V1"],
  },
};

const width = 524;
const height = 216;
const spacing = 30;
const strokes = footerSlogan.toUpperCase().split(" ").flatMap((word, row) => {
  const letters = Array.from(word, (letter) => glyphs[letter]);
  const rowWidth = letters.reduce((sum, letter) => sum + letter.width, 0) + (letters.length - 1) * spacing;
  let x = (width - rowWidth) / 2;
  const y = 24 + row * 98;
  return letters.flatMap((letter) => {
    const paths = letter.paths.map((path) => ({ path, x, y }));
    x += letter.width + spacing;
    return paths;
  });
});

export const footerLettering = { width, height, radius: 11.4, strokes };
