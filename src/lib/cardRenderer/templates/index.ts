import type { TemplateId } from '../../../types/photobooth';
import type { TemplateRenderContext } from '../canvasUtils';
import { renderArcadeGameboy } from './arcadeGameboy';
import { renderCoquetteRibbon } from './coquetteRibbon';
import { renderCyberIdCard } from './cyberIdCard';
import { renderGrungeNewspaper } from './grungeNewspaper';
import { renderKpopPhotocard } from './kpopPhotocard';
import { renderMangaComicStrip } from './mangaComicStrip';
import { renderMinimalistGallery } from './minimalistGallery';
import { renderPastelDiary } from './pastelDiary';
import { renderPolaroidClassic } from './polaroidClassic';
import { renderRetroGridPop } from './retroGridPop';
import { renderScrapbookTape } from './scrapbookTape';
import { renderThermalReceipt } from './thermalReceipt';
import { renderVintageFilm35mm } from './vintageFilm35mm';
import { renderY2kCyberChrome } from './y2kCyberChrome';
import { renderY2kStickerBomb } from './y2kStickerBomb';

export type TemplateRendererFn = (rc: TemplateRenderContext) => void;

export const TEMPLATE_RENDERERS: Record<TemplateId, TemplateRendererFn> = {
  'polaroid-classic': renderPolaroidClassic,
  'y2k-cyber-chrome': renderY2kCyberChrome,
  'grunge-newspaper': renderGrungeNewspaper,
  'thermal-receipt': renderThermalReceipt,
  'coquette-ribbon': renderCoquetteRibbon,
  'retro-grid-pop': renderRetroGridPop,
  'kpop-photocard': renderKpopPhotocard,
  'cyber-id-card': renderCyberIdCard,
  'manga-comic-strip': renderMangaComicStrip,
  'vintage-film-35mm': renderVintageFilm35mm,
  y2kStickerBomb: renderY2kStickerBomb,
  minimalistGallery: renderMinimalistGallery,
  scrapbookTape: renderScrapbookTape,
  arcadeGameboy: renderArcadeGameboy,
  pastelDiary: renderPastelDiary,
};

export function getTemplateRenderer(templateId: string): TemplateRendererFn {
  return (
    TEMPLATE_RENDERERS[templateId as TemplateId] ?? renderPolaroidClassic
  );
}
