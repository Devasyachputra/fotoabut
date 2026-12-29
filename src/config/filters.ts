import type { FilterCategory, FilterDefinition } from '../types/photobooth';

export interface FilterCategoryMeta {
  id: FilterCategory;
  label: string;
}

export const FILTER_CATEGORIES: FilterCategoryMeta[] = [
  { id: 'aesthetic', label: 'Aesthetic' },
  { id: 'retro', label: 'Retro & Color' },
  { id: 'fun', label: 'Lucu / Fun' },
];

export const FILTERS: FilterDefinition[] = [
  // 1. Aesthetic (5)
  {
    id: 'normal',
    name: 'Normal',
    category: 'aesthetic',
    description: 'Warna asli natural & jernih',
    defaultIntensity: 100,
  },
  {
    id: 'dreamy-glow',
    name: 'Dreamy Glow',
    category: 'aesthetic',
    description: 'Soft highlight bloom & pastel lembut',
    defaultIntensity: 75,
  },
  {
    id: 'soft-peach',
    name: 'Soft Peach',
    category: 'aesthetic',
    description: 'Tone hangat peachy yang lembut di kulit',
    defaultIntensity: 80,
  },
  {
    id: 'matcha-film',
    name: 'Matcha Film',
    category: 'aesthetic',
    description: 'Bayangan earthy sage & highlight creamy',
    defaultIntensity: 80,
  },
  {
    id: 'clean-bright',
    name: 'Clean Bright',
    category: 'aesthetic',
    description: 'Cahaya studio cerah dengan kontras halus',
    defaultIntensity: 75,
  },

  // 2. Retro & Color (5)
  {
    id: 'ccd-2000s',
    name: 'CCD 2000s',
    category: 'retro',
    description: 'Warna digicam awal 2000-an dengan tint cyan-magenta',
    defaultIntensity: 82,
  },
  {
    id: 'sunset-warmth',
    name: 'Sunset Warmth',
    category: 'retro',
    description: 'Cahaya keemasan sore & bayangan plum hangat',
    defaultIntensity: 80,
  },
  {
    id: 'noir-contrast',
    name: 'Noir Contrast',
    category: 'retro',
    description: 'Hitam-putih kontras tegas dengan butiran film',
    defaultIntensity: 88,
  },
  {
    id: 'vintage-sepia',
    name: 'Vintage Sepia',
    category: 'retro',
    description: 'Klasik bernuansa coklat hangat & matte pudar',
    defaultIntensity: 80,
  },
  {
    id: 'cyber-duotone',
    name: 'Cyber Duotone',
    category: 'retro',
    description: 'Pemetaan duotone indigo gelap ke elektrik mint-pink',
    defaultIntensity: 85,
  },

  // 3. Lucu / Fun (10)
  {
    id: 'fisheye',
    name: 'Fisheye (Big Head)',
    category: 'fun',
    description: 'Lensa cembung pembesar kepala di tengah frame',
    defaultIntensity: 78,
    isDistortion: true,
  },
  {
    id: 'pinch',
    name: 'Pinch (Tiny Face)',
    category: 'fun',
    description: 'Efek wajah mungil tertarik ke titik tengah',
    defaultIntensity: 76,
    isDistortion: true,
  },
  {
    id: 'mirrorTwin',
    name: 'Mirror Twin',
    category: 'fun',
    description: 'Refleksi kembar simetris kiri-kanan',
    defaultIntensity: 100,
    isDistortion: true,
  },
  {
    id: 'kaleidoscope',
    name: 'Kaleidoscope 4x',
    category: 'fun',
    description: 'Pantulan empat kuadran kaleidoskopik',
    defaultIntensity: 100,
    isDistortion: true,
  },
  {
    id: 'wavy',
    name: 'Wavy / Jelly',
    category: 'fun',
    description: 'Gelombang jelly sinusoidal real-time',
    defaultIntensity: 72,
    isDistortion: true,
  },
  {
    id: 'pixel8bit',
    name: '8-Bit GameBoy',
    category: 'fun',
    description: 'Piksel retro 4-warna konsol klasik + Bayer dither',
    defaultIntensity: 90,
  },
  {
    id: 'comicPop',
    name: 'Comic Pop Art',
    category: 'fun',
    description: 'Garis tinta komik tegas, posterisasi & halftone',
    defaultIntensity: 85,
  },
  {
    id: 'rgbGlitch',
    name: 'RGB Glitch / VHS',
    category: 'fun',
    description: 'Chromatic aberration, pita VHS & CRT scanlines',
    defaultIntensity: 78,
  },
  {
    id: 'thermal',
    name: 'Thermal Vision',
    category: 'fun',
    description: 'Kamera sensor panas inframerah penuh warna',
    defaultIntensity: 92,
  },
  {
    id: 'kawaiiSparkle',
    name: 'Kawaii Sparkle',
    category: 'fun',
    description: 'Rona pastel pink lembut dengan taburan bintang berkilau',
    defaultIntensity: 82,
  },
];

export const FILTER_MAP: Record<string, FilterDefinition> = FILTERS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, FilterDefinition>
);

export function getFilterById(id: string): FilterDefinition {
  return FILTER_MAP[id] ?? FILTERS[0];
}

export function getFiltersByCategory(category: FilterCategory): FilterDefinition[] {
  return FILTERS.filter((f) => f.category === category);
}
