import type {
  CardLayoutMode,
  FontId,
  TemplateId,
} from '../types/photobooth';

export type SlotLayoutMode = 'strip' | 'grid' | 'hero';

export interface CardTemplateMeta {
  id: TemplateId;
  name: string;
  tagline: string;
  recommendedFont: FontId;
  /** Combined top header + bottom footer vertical space (px) outside photoArea */
  chromeHeight: number;
  defaultColors: {
    background: string;
    accent: string;
    text: string;
  };
}

export const CARD_TEMPLATES: CardTemplateMeta[] = [
  {
    id: 'polaroid-classic',
    name: 'Polaroid / Instax',
    tagline: 'Margin klasik & bayangan lembut',
    recommendedFont: 'caveat',
    chromeHeight: 430,
    defaultColors: {
      background: '#FAF8F3',
      accent: '#C87A53',
      text: '#23201D',
    },
  },
  {
    id: 'y2k-cyber-chrome',
    name: 'Y2K Cyber Chrome',
    tagline: 'Metalik krom & bintang Y2K',
    recommendedFont: 'syne',
    chromeHeight: 435,
    defaultColors: {
      background: '#EEF2F8',
      accent: '#5B7CFA',
      text: '#161B2E',
    },
  },
  {
    id: 'grunge-newspaper',
    name: 'Grunge Newspaper',
    tagline: 'Editorial koran & headline tegas',
    recommendedFont: 'playfair',
    chromeHeight: 535,
    defaultColors: {
      background: '#EFECE2',
      accent: '#8C3B2B',
      text: '#1C1A17',
    },
  },
  {
    id: 'thermal-receipt',
    name: 'Thermal Receipt',
    tagline: 'Struk bergerigi & item vibe',
    recommendedFont: 'pixel',
    chromeHeight: 600,
    defaultColors: {
      background: '#F7F6F2',
      accent: '#2D2C2A',
      text: '#1A1918',
    },
  },
  {
    id: 'coquette-ribbon',
    name: 'Coquette Ribbon',
    tagline: 'Pita lembut & bingkai renda pastel',
    recommendedFont: 'playfair',
    chromeHeight: 435,
    defaultColors: {
      background: '#FFF6F8',
      accent: '#E2869E',
      text: '#472831',
    },
  },
  {
    id: 'retro-grid-pop',
    name: 'Retro Grid Pop',
    tagline: 'Kotak pop-art & hard shadow',
    recommendedFont: 'syne',
    chromeHeight: 475,
    defaultColors: {
      background: '#FFF9E8',
      accent: '#FF6B4A',
      text: '#181818',
    },
  },
  {
    id: 'kpop-photocard',
    name: 'Idol Photocard',
    tagline: 'Border glossy, sparkle & sign',
    recommendedFont: 'caveat',
    chromeHeight: 390,
    defaultColors: {
      background: '#F8F5FF',
      accent: '#9B7EDE',
      text: '#261E3A',
    },
  },
  {
    id: 'cyber-id-card',
    name: 'Campus / Cyber ID',
    tagline: 'Member pass, nomor ID & verified',
    recommendedFont: 'jakarta',
    chromeHeight: 635,
    defaultColors: {
      background: '#F2F5F4',
      accent: '#3E6B62',
      text: '#17211F',
    },
  },
  {
    id: 'manga-comic-strip',
    name: 'Manga / Comic',
    tagline: 'Panel komik, halftone & speech bubble',
    recommendedFont: 'syne',
    chromeHeight: 475,
    defaultColors: {
      background: '#FAF9F6',
      accent: '#E03E3E',
      text: '#141414',
    },
  },
  {
    id: 'vintage-film-35mm',
    name: '35mm Film Strip',
    tagline: 'Sprocket negatif & timestamp oranye',
    recommendedFont: 'pixel',
    chromeHeight: 350,
    defaultColors: {
      background: '#171615',
      accent: '#F59E0B',
      text: '#F4F1EA',
    },
  },
  {
    id: 'y2kStickerBomb',
    name: 'Y2K Sticker Bomb',
    tagline: 'Neon cerah, hati, bintang & garis retro',
    recommendedFont: 'syne',
    chromeHeight: 400,
    defaultColors: {
      background: '#FFF0F7',
      accent: '#FF3E8A',
      text: '#191528',
    },
  },
  {
    id: 'minimalistGallery',
    name: 'Museum Gallery',
    tagline: 'Editorial bersih, nomor katalog & garis tipis',
    recommendedFont: 'playfair',
    chromeHeight: 445,
    defaultColors: {
      background: '#FAF9F5',
      accent: '#6E6A61',
      text: '#1A1917',
    },
  },
  {
    id: 'scrapbookTape',
    name: 'Scrapbook Washi Tape',
    tagline: 'Kertas grid kraft & selotip miring estetik',
    recommendedFont: 'caveat',
    chromeHeight: 425,
    defaultColors: {
      background: '#F3ECE0',
      accent: '#C46D52',
      text: '#2C241E',
    },
  },
  {
    id: 'arcadeGameboy',
    name: 'Retro Arcade Console',
    tagline: 'Layar konsol, D-Pad, tombol A/B & SCORE',
    recommendedFont: 'pixel',
    chromeHeight: 515,
    defaultColors: {
      background: '#E3E0D3',
      accent: '#7B2CBF',
      text: '#1D1E26',
    },
  },
  {
    id: 'pastelDiary',
    name: 'Pastel Cute Diary',
    tagline: 'Awan lembut, jahitan putus-putus & diary note',
    recommendedFont: 'caveat',
    chromeHeight: 485,
    defaultColors: {
      background: '#F2F7FF',
      accent: '#6E9BF5',
      text: '#283248',
    },
  },
];

