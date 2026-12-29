/**
 * High-performance 100% client-side HTML5 Canvas pixel filter engine.
 * Supports 20 filters across Aesthetic, Retro & Color, and Lucu/Fun categories,
 * scaling spatial parameters proportionally so live preview and high-res capture match 1:1.
 */

export interface ApplyFilterOptions {
  filterId: string;
  /** 0 - 100 */
  intensity: number;
  /** Animation timestamp in seconds for live filters (wavy, rgbGlitch, kawaiiSparkle) */
  timeSec?: number;
}

// Reusable scratch buffer to avoid GC churn during 60fps live preview
let scratchBuffer: Uint8ClampedArray | null = null;
let downscaleBuffer: Uint8ClampedArray | null = null;

function getScratchBuffer(byteLength: number): Uint8ClampedArray {
  if (!scratchBuffer || scratchBuffer.length < byteLength) {
    scratchBuffer = new Uint8ClampedArray(byteLength);
  }
  return scratchBuffer;
}

function getDownscaleBuffer(byteLength: number): Uint8ClampedArray {
  if (!downscaleBuffer || downscaleBuffer.length < byteLength) {
    downscaleBuffer = new Uint8ClampedArray(byteLength);
  }
  return downscaleBuffer;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Precompute Thermal 256-entry RGB LUT
const THERMAL_LUT = new Uint8Array(256 * 3);
(function initThermalLut() {
  const stops: Array<[number, number, number, number]> = [
    [0.0, 10, 8, 42],     // Deep Midnight Navy
    [0.22, 32, 62, 168],  // Cold Cobalt Blue
    [0.45, 178, 28, 118], // Infrared Magenta
    [0.68, 242, 96, 25],  // Warm Fiery Orange
    [0.88, 252, 228, 56], // Bright Solar Yellow
    [1.0, 255, 253, 245], // White Hot
  ];

  for (let i = 0; i < 256; i += 1) {
    const t = i / 255;
    let s0 = stops[0];
    let s1 = stops[stops.length - 1];
    for (let j = 0; j < stops.length - 1; j += 1) {
      if (t >= stops[j][0] && t <= stops[j + 1][0]) {
        s0 = stops[j];
        s1 = stops[j + 1];
        break;
      }
    }
    const localT = s1[0] > s0[0] ? (t - s0[0]) / (s1[0] - s0[0]) : 0;
    THERMAL_LUT[i * 3] = clampByte(lerp(s0[1], s1[1], localT));
    THERMAL_LUT[i * 3 + 1] = clampByte(lerp(s0[2], s1[2], localT));
    THERMAL_LUT[i * 3 + 2] = clampByte(lerp(s0[3], s1[3], localT));
  }
})();

// Precompute Cyber Duotone 256-entry RGB LUT (Deep Indigo -> Neon Violet -> Electric Mint)
const CYBER_LUT = new Uint8Array(256 * 3);
(function initCyberLut() {
  const stops: Array<[number, number, number, number]> = [
    [0.0, 18, 14, 48],
    [0.45, 128, 46, 178],
    [0.78, 244, 108, 208],
    [1.0, 108, 248, 226],
  ];
  for (let i = 0; i < 256; i += 1) {
    const t = i / 255;
    let s0 = stops[0];
    let s1 = stops[stops.length - 1];
    for (let j = 0; j < stops.length - 1; j += 1) {
      if (t >= stops[j][0] && t <= stops[j + 1][0]) {
        s0 = stops[j];
        s1 = stops[j + 1];
        break;
      }
    }
    const localT = s1[0] > s0[0] ? (t - s0[0]) / (s1[0] - s0[0]) : 0;
    CYBER_LUT[i * 3] = clampByte(lerp(s0[1], s1[1], localT));
    CYBER_LUT[i * 3 + 1] = clampByte(lerp(s0[2], s1[2], localT));
    CYBER_LUT[i * 3 + 2] = clampByte(lerp(s0[3], s1[3], localT));
  }
})();

// Classic 4-color GameBoy DMG Olive-Mint Palette
const GAMEBOY_PALETTE: Array<[number, number, number]> = [
  [15, 56, 15],
  [48, 98, 48],
  [139, 172, 15],
  [155, 188, 15],
];

// 4x4 Bayer Matrix normalized (-0.5 to +0.5)
const BAYER_4X4 = [
  -0.46875, 0.03125, -0.34375, 0.15625,
  0.28125, -0.21875, 0.40625, -0.09375,
  -0.28125, 0.21875, -0.40625, 0.09375,
  0.46875, -0.03125, 0.34375, -0.15625,
];

/** Bilinear sample from source RGBA buffer into destination index */
function sampleBilinear(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  fx: number,
  fy: number,
  dst: Uint8ClampedArray,
  dstIdx: number,
  blendT: number
) {
  const cx = fx < 0 ? 0 : fx > width - 1.001 ? width - 1.001 : fx;
  const cy = fy < 0 ? 0 : fy > height - 1.001 ? height - 1.001 : fy;

  const x0 = cx | 0;
  const y0 = cy | 0;
  const x1 = x0 + 1 < width ? x0 + 1 : x0;
  const y1 = y0 + 1 < height ? y0 + 1 : y0;

  const dx = cx - x0;
  const dy = cy - y0;
  const invDx = 1 - dx;
  const invDy = 1 - dy;

  const w00 = invDx * invDy;
  const w10 = dx * invDy;
  const w01 = invDx * dy;
  const w11 = dx * dy;

  const i00 = (y0 * width + x0) * 4;
  const i10 = (y0 * width + x1) * 4;
  const i01 = (y1 * width + x0) * 4;
  const i11 = (y1 * width + x1) * 4;

  const sr = src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11;
  const sg = src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11;
  const sb = src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11;

  if (blendT >= 0.999) {
    dst[dstIdx] = sr | 0;
    dst[dstIdx + 1] = sg | 0;
    dst[dstIdx + 2] = sb | 0;
  } else {
    dst[dstIdx] = (src[dstIdx] + (sr - src[dstIdx]) * blendT) | 0;
    dst[dstIdx + 1] = (src[dstIdx + 1] + (sg - src[dstIdx + 1]) * blendT) | 0;
    dst[dstIdx + 2] = (src[dstIdx + 2] + (sb - src[dstIdx + 2]) * blendT) | 0;
  }
}

/**
 * Main entry point: applies any of the 20 fotoabut filters directly onto a 2D Canvas context.
 * Handles both pixel-level ImageData transforms and procedural Canvas vector overlays (e.g. Kawaii Sparkle).
 */
export function applyCanvasFilter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: ApplyFilterOptions
): void {
  const { filterId, intensity, timeSec = 0 } = options;
  const amount = Math.max(0, Math.min(1, intensity / 100));

  if (filterId === 'normal' || amount <= 0.005 || width <= 1 || height <= 1) {
    return;
  }

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const scaleRef = Math.min(width, height) / 420;

  switch (filterId) {
    case 'dreamy-glow':
      applyDreamyGlow(data, width, height, amount);
      break;
    case 'soft-peach':
      applySoftPeach(data, amount);
      break;
    case 'matcha-film':
      applyMatchaFilm(data, amount);
      break;
    case 'clean-bright':
      applyCleanBright(data, amount);
      break;
    case 'ccd-2000s':
      applyCcd2000s(data, width, height, amount);
      break;
    case 'sunset-warmth':
      applySunsetWarmth(data, amount);
      break;
    case 'noir-contrast':
      applyNoirContrast(data, width, height, amount, timeSec);
      break;
    case 'vintage-sepia':
      applyVintageSepia(data, width, height, amount);
      break;
    case 'cyber-duotone':
      applyCyberDuotone(data, amount);
      break;
    case 'fisheye':
      applyRadialDistortion(data, width, height, amount, 'fisheye');
      break;
    case 'pinch':
      applyRadialDistortion(data, width, height, amount, 'pinch');
      break;
    case 'mirrorTwin':
      applyMirrorTwin(data, width, height, amount);
      break;
    case 'kaleidoscope':
      applyKaleidoscope(data, width, height, amount);
      break;
    case 'wavy':
      applyWavyJelly(data, width, height, amount, timeSec);
      break;
    case 'pixel8bit':
      applyPixel8Bit(data, width, height, amount, scaleRef);
      break;
    case 'comicPop':
      applyComicPopArt(data, width, height, amount, scaleRef);
      break;
    case 'rgbGlitch':
      applyRgbGlitch(data, width, height, amount, scaleRef, timeSec);
      break;
    case 'thermal':
      applyThermalVision(data, amount);
      break;
    case 'kawaiiSparkle':
      applyKawaiiPastelBase(data, width, height, amount);
      break;
    default:
      break;
  }

  ctx.putImageData(imageData, 0, 0);

  // Procedural crisp vector sparkle overlay for Kawaii Sparkle
  if (filterId === 'kawaiiSparkle') {
    drawKawaiiSparkleOverlay(ctx, width, height, amount, timeSec);
  }
}

