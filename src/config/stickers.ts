import type { StickerCategory, StickerDefinition } from '../types/photobooth';

/** Base sticker box width relative to card width (used identically in UI & 1080p Export) */
export const STICKER_BASE_WIDTH_RATIO = 0.22;

export interface StickerCategoryMeta {
  id: StickerCategory;
  label: string;
}

export const STICKER_CATEGORIES: StickerCategoryMeta[] = [
  { id: 'kawaii', label: 'Cute / Kawaii' },
  { id: 'y2k', label: 'Y2K / Cyber' },
  { id: 'stamp', label: 'Teks / Stempel' },
  { id: 'sparkle', label: 'Doodle / Sparkle' },
];

export const STICKERS: StickerDefinition[] = [
  // 1. Cute / Kawaii (5)
  {
    key: 'kawaii-heart',
    label: 'Puffy Heart',
    category: 'kawaii',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M60 100 C22 74 14 48 26 31 C37 16 54 22 60 35 C66 22 83 16 94 31 C106 48 98 74 60 100 Z" fill="#FF8FA3" stroke="#1C1B19" stroke-width="5" stroke-linejoin="round"/>
      <path d="M36 37 C39 30 47 30 50 35" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none"/>
    `,
  },
  {
    key: 'kawaii-ribbon',
    label: 'Pink Ribbon',
    category: 'kawaii',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M60 54 C32 24 14 44 28 66 C38 78 52 66 60 58 Z" fill="#FFB3C6" stroke="#1C1B19" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M60 54 C88 24 106 44 92 66 C82 78 68 66 60 58 Z" fill="#FFB3C6" stroke="#1C1B19" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M53 62 L38 96 L52 90 L58 70" fill="#FF8FA3" stroke="#1C1B19" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M67 62 L82 96 L68 90 L62 70" fill="#FF8FA3" stroke="#1C1B19" stroke-width="4.5" stroke-linejoin="round"/>
      <circle cx="60" cy="57" r="10" fill="#FFE5EC" stroke="#1C1B19" stroke-width="4.5"/>
    `,
  },
  {
    key: 'kawaii-cat',
    label: 'Mochi Cat',
    category: 'kawaii',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M26 50 L22 22 L46 36 Q60 32 74 36 L98 22 L94 50 C102 66 96 94 60 94 C24 94 18 66 26 50 Z" fill="#FFFDF7" stroke="#1C1B19" stroke-width="4.5" stroke-linejoin="round"/>
      <circle cx="44" cy="60" r="4.5" fill="#1C1B19"/>
      <circle cx="76" cy="60" r="4.5" fill="#1C1B19"/>
      <ellipse cx="34" cy="68" rx="6" ry="3.5" fill="#FFB3C6"/>
      <ellipse cx="86" cy="68" rx="6" ry="3.5" fill="#FFB3C6"/>
      <path d="M54 66 Q57 71 60 66 Q63 71 66 66" stroke="#1C1B19" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    `,
  },
  {
    key: 'kawaii-cherry',
    label: 'Sweet Cherry',
    category: 'kawaii',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M40 72 C42 46 58 32 70 22 C66 44 76 56 82 72" stroke="#3E6B48" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M70 22 C84 18 96 24 90 34 C80 38 72 30 70 22 Z" fill="#74B87E" stroke="#1C1B19" stroke-width="3.5"/>
      <circle cx="38" cy="82" r="18" fill="#EF476F" stroke="#1C1B19" stroke-width="4.5"/>
      <circle cx="80" cy="82" r="18" fill="#EF476F" stroke="#1C1B19" stroke-width="4.5"/>
      <circle cx="32" cy="76" r="4" fill="#FFFFFF"/>
      <circle cx="74" cy="76" r="4" fill="#FFFFFF"/>
    `,
  },
  {
    key: 'kawaii-flower',
    label: 'Smiley Daisy',
    category: 'kawaii',
    viewBox: '0 0 120 120',
    svgBody: `
      <circle cx="60" cy="26" r="16" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4"/>
      <circle cx="90" cy="44" r="16" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4"/>
      <circle cx="86" cy="80" r="16" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4"/>
      <circle cx="34" cy="80" r="16" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4"/>
      <circle cx="30" cy="44" r="16" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4"/>
      <circle cx="60" cy="94" r="16" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4"/>
      <circle cx="60" cy="60" r="22" fill="#FFD166" stroke="#1C1B19" stroke-width="4.5"/>
      <circle cx="53" cy="57" r="3" fill="#1C1B19"/>
      <circle cx="67" cy="57" r="3" fill="#1C1B19"/>
      <path d="M53 66 Q60 72 67 66" stroke="#1C1B19" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    `,
  },

  // 2. Y2K / Cyber (5)
  {
    key: 'y2k-planet',
    label: 'Cyber Planet',
    category: 'y2k',
    viewBox: '0 0 120 120',
    svgBody: `
      <circle cx="60" cy="60" r="28" fill="#7B61FF" stroke="#1C1B19" stroke-width="4.5"/>
      <ellipse cx="60" cy="60" rx="50" ry="14" transform="rotate(-22 60 60)" fill="none" stroke="#6EE7B7" stroke-width="6"/>
      <ellipse cx="60" cy="60" rx="50" ry="14" transform="rotate(-22 60 60)" fill="none" stroke="#1C1B19" stroke-width="2"/>
      <circle cx="50" cy="48" r="5" fill="#FFFFFF" opacity="0.8"/>
    `,
  },
  {
    key: 'y2k-star',
    label: 'Chrome Star',
    category: 'y2k',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M60 10 L71 49 L110 60 L71 71 L60 110 L49 71 L10 60 L49 49 Z" fill="#A5B4FC" stroke="#1C1B19" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M60 26 L66 54 L94 60 L66 66 L60 94 L54 66 L26 60 L54 54 Z" fill="#FFFFFF"/>
    `,
  },
  {
    key: 'y2k-cursor',
    label: 'Pixel Cursor',
    category: 'y2k',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M34 18 L34 92 L53 74 L67 102 L79 96 L65 68 L90 68 Z" fill="#FFFFFF" stroke="#1C1B19" stroke-width="5" stroke-linejoin="round"/>
    `,
  },
  {
    key: 'y2k-disc',
    label: 'Mini CD-ROM',
    category: 'y2k',
    viewBox: '0 0 120 120',
    svgBody: `
      <circle cx="60" cy="60" r="44" fill="#E0E7FF" stroke="#1C1B19" stroke-width="4.5"/>
      <path d="M60 60 L92 30 A44 44 0 0 1 102 68 Z" fill="#F9A8D4" opacity="0.75"/>
      <path d="M60 60 L28 90 A44 44 0 0 1 18 52 Z" fill="#6EE7B7" opacity="0.75"/>
      <circle cx="60" cy="60" r="14" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4"/>
      <circle cx="60" cy="60" r="5" fill="#1C1B19"/>
    `,
  },
  {
    key: 'y2k-Smile',
    label: 'Acid Smile',
    category: 'y2k',
    viewBox: '0 0 120 120',
    svgBody: `
      <circle cx="60" cy="60" r="44" fill="#D9F99D" stroke="#1C1B19" stroke-width="5"/>
      <ellipse cx="45" cy="48" rx="5" ry="10" fill="#1C1B19"/>
      <ellipse cx="75" cy="48" rx="5" ry="10" fill="#1C1B19"/>
      <path d="M36 68 C42 88 78 88 84 68" stroke="#1C1B19" stroke-width="5" stroke-linecap="round" fill="none"/>
    `,
  },

  // 3. Teks / Stempel (5)
  {
    key: 'stamp-vibe',
    label: '100% VIBE',
    category: 'stamp',
    viewBox: '0 0 120 120',
    svgBody: `
      <rect x="10" y="34" width="100" height="52" rx="14" fill="#1C1B19" stroke="#FFFFFF" stroke-width="4"/>
      <text x="60" y="66" text-anchor="middle" fill="#FDE68A" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="18">100% VIBE</text>
    `,
  },
  {
    key: 'stamp-cute',
    label: 'CUTIE PIE',
    category: 'stamp',
    viewBox: '0 0 120 120',
    svgBody: `
      <rect x="10" y="36" width="100" height="48" rx="24" fill="#FFE5EC" stroke="#E11D48" stroke-width="4"/>
      <text x="60" y="66" text-anchor="middle" fill="#E11D48" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="16">CUTIE ✦</text>
    `,
  },
  {
    key: 'stamp-approved',
    label: 'APPROVED',
    category: 'stamp',
    viewBox: '0 0 120 120',
    svgBody: `
      <circle cx="60" cy="60" r="44" fill="none" stroke="#3E6B62" stroke-width="5" stroke-dasharray="8 5"/>
      <circle cx="60" cy="60" r="36" fill="#E6F0ED" stroke="#3E6B62" stroke-width="3"/>
      <text x="60" y="65" text-anchor="middle" fill="#3E6B62" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="13">APPROVED</text>
    `,
  },
  {
    key: 'stamp-omg',
    label: 'OMG! Pop',
    category: 'stamp',
    viewBox: '0 0 120 120',
    svgBody: `
      <polygon points="60,10 74,34 102,26 90,52 112,72 84,80 86,108 60,92 34,108 36,80 8,72 30,52 18,26 46,34" fill="#FDE047" stroke="#1C1B19" stroke-width="4.5" stroke-linejoin="round"/>
      <text x="60" y="67" text-anchor="middle" fill="#1C1B19" font-family="Plus Jakarta Sans, sans-serif" font-weight="900" font-size="22">OMG!</text>
    `,
  },
  {
    key: 'stamp-lucky',
    label: 'LUCKY PULL',
    category: 'stamp',
    viewBox: '0 0 120 120',
    svgBody: `
      <rect x="12" y="36" width="96" height="48" rx="10" fill="#FEF3C7" stroke="#B45309" stroke-width="4"/>
      <text x="60" y="65" text-anchor="middle" fill="#B45309" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="15">★ LUCKY ★</text>
    `,
  },

  // 4. Doodle / Sparkle (5)
  {
    key: 'sparkle-trio',
    label: 'Gold Sparkles',
    category: 'sparkle',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M46 18 L52 42 L76 48 L52 54 L46 78 L40 54 L16 48 L40 42 Z" fill="#FBBF24" stroke="#1C1B19" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M88 60 L92 76 L108 80 L92 84 L88 100 L84 84 L68 80 L84 76 Z" fill="#FEF08A" stroke="#1C1B19" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="84" cy="30" r="6" fill="#FFFFFF" stroke="#1C1B19" stroke-width="3"/>
    `,
  },
  {
    key: 'sparkle-crown',
    label: 'Doodle Crown',
    category: 'sparkle',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M20 86 L26 38 L48 58 L60 28 L72 58 L94 38 L100 86 Z" fill="#FDE047" stroke="#1C1B19" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="26" cy="32" r="5" fill="#FF8FA3" stroke="#1C1B19" stroke-width="3"/>
      <circle cx="60" cy="22" r="6" fill="#6EE7B7" stroke="#1C1B19" stroke-width="3"/>
      <circle cx="94" cy="32" r="5" fill="#FF8FA3" stroke="#1C1B19" stroke-width="3"/>
    `,
  },
  {
    key: 'sparkle-wings',
    label: 'Angel Halo',
    category: 'sparkle',
    viewBox: '0 0 120 120',
    svgBody: `
      <ellipse cx="60" cy="38" rx="38" ry="12" fill="none" stroke="#FBBF24" stroke-width="7"/>
      <ellipse cx="60" cy="38" rx="38" ry="12" fill="none" stroke="#FFFFFF" stroke-width="2.5"/>
      <path d="M24 72 C10 56 26 48 40 64 C28 68 24 80 38 82" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4" stroke-linecap="round"/>
      <path d="M96 72 C110 56 94 48 80 64 C92 68 96 80 82 82" fill="#FFFFFF" stroke="#1C1B19" stroke-width="4" stroke-linecap="round"/>
    `,
  },
  {
    key: 'sparkle-swirl',
    label: 'Magic Swirl',
    category: 'sparkle',
    viewBox: '0 0 120 120',
    svgBody: `
      <path d="M22 84 C34 32 88 26 92 60 C95 84 62 88 56 66 C52 50 74 46 76 60" fill="none" stroke="#A78BFA" stroke-width="6" stroke-linecap="round"/>
      <circle cx="22" cy="84" r="6" fill="#F472B6"/>
      <circle cx="96" cy="34" r="5" fill="#FBBF24"/>
    `,
  },
  {
    key: 'sparkle-tape',
    label: 'Washi Tape',
    category: 'sparkle',
    viewBox: '0 0 120 120',
    svgBody: `
      <g transform="rotate(-14 60 60)">
        <path d="M14 42 L106 42 L102 52 L108 60 L102 68 L106 78 L14 78 L18 68 L12 60 L18 52 Z" fill="#A7F3D0" opacity="0.92" stroke="#1C1B19" stroke-width="3.5"/>
        <circle cx="36" cy="60" r="5" fill="#FFFFFF"/>
        <circle cx="60" cy="60" r="5" fill="#FFFFFF"/>
        <circle cx="84" cy="60" r="5" fill="#FFFFFF"/>
      </g>
    `,
  },
];

export const STICKER_MAP: Record<string, StickerDefinition> = STICKERS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<string, StickerDefinition>
);

export function getStickerByKey(key: string): StickerDefinition | undefined {
  return STICKER_MAP[key];
}

export function getStickersByCategory(
  category: StickerCategory
): StickerDefinition[] {
  return STICKERS.filter((s) => s.category === category);
}

export function buildStandaloneStickerSvg(sticker: StickerDefinition): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sticker.viewBox}" width="256" height="256">${sticker.svgBody}</svg>`;
}