export const TEMPLATE_MAP: Record<TemplateId, CardTemplateMeta> =
  CARD_TEMPLATES.reduce(
    (acc, tpl) => {
      acc[tpl.id] = tpl;
      return acc;
    },
    {} as Record<TemplateId, CardTemplateMeta>
  );

export function getTemplateMeta(templateId: string): CardTemplateMeta {
  return TEMPLATE_MAP[templateId as TemplateId] ?? CARD_TEMPLATES[0];
}

/**
 * Maps user's chosen `CardLayoutMode` ('strip' = Manjang, 'grid' = Kotak)
 * to the internal slot geometry mode ('strip' | 'hero' | 'grid').
 */
export function resolveSlotLayoutMode(
  layoutMode: CardLayoutMode | undefined,
  slotCount: number
): SlotLayoutMode {
  const mode = layoutMode ?? 'strip';
  if (mode === 'strip') {
    return 'strip';
  }
  // 'grid' (Mode Kotak): 1 hero + 2 side-by-side for 3 photos; 2x2 quad for 4 photos
  if (slotCount === 3) {
    return 'hero';
  }
  if (slotCount >= 4) {
    return 'grid';
  }
  return 'strip';
}

/**
 * Computes exact 1080px-wide canvas dimensions tailored to both the template's header/footer chrome
 * AND the user's chosen `layoutMode` ('strip' Manjang vs 'grid' Kotak) so every photo slot stays ~4:3.
 */
export function getCardDimensions(
  templateId: string,
  slotCount: number,
  layoutMode: CardLayoutMode = 'strip'
): { width: number; height: number } {
  const meta = getTemplateMeta(templateId);
  const width = 1080;

  let photoBlockHeight: number;
  if (layoutMode === 'strip') {
    if (slotCount >= 4) {
      // 1x4 vertical photostrip of 4:3 frames
      photoBlockHeight = 2160;
    } else if (slotCount === 3) {
      // 1x3 vertical photostrip of 4:3 frames
      photoBlockHeight = 1700;
    } else if (slotCount === 2) {
      photoBlockHeight = 1140;
    } else {
      photoBlockHeight = 680;
    }
  } else {
    // layoutMode === 'grid' (Kotak / Feed friendly)
    if (slotCount >= 4) {
      // 2x2 quad of 4:3 landscape frames
      photoBlockHeight = 740;
    } else if (slotCount === 3) {
      // 1 wide 4:3 hero on top + 2 side-by-side 4:3 frames below
      photoBlockHeight = 1045;
    } else if (slotCount === 2) {
      photoBlockHeight = 1100;
    } else {
      photoBlockHeight = 680;
    }
  }

  return {
    width,
    height: meta.chromeHeight + photoBlockHeight,
  };
}