/* ============================================================================
 * 1. AESTHETIC FILTERS
 * ========================================================================== */

function applyDreamyGlow(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
) {
  // Fast downscaled 1/4 resolution box-blur bloom buffer
  const bw = Math.max(8, (width >> 2));
  const bh = Math.max(8, (height >> 2));
  const bloomSize = bw * bh * 3;
  const small = getDownscaleBuffer(bloomSize * 2);
  const blurred = small.subarray(bloomSize, bloomSize * 2);

  for (let by = 0; by < bh; by += 1) {
    const sy = Math.min(height - 1, by << 2);
    for (let bx = 0; bx < bw; bx += 1) {
      const sx = Math.min(width - 1, bx << 2);
      const sIdx = (sy * width + sx) * 4;
      const dIdx = (by * bw + bx) * 3;
      // Extract bright highlights
      const r = data[sIdx];
      const g = data[sIdx + 1];
      const b = data[sIdx + 2];
      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      const boost = lum > 135 ? (lum - 135) / 120 : 0;
      small[dIdx] = clampByte(r * (0.45 + boost * 0.75));
      small[dIdx + 1] = clampByte(g * (0.44 + boost * 0.72));
      small[dIdx + 2] = clampByte(b * (0.46 + boost * 0.76));
    }
  }

  // 5x5 neighborhood blur on the small bloom grid
  for (let by = 0; by < bh; by += 1) {
    for (let bx = 0; bx < bw; bx += 1) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let count = 0;
      for (let ky = -2; ky <= 2; ky += 1) {
        const ny = by + ky;
        if (ny < 0 || ny >= bh) continue;
        for (let kx = -2; kx <= 2; kx += 1) {
          const nx = bx + kx;
          if (nx < 0 || nx >= bw) continue;
          const idx = (ny * bw + nx) * 3;
          sr += small[idx];
          sg += small[idx + 1];
          sb += small[idx + 2];
          count += 1;
        }
      }
      const outIdx = (by * bw + bx) * 3;
      blurred[outIdx] = (sr / count) | 0;
      blurred[outIdx + 1] = (sg / count) | 0;
      blurred[outIdx + 2] = (sb / count) | 0;
    }
  }

  const bloomStrength = 0.58 * amount;
  for (let y = 0; y < height; y += 1) {
    const by = Math.min(bh - 1, y >> 2);
    for (let x = 0; x < width; x += 1) {
      const bx = Math.min(bw - 1, x >> 2);
      const bIdx = (by * bw + bx) * 3;
      const idx = (y * width + x) * 4;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Screen blend bloom + subtle pastel warm lift
      const br = blurred[bIdx];
      const bg = blurred[bIdx + 1];
      const bb = blurred[bIdx + 2];

      const scrR = 255 - (((255 - r) * (255 - br)) >> 8);
      const scrG = 255 - (((255 - g) * (255 - bg)) >> 8);
      const scrB = 255 - (((255 - b) * (255 - bb)) >> 8);

      const nr = lerp(r, scrR + 8, bloomStrength);
      const ng = lerp(g, scrG + 5, bloomStrength);
      const nb = lerp(b, scrB + 9, bloomStrength);

      data[idx] = clampByte(nr);
      data[idx + 1] = clampByte(ng);
      data[idx + 2] = clampByte(nb);
    }
  }
}

