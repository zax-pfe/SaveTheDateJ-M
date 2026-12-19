// Noise reveal of a line of text, formerly used by the Loader (unused since the split-lines
// loader; kept so the validated noise effect can come back): the noise pattern, and how a line
// moves and darkens while it appears.

// How a line appears, over DURATION (s): the noise reveals it, it rises from RISE (share of its
// height) below its place in RISE_DURATION (s), keeps going up by DRIFT at the pace of the noise,
// and darkens from OPACITY_START (grey) to full opacity.
export const APPEAR = {
  duration: 1,
  rise: 10,
  riseDuration: 0.2,
  drift: 0.2,
  opacityStart: 0.55,
};

// Noise, sizes in CSS px as [width, height]: much wider than tall, so it makes horizontal streaks.
// GRAIN: random rectangles. BLOTCH: smooth simplex blotches. GRAIN_MIX: share of the grain (0..1).
const GRAIN = [30, 10];
const BLOTCH = [35, 10];
const GRAIN_MIX = 0.5;

export const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
export const easeInOut = (value) => (value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2);
const easeOut = (value) => 1 - (1 - value) ** 3;

// State of a line `time` seconds after it started appearing:
// reveal (0 = hidden, 1 = shown), rise (offset down, share of its height), opacity.
export function appearance(time) {
  const reveal = easeInOut(clamp01(time / APPEAR.duration));
  const riseArrival = easeOut(clamp01(time / APPEAR.riseDuration));
  const darkening = easeOut(clamp01(time / APPEAR.duration));
  return {
    reveal,
    rise: APPEAR.rise * (1 - riseArrival) + APPEAR.drift * (1 - reveal),
    opacity: APPEAR.opacityStart + (1 - APPEAR.opacityStart) * darkening,
  };
}

// 2D simplex noise (Stefan Gustavson's), about -1..1. Its permutation is shuffled on each load.
const PERMUTATION = (() => {
  const values = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return [...values, ...values];
})();
const GRADIENTS = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

function simplex(x, y) {
  const skew = (x + y) * F2;
  const i = Math.floor(x + skew);
  const j = Math.floor(y + skew);
  const unskew = (i + j) * G2;
  const x0 = x - (i - unskew);
  const y0 = y - (j - unskew);
  const [i1, j1] = x0 > y0 ? [1, 0] : [0, 1];
  const corners = [
    [x0, y0, 0, 0],
    [x0 - i1 + G2, y0 - j1 + G2, i1, j1],
    [x0 - 1 + 2 * G2, y0 - 1 + 2 * G2, 1, 1],
  ];

  let total = 0;
  for (const [cx, cy, di, dj] of corners) {
    const falloff = 0.5 - cx * cx - cy * cy;
    if (falloff <= 0) continue;
    const [gx, gy] = GRADIENTS[PERMUTATION[((i + di) & 255) + PERMUTATION[(j + dj) & 255]] % 8];
    total += falloff ** 4 * (gx * cx + gy * cy);
  }
  return 70 * total;
}

// A threshold per pixel of a `width` × `height` box (CSS px), 0..1, from the average of grain and
// blotches (like averaging two channels of a noise texture). A pixel is shown once the reveal
// progress passes its threshold.
export function createNoiseThresholds(width, height) {
  const grainColumns = Math.ceil(width / GRAIN[0]);
  const grain = Array.from({ length: grainColumns * Math.ceil(height / GRAIN[1]) }, Math.random);
  const thresholds = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = grain[Math.floor(y / GRAIN[1]) * grainColumns + Math.floor(x / GRAIN[0])];
      const blotch = simplex(x / BLOTCH[0], y / BLOTCH[1]) * 0.5 + 0.5;
      thresholds[y * width + x] = cell * GRAIN_MIX + blotch * (1 - GRAIN_MIX);
    }
  }

  // Averaging two noises squeezes the values toward the middle: very few pixels near 0, so the
  // start of a reveal showed nothing. Each threshold becomes its rank (0..1): same order, so the
  // same shapes, but evenly spread, so at progress p a share p of the pixels is shown.
  const order = Uint32Array.from(thresholds.keys()).sort((a, b) => thresholds[a] - thresholds[b]);
  const ranks = new Float32Array(thresholds.length);
  order.forEach((pixel, rank) => {
    ranks[pixel] = rank / (order.length - 1);
  });

  return ranks;
}
