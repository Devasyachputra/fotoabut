export type AppScreen = 'capture' | 'gacha' | 'editor';
export type FilterCategory = 'aesthetic' | 'retro' | 'fun';
export type RarityTier = 'common' | 'rare' | 'epic' | 'ssr';
export type ExportRatio = 'original' | 'story_9_16' | 'feed_4_5';

export type TimerSeconds = 0 | 3 | 5;
export type SlotCount = 1 | 2 | 3 | 4;
export type CameraFacingMode = 'user' | 'environment';
export type EditorTab = 'card' | 'sticker' | 'doodle' | 'export';
export type CardSubTab = 'template' | 'text' | 'style' | 'photos' | 'effects';
export type CardLayoutMode = 'strip' | 'grid';

export type TemplateId =
  | 'polaroid-classic'
  | 'y2k-cyber-chrome'
  | 'grunge-newspaper'
  | 'thermal-receipt'
  | 'coquette-ribbon'
  | 'retro-grid-pop'
  | 'kpop-photocard'
  | 'cyber-id-card'
  | 'manga-comic-strip'
  | 'vintage-film-35mm'
  | 'y2kStickerBomb'
  | 'minimalistGallery'
  | 'scrapbookTape'
  | 'arcadeGameboy'
  | 'pastelDiary';

export type FontId = 'jakarta' | 'pixel' | 'caveat' | 'playfair' | 'syne';
export type StickerCategory = 'kawaii' | 'y2k' | 'stamp' | 'sparkle';

export interface SlotTransform {
  zoom: number;       // 1.0 - 2.0
  offsetX: number;    // -100 to 100 (%)
  offsetY: number;    // -100 to 100 (%)
  flipX: boolean;
}

export interface CapturedShot {
  id: string;
  dataUrl: string;
  filterId: string;
  transform: SlotTransform;
}

export interface CardCustomization {
  templateId: string;
  layoutMode: CardLayoutMode;
  title: string;
  subtitle: string;
  dateText: string;
  fontId: string;
  colors: {
    background: string | null; // null = pakai default template
    accent: string | null;
    text: string | null;
  };
  toggles: {
    showDate: boolean;
    showRarityBadge: boolean;
    showBarcode: boolean;
    roundedCorners: boolean;
  };
  grainIntensity: number; // 0 - 100
}

export interface StickerItem {
  id: string;
  stickerKey: string;
  x: number;          // normalized 0 - 1 terhadap lebar kartu
  y: number;          // normalized 0 - 1 terhadap tinggi kartu
  scale: number;
  rotation: number;   // degrees
  flipX: boolean;
}

export interface DoodleStroke {
  id: string;
  color: string;
  size: number;
  isEraser: boolean;
  isGlow?: boolean;
  points: Array<{ x: number; y: number }>; // normalized 0 - 1
}

export interface DoodleToolSettings {
  color: string;
  size: number;
  isEraser: boolean;
  isGlow: boolean;
}

export interface FontOption {
  id: FontId;
  label: string;
  styleTag: string;
  cssFamily: string;
  canvasFamily: string;
  displayCanvasFamily?: string;
  sampleText: string;
}

export interface ColorPalettePreset {
  id: string;
  label: string;
  colors: {
    background: string | null;
    accent: string | null;
    text: string | null;
  };
  swatches: [string, string, string];
}

export interface RarityMeta {
  tier: RarityTier;
  label: string;
  badgeText: string;
  probability: number;
  finishName: string;
  accentColor: string;
  softBgColor: string;
  borderColor: string;
}

export interface FilterDefinition {
  id: string;
  name: string;
  category: FilterCategory;
  description: string;
  defaultIntensity: number;
  isDistortion?: boolean;
}

export interface StickerDefinition {
  key: string;
  label: string;
  category: StickerCategory;
  viewBox: string;
  svgBody: string;
}

export interface EditorHistorySnapshot {
  shots: CapturedShot[];
  card: CardCustomization;
  stickers: StickerItem[];
  doodles: DoodleStroke[];
}