function applySoftPeach(data: Uint8ClampedArray, amount: number) {
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Lifted warm peach curve
    const tr = clampByte(r * 1.07 + 14);
    const tg = clampByte(g * 1.02 + 8);
    const tb = clampByte(b * 0.94 + 10);

    data[i] = clampByte(lerp(r, tr, amount));
    data[i + 1] = clampByte(lerp(g, tg, amount));
    data[i + 2] = clampByte(lerp(b, tb, amount));
  }
}

function applyMatchaFilm(data: Uint8ClampedArray, amount: number) {
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = (r * 77 + g * 150 + b * 29) >> 8;

    // Slight desaturation + olive/sage shadow lift + creamy warm highlights
    const satMix = 0.86;
    let mr = lum + (r - lum) * satMix;
    let mg = lum + (g - lum) * satMix;
    let mb = lum + (b - lum) * satMix;

    const shadowWeight = 1 - lum / 255;
    const highlightWeight = lum / 255;

    mr += highlightWeight * 12 - shadowWeight * 4;
    mg += shadowWeight * 13 + highlightWeight * 9;
    mb += shadowWeight * 4 - highlightWeight * 8;

    // Matte black lift
    mr = 12 + mr * 0.93;
    mg = 14 + mg * 0.93;
    mb = 11 + mb * 0.91;

    data[i] = clampByte(lerp(r, mr, amount));
    data[i + 1] = clampByte(lerp(g, mg, amount));
    data[i + 2] = clampByte(lerp(b, mb, amount));
  }
}

