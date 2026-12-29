import type { ColorPalettePreset, FontId, FontOption, RarityMeta, RarityTier } from '../types/photobooth';

export const STUDIO_FONTS: FontOption[] = [
  {
    id: 'jakarta',
    label: 'Plus Jakarta',
    styleTag: 'Clean Modern',
    cssFamily: '"Plus Jakarta Sans", sans-serif',
    canvasFamily: '"Plus Jakarta Sans", sans-serif',
    sampleText: 'fotoabut Studio',
  },
  {
    id: 'pixel',
    label: 'VT323 / Pixel',
    styleTag: 'Retro Pixel',
    cssFamily: '"VT323", "Press Start 2P", monospace',
    canvasFamily: '"VT323", monospace',
    displayCanvasFamily: '"Press Start 2P", "VT323", monospace',
    sampleText: 'ARCADE 2000s',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    styleTag: 'Handwriting',
    cssFamily: '"Caveat", cursive',
    canvasFamily: '"Caveat", cursive',
    sampleText: 'sweet memories ♡',
  },
  {
    id: 'playfair',
    label: 'Playfair',
    styleTag: 'Editorial Serif',
    cssFamily: '"Playfair Display", Georgia, serif',
    canvasFamily: '"Playfair Display", Georgia, serif',
    sampleText: 'The Daily Muse',
  },
  {
    id: 'syne',
    label: 'Syne Bold',
    styleTag: 'Bold Street',
    cssFamily: '"Syne", sans-serif',
    canvasFamily: '"Syne", sans-serif',
    sampleText: 'VIBE CHECK',
  },
];

export const FONT_MAP: Record<FontId, FontOption> = STUDIO_FONTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FontId, FontOption>
);

export function getFontOption(fontId: string): FontOption {
  return FONT_MAP[fontId as FontId] ?? STUDIO_FONTS[0];
}

export const COLOR_PALETTE_PRESETS: ColorPalettePreset[] = [
  {
    id: 'default',
    label: 'Default Template',
    colors: { background: null, accent: null, text: null },
    swatches: ['#F6F5F0', '#4A6B63', '#1C1B19'],
  },
  {
    id: 'pastel-cream',
    label: 'Pastel Cream',
    colors: {
      background: '#FFFDF7',
      accent: '#E5A98C',
      text: '#3D352E',
    },
    swatches: ['#FFFDF7', '#E5A98C', '#3D352E'],
  },
  {
    id: 'midnight-neon',
    label: 'Midnight Neon',
    colors: {
      background: '#14161F',
      accent: '#6EE7B7',
      text: '#F4F6FB',
    },
    swatches: ['#14161F', '#6EE7B7', '#F4F6FB'],
  },
  {
    id: 'sakura',
    label: 'Sakura',
    colors: {
      background: '#FFF5F7',
      accent: '#E88DA2',
      text: '#4A2C35',
    },
    swatches: ['#FFF5F7', '#E88DA2', '#4A2C35'],
  },
  {
    id: 'matcha',
    label: 'Matcha',
    colors: {
      background: '#F2F6EE',
      accent: '#6B8F71',
      text: '#243127',
    },
    swatches: ['#F2F6EE', '#6B8F71', '#243127'],
  },
  {
    id: 'monochrome',
    label: 'Monochrome',
    colors: {
      background: '#F4F4F4',
      accent: '#262626',
      text: '#141414',
    },
    swatches: ['#F4F4F4', '#262626', '#141414'],
  },
];

export const RARITY_META: Record<RarityTier, RarityMeta> = {
  common: {
    tier: 'common',
    label: 'Common',
    badgeText: 'COMMON · MATTE',
    probability: 0.5,
    finishName: 'Matte Finish',
    accentColor: '#6E6A63',
    softBgColor: '#EFECE6',
    borderColor: 'rgba(110, 106, 99, 0.25)',
  },
  rare: {
    tier: 'rare',
    label: 'Rare',
    badgeText: 'RARE · SHEEN',
    probability: 0.3,
    finishName: 'Soft Sheen',
    accentColor: '#377294',
    softBgColor: '#E5F1F7',
    borderColor: 'rgba(55, 114, 148, 0.3)',
  },
  epic: {
    tier: 'epic',
    label: 'Epic',
    badgeText: 'EPIC · PRISM',
    probability: 0.15,
    finishName: 'Prismatic Foil',
    accentColor: '#6B53C4',
    softBgColor: '#EEEAF9',
    borderColor: 'rgba(107, 83, 196, 0.32)',
  },
  ssr: {
    tier: 'ssr',
    label: 'SSR / Secret',
    badgeText: 'SSR · HOLO FOIL ✦',
    probability: 0.05,
    finishName: 'Rainbow Holographic Foil',
    accentColor: '#B57F24',
    softBgColor: '#FBF3E2',
    borderColor: 'rgba(181, 127, 36, 0.42)',
  },
};

export function rollWeightedRarity(randomValue: number = Math.random()): RarityTier {
  if (randomValue < 0.05) return 'ssr';
  if (randomValue < 0.20) return 'epic';
  if (randomValue < 0.50) return 'rare';
  return 'common';
}