function applyCleanBright(data: Uint8ClampedArray, amount: number) {
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Gentle exposure gamma lift + crisp midtone contrast + neutral-cool clarity
    const lift = (v: number) => {
      const n = v / 255;
      const curved = Math.pow(n, 0.84);
      const contrasted = curved * 1.05 - 0.015;
      return contrasted * 255;
    };

    const cr = clampByte(lift(r) + 2);
    const cg = clampByte(lift(g) + 3);
    const cb = clampByte(lift(b) + 6);

    data[i] = clampByte(lerp(r, cr, amount));
    data[i + 1] = clampByte(lerp(g, cg, amount));
    data[i + 2] = clampByte(lerp(b, cb, amount));
  }
}

/* ============================================================================
 * 2. RETRO & COLOR FILTERS
 * ========================================================================== */

function applyCcd2000s(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const invMaxR2 = 1 / (cx * cx + cy * cy);

  for (let y = 0; y < height; y += 1) {
    const dy = y - cy;
    for (let x = 0; x < width; x += 1) {
      const dx = x - cx;
      const r2 = (dx * dx + dy * dy) * invMaxR2;
      const vignette = 1 - r2 * 0.26;

      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Punchy S-curve contrast + digicam cyan highlights & cool-magenta shadows
      const sCurve = (v: number) => {
        const n = v / 255 - 0.5;
        return (n * 1.18 + 0.5) * 255;
      };

      let cr = sCurve(r);
      let cg = sCurve(g) + 8;
      let cb = sCurve(b) + 12;

      if (cr > 175) cr += 8;
      if (cb < 90) cr += 7;

      cr *= vignette;
      cg *= vignette;
      cb *= vignette;

      data[idx] = clampByte(lerp(r, cr, amount));
      data[idx + 1] = clampByte(lerp(g, cg, amount));
      data[idx + 2] = clampByte(lerp(b, cb, amount));
    }
  }
}

function applySunsetWarmth(data: Uint8ClampedArray, amount: number) {
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = (r * 77 + g * 150 + b * 29) >> 8;
    const t = lum / 255;

    // Golden-tangerine highlights + plum-violet shadows
    const sr = r * 1.12 + t * 22 + (1 - t) * 14;
    const sg = g * 0.99 + t * 8 - (1 - t) * 6;
    const sb = b * 0.88 - t * 18 + (1 - t) * 24;

    data[i] = clampByte(lerp(r, sr, amount));
    data[i + 1] = clampByte(lerp(g, sg, amount));
    data[i + 2] = clampByte(lerp(b, sb, amount));
  }
}

function applyNoirContrast(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number,
  timeSec: number
) {
  const seedOffset = ((timeSec * 13) | 0) & 255;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      // Crisp silver-gelatin S-curve
      const n = lum / 255;
      const curved = n < 0.5
        ? 2 * n * n * 0.92
        : 1 - Math.pow(-2 * n + 2, 2) * 0.48;

      // Fast deterministic film grain hash
      const hash = (((x * 374761393 + y * 668265263 + seedOffset * 1442695041) ^ (x >> 2)) & 31) - 16;
      const mono = clampByte(curved * 255 + hash * 0.85);

      data[idx] = clampByte(lerp(r, mono, amount));
      data[idx + 1] = clampByte(lerp(g, mono, amount));
      data[idx + 2] = clampByte(lerp(b, mono, amount));
    }
  }
}

function applyVintageSepia(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const invMaxR2 = 1 / (cx * cx + cy * cy);

  for (let y = 0; y < height; y += 1) {
    const dy = y - cy;
    for (let x = 0; x < width; x += 1) {
      const dx = x - cx;
      const vig = 1 - (dx * dx + dy * dy) * invMaxR2 * 0.24;
      const idx = (y * width + x) * 4;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      let sr = r * 0.393 + g * 0.769 + b * 0.189;
      let sg = r * 0.349 + g * 0.686 + b * 0.168;
      let sb = r * 0.272 + g * 0.534 + b * 0.131;

      // Matte fade + vignette
      sr = (16 + sr * 0.88) * vig;
      sg = (13 + sg * 0.87) * vig;
      sb = (10 + sb * 0.84) * vig;

      data[idx] = clampByte(lerp(r, sr, amount));
      data[idx + 1] = clampByte(lerp(g, sg, amount));
      data[idx + 2] = clampByte(lerp(b, sb, amount));
    }
  }
}

function applyCyberDuotone(data: Uint8ClampedArray, amount: number) {
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const lum = clampByte(((r * 77 + g * 150 + b * 29) >> 8) * 1.08 - 10);
    const lutIdx = lum * 3;

    data[i] = clampByte(lerp(r, CYBER_LUT[lutIdx], amount));
    data[i + 1] = clampByte(lerp(g, CYBER_LUT[lutIdx + 1], amount));
    data[i + 2] = clampByte(lerp(b, CYBER_LUT[lutIdx + 2], amount));
  }
}

/* ============================================================================
 * 3. LUCU / FUN FILTERS (10 FILTERS)
 * ========================================================================== */

function applyRadialDistortion(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number,
  mode: 'fisheye' | 'pinch'
) {
  const src = getScratchBuffer(data.length);
  src.set(data);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const radius = Math.min(cx, cy) * 0.96;
  const invRadius = 1 / radius;

  // Fisheye (barrel): exponent > 1 magnifies center; Pinch: exponent < 1 shrinks center
  const exponent =
    mode === 'fisheye' ? 1 + amount * 1.35 : Math.max(0.28, 1 - amount * 0.62);

  for (let y = 0; y < height; y += 1) {
    const dy = y - cy;
    for (let x = 0; x < width; x += 1) {
      const dx = x - cx;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.0001 && dist < radius) {
        const normR = dist * invRadius;
        // Smooth boundary taper near normR -> 1 so outer frame edges stay seamless
        const mappedR = Math.pow(normR, exponent);
        const scale = (mappedR * radius) / dist;
        const sx = cx + dx * scale;
        const sy = cy + dy * scale;
        const dstIdx = (y * width + x) * 4;
        sampleBilinear(src, width, height, sx, sy, data, dstIdx, 1);
      }
    }
  }
}

function applyMirrorTwin(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
) {
  const halfW = width >> 1;
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = halfW; x < width; x += 1) {
      const mirrorX = width - 1 - x;
      const srcIdx = (rowOffset + mirrorX) * 4;
      const dstIdx = (rowOffset + x) * 4;

      if (amount >= 0.995) {
        data[dstIdx] = data[srcIdx];
        data[dstIdx + 1] = data[srcIdx + 1];
        data[dstIdx + 2] = data[srcIdx + 2];
      } else {
        data[dstIdx] = (data[dstIdx] + (data[srcIdx] - data[dstIdx]) * amount) | 0;
        data[dstIdx + 1] =
          (data[dstIdx + 1] + (data[srcIdx + 1] - data[dstIdx + 1]) * amount) | 0;
        data[dstIdx + 2] =
          (data[dstIdx + 2] + (data[srcIdx + 2] - data[dstIdx + 2]) * amount) | 0;
      }
    }
  }
}

function applyKaleidoscope(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
) {
  const src = getScratchBuffer(data.length);
  src.set(data);

  const halfW = width * 0.5;
  const halfH = height * 0.5;

  for (let y = 0; y < height; y += 1) {
    // Reflect Y into top-half
    const ky = y < halfH ? y : height - 1 - y;
    for (let x = 0; x < width; x += 1) {
      // Reflect X into left-half
      const kx = x < halfW ? x : width - 1 - x;

      // Diagonal fold inside quadrant for richer 4x kaleidoscopic geometry
      const nx = kx / halfW;
      const ny = ky / halfH;
      let fx = kx;
      let fy = ky;
      if (nx > ny) {
        fx = Math.min(halfW - 1, ny * halfW);
        fy = Math.min(halfH - 1, nx * halfH);
      }

      const srcIdx = ((fy | 0) * width + (fx | 0)) * 4;
      const dstIdx = (y * width + x) * 4;

      if (amount >= 0.995) {
        data[dstIdx] = src[srcIdx];
        data[dstIdx + 1] = src[srcIdx + 1];
        data[dstIdx + 2] = src[srcIdx + 2];
      } else {
        data[dstIdx] = (src[dstIdx] + (src[srcIdx] - src[dstIdx]) * amount) | 0;
        data[dstIdx + 1] =
          (src[dstIdx + 1] + (src[srcIdx + 1] - src[dstIdx + 1]) * amount) | 0;
        data[dstIdx + 2] =
          (src[dstIdx + 2] + (src[srcIdx + 2] - src[dstIdx + 2]) * amount) | 0;
      }
    }
  }
}

function applyWavyJelly(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number,
  timeSec: number
) {
  const src = getScratchBuffer(data.length);
  src.set(data);

  const ampX = width * 0.042 * amount;
  const ampY = height * 0.032 * amount;
  const freqY = (Math.PI * 2 * 3.2) / height;
  const freqX = (Math.PI * 2 * 2.6) / width;
  const phase1 = timeSec * 3.2;
  const phase2 = timeSec * 2.5;

  for (let y = 0; y < height; y += 1) {
    const rowShiftX = Math.sin(y * freqY + phase1) * ampX;
    for (let x = 0; x < width; x += 1) {
      const colShiftY = Math.cos(x * freqX + phase2) * ampY;
      const sx = x + rowShiftX;
      const sy = y + colShiftY;
      const dstIdx = (y * width + x) * 4;
      sampleBilinear(src, width, height, sx, sy, data, dstIdx, 1);
    }
  }
}

function applyPixel8Bit(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number,
  scaleRef: number
) {
  const blockSize = Math.max(2, Math.round((3 + amount * 5.5) * scaleRef));

  for (let by = 0; by < height; by += blockSize) {
    const maxY = Math.min(height, by + blockSize);
    const sampleY = Math.min(height - 1, by + (blockSize >> 1));
    const bayerRow = ((by / blockSize) | 0) & 3;

    for (let bx = 0; bx < width; bx += blockSize) {
      const maxX = Math.min(width, bx + blockSize);
      const sampleX = Math.min(width - 1, bx + (blockSize >> 1));
      const sIdx = (sampleY * width + sampleX) * 4;

      const r = data[sIdx];
      const g = data[sIdx + 1];
      const b = data[sIdx + 2];

      const lum = ((r * 77 + g * 150 + b * 29) >> 8) / 255;
      const bayerCol = ((bx / blockSize) | 0) & 3;
      const dither = BAYER_4X4[bayerRow * 4 + bayerCol] * 0.24;
      const qIdx = Math.max(0, Math.min(3, Math.floor((lum + dither) * 4)));
      const [pr, pg, pb] = GAMEBOY_PALETTE[qIdx];

      for (let y = by; y < maxY; y += 1) {
        const rowBase = y * width;
        for (let x = bx; x < maxX; x += 1) {
          const idx = (rowBase + x) * 4;
          data[idx] = clampByte(lerp(data[idx], pr, amount));
          data[idx + 1] = clampByte(lerp(data[idx + 1], pg, amount));
          data[idx + 2] = clampByte(lerp(data[idx + 2], pb, amount));
        }
      }
    }
  }
}

function applyComicPopArt(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number,
  scaleRef: number
) {
  const src = getScratchBuffer(data.length);
  src.set(data);

  const step = Math.max(1, Math.round(scaleRef));
  const dotCell = Math.max(4, Math.round(6 * scaleRef));
  const halfDot = dotCell * 0.5;
  const edgeThreshold = 44 - amount * 14;

  for (let y = 0; y < height; y += 1) {
    const yNext = Math.min(height - 1, y + step);
    const dyDot = (y % dotCell) - halfDot;

    for (let x = 0; x < width; x += 1) {
      const xNext = Math.min(width - 1, x + step);
      const idx = (y * width + x) * 4;
      const idxR = (y * width + xNext) * 4;
      const idxD = (yNext * width + x) * 4;

      const r = src[idx];
      const g = src[idx + 1];
      const b = src[idx + 2];

      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      const lumR = (src[idxR] * 77 + src[idxR + 1] * 150 + src[idxR + 2] * 29) >> 8;
      const lumD = (src[idxD] * 77 + src[idxD + 1] * 150 + src[idxD + 2] * 29) >> 8;

      const grad = Math.abs(lum - lumR) + Math.abs(lum - lumD);

      if (grad > edgeThreshold) {
        // Crisp comic ink outline
        const ink = 20;
        data[idx] = clampByte(lerp(r, ink, amount));
        data[idx + 1] = clampByte(lerp(g, ink, amount));
        data[idx + 2] = clampByte(lerp(b, ink + 6, amount));
      } else {
        // Vibrant pop-art saturation boost + 4-band posterization + subtle Ben-Day halftone dots
        const satBoost = 1.45;
        const sr = clampByte(lum + (r - lum) * satBoost);
        const sg = clampByte(lum + (g - lum) * satBoost);
        const sb = clampByte(lum + (b - lum) * satBoost);

        let pr = ((sr >> 6) * 85) | 0;
        let pg = ((sg >> 6) * 85) | 0;
        let pb = ((sb >> 6) * 85) | 0;

        // Halftone dot accent in midtones
        const dxDot = (x % dotCell) - halfDot;
        const dist2 = dxDot * dxDot + dyDot * dyDot;
        const dotRadius = (1 - lum / 255) * halfDot * 0.72;
        if (lum < 210 && dist2 < dotRadius * dotRadius) {
          pr = (pr * 0.78) | 0;
          pg = (pg * 0.75) | 0;
          pb = (pb * 0.82) | 0;
        }

        data[idx] = clampByte(lerp(r, pr, amount));
        data[idx + 1] = clampByte(lerp(g, pg, amount));
        data[idx + 2] = clampByte(lerp(b, pb, amount));
      }
    }
  }
}

function applyRgbGlitch(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number,
  scaleRef: number,
  timeSec: number
) {
  const src = getScratchBuffer(data.length);
  src.set(data);

  const baseShift = Math.max(2, Math.round((5 + amount * 11) * scaleRef));
  const scanPeriod = Math.max(2, Math.round(3 * scaleRef));
  const glitchBand1Y = ((Math.sin(timeSec * 2.7) * 0.35 + 0.5) * height) | 0;
  const glitchBand2Y = ((Math.cos(timeSec * 1.9 + 1.4) * 0.38 + 0.5) * height) | 0;
  const bandHeight = Math.max(6, Math.round(16 * scaleRef));

  for (let y = 0; y < height; y += 1) {
    let sliceJitter = 0;
    if (Math.abs(y - glitchBand1Y) < bandHeight) {
      sliceJitter = Math.round(baseShift * 1.6);
    } else if (Math.abs(y - glitchBand2Y) < bandHeight * 0.6) {
      sliceJitter = -Math.round(baseShift * 1.3);
    }

    const isScanline = y % scanPeriod === 0;
    const scanMul = isScanline ? 1 - 0.16 * amount : 1;
    const rowOffset = y * width;

    for (let x = 0; x < width; x += 1) {
      const rx = Math.max(0, Math.min(width - 1, x - baseShift + sliceJitter));
      const gx = Math.max(0, Math.min(width - 1, x + sliceJitter));
      const bx = Math.max(0, Math.min(width - 1, x + baseShift + sliceJitter));

      const dstIdx = (rowOffset + x) * 4;
      const rCh = src[(rowOffset + rx) * 4] * scanMul;
      const gCh = src[(rowOffset + gx) * 4 + 1] * scanMul;
      const bCh = Math.min(255, src[(rowOffset + bx) * 4 + 2] * 1.06) * scanMul;

      data[dstIdx] = clampByte(lerp(src[dstIdx], rCh, amount));
      data[dstIdx + 1] = clampByte(lerp(src[dstIdx + 1], gCh, amount));
      data[dstIdx + 2] = clampByte(lerp(src[dstIdx + 2], bCh, amount));
    }
  }
}

function applyThermalVision(data: Uint8ClampedArray, amount: number) {
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const lum = (r * 77 + g * 150 + b * 29) >> 8;
    const lutIdx = lum * 3;

    data[i] = clampByte(lerp(r, THERMAL_LUT[lutIdx], amount));
    data[i + 1] = clampByte(lerp(g, THERMAL_LUT[lutIdx + 1], amount));
    data[i + 2] = clampByte(lerp(b, THERMAL_LUT[lutIdx + 2], amount));
  }
}

function applyKawaiiPastelBase(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number
) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const invMaxR2 = 1 / (cx * cx + cy * cy);

  for (let y = 0; y < height; y += 1) {
    const dy = y - cy;
    for (let x = 0; x < width; x += 1) {
      const dx = x - cx;
      const edgeGlow = Math.min(1, (dx * dx + dy * dy) * invMaxR2);
      const idx = (y * width + x) * 4;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Soft rosy pastel lift + cotton-candy pink edge halo
      const kr = r * 1.06 + 16 + edgeGlow * 18;
      const kg = g * 1.01 + 10 + edgeGlow * 4;
      const kb = b * 1.04 + 16 + edgeGlow * 16;

      data[idx] = clampByte(lerp(r, kr, amount));
      data[idx + 1] = clampByte(lerp(g, kg, amount));
      data[idx + 2] = clampByte(lerp(b, kb, amount));
    }
  }
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  // Soft outer glow halo
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, outerR * 1.35);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 208, 235, 0.35)');
  grad.addColorStop(1, 'rgba(255, 208, 235, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 4-point kawaii sparkle star
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKawaiiSparkleOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number,
  timeSec: number
) {
  // Normalized sparkle anchors framing the subject nicely without blocking center eyes
  const sparkles: Array<{
    nx: number;
    ny: number;
    size: number;
    phase: number;
    color: string;
  }> = [
    { nx: 0.14, ny: 0.16, size: 1.15, phase: 0.0, color: '#FFFDF8' },
    { nx: 0.86, ny: 0.14, size: 1.0, phase: 1.1, color: '#FFEBF5' },
    { nx: 0.21, ny: 0.34, size: 0.65, phase: 2.3, color: '#FFF5CC' },
    { nx: 0.82, ny: 0.38, size: 0.78, phase: 3.0, color: '#FFFDF8' },
    { nx: 0.12, ny: 0.68, size: 0.85, phase: 1.7, color: '#FFE6F2' },
    { nx: 0.88, ny: 0.72, size: 1.1, phase: 0.6, color: '#FFF7D6' },
    { nx: 0.24, ny: 0.85, size: 0.72, phase: 2.8, color: '#FFFDF8' },
    { nx: 0.76, ny: 0.86, size: 0.68, phase: 4.1, color: '#FFE8F5' },
    { nx: 0.5, ny: 0.11, size: 0.6, phase: 3.6, color: '#FFFDF8' },
    { nx: 0.34, ny: 0.22, size: 0.45, phase: 5.0, color: '#FFF5D6' },
    { nx: 0.68, ny: 0.21, size: 0.48, phase: 2.0, color: '#FFEBF7' },
  ];

  const baseRadius = Math.min(width, height) * 0.036;

  sparkles.forEach((sp) => {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.4 + sp.phase);
    const outerR = baseRadius * sp.size * (0.75 + 0.35 * pulse);
    const innerR = outerR * 0.24;
    const driftY = Math.sin(timeSec * 1.8 + sp.phase) * baseRadius * 0.18;
    const alpha = Math.min(1, amount * (0.55 + 0.42 * pulse));

    drawFourPointStar(
      ctx,
      sp.nx * width,
      sp.ny * height + driftY,
      outerR,
      innerR,
      sp.color,
      alpha
    );
  });
}
