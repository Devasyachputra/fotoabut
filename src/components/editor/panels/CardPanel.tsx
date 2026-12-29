import React, { useRef } from 'react';
import {
  ArrowLeftRight,
  Camera,
  FlipHorizontal2,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  Palette,
  RotateCcw,
  Rows3,
  Sliders,
  Type,
  Wand2,
} from 'lucide-react';
import { CARD_TEMPLATES, getTemplateMeta } from '../../../config/cardTemplates';
import { COLOR_PALETTE_PRESETS, STUDIO_FONTS } from '../../../config/fonts';
import { useAudio } from '../../../hooks/useAudio';
import { processGalleryFileToShot } from '../../../lib/captureFrame';
import {
  DEFAULT_SLOT_TRANSFORM,
  sessionStore,
  useSessionStore,
} from '../../../state/useSessionStore';
import type { CardLayoutMode, CardSubTab } from '../../../types/photobooth';
import { Button, ColorPicker, Slider, Tabs, type TabOption } from '../../ui';

const SUB_TABS: Array<TabOption<CardSubTab>> = [
  { id: 'template', label: 'Template', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
  { id: 'text', label: 'Teks', icon: <Type className="w-3.5 h-3.5" /> },
  { id: 'style', label: 'Warna & Font', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'photos', label: 'Atur Foto', icon: <ImageIcon className="w-3.5 h-3.5" /> },
  { id: 'effects', label: 'Efek', icon: <Sliders className="w-3.5 h-3.5" /> },
];

const LAYOUT_OPTIONS: Array<{
  id: CardLayoutMode;
  label: string;
  hint: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'strip',
    label: 'Manjang (Strip)',
    hint: 'Story',
    icon: <Rows3 className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'grid',
    label: 'Kotak (Grid)',
    hint: 'Feed',
    icon: <LayoutGrid className="w-3.5 h-3.5 shrink-0" />,
  },
];

export const CardPanel: React.FC = () => {
  const activeSubTab = useSessionStore((s) => s.activeCardSubTab);
  const setActiveSubTab = useSessionStore((s) => s.setActiveCardSubTab);

  const card = useSessionStore((s) => s.card);
  const updateCard = useSessionStore((s) => s.updateCard);
  const updateCardColors = useSessionStore((s) => s.updateCardColors);
  const resetCardColors = useSessionStore((s) => s.resetCardColors);
  const updateCardToggles = useSessionStore((s) => s.updateCardToggles);
  const randomizeVibeQuote = useSessionStore((s) => s.randomizeVibeQuote);

  const shots = useSessionStore((s) => s.shots);
  const slotCount = useSessionStore((s) => s.slotCount);
  const selectedSlotIndex = useSessionStore((s) => s.selectedSlotIndex);
  const setSelectedSlotIndex = useSessionStore((s) => s.setSelectedSlotIndex);
  const updateShotTransform = useSessionStore((s) => s.updateShotTransform);
  const resetShotTransform = useSessionStore((s) => s.resetShotTransform);
  const swapShots = useSessionStore((s) => s.swapShots);
  const startSlotRetake = useSessionStore((s) => s.startSlotRetake);
  const recordHistoryCheckpoint = useSessionStore((s) => s.recordHistoryCheckpoint);

  const audio = useAudio();
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);

  const activeTemplate = getTemplateMeta(card.templateId);
  const activeLayoutMode: CardLayoutMode = card.layoutMode ?? 'strip';
  const safeSlotIdx = Math.min(selectedSlotIndex, slotCount - 1);
  const currentShot = shots[safeSlotIdx];
  const currentTransform = currentShot?.transform ?? DEFAULT_SLOT_TRANSFORM;

  const handleReplaceFromGallery = async (file: File) => {
    const current = sessionStore.getState();
    const newShot = await processGalleryFileToShot(file, {
      filterId: 'normal',
      intensity: 100,
      applyActiveFilter: false,
    });
    current.addOrReplaceShot(newShot, safeSlotIdx);
    audio.playPop();
  };

  return (
    <div className="space-y-3 w-full max-w-full min-w-0">
      {/* Quick 1-Click Card Shape Switcher: Manjang (Strip) vs Kotak (Grid) */}
      <div className="flex flex-col gap-1 min-w-0">
        <div className="tactile-well p-1 rounded-2xl grid grid-cols-2 gap-1 w-full min-w-0">
          {LAYOUT_OPTIONS.map((opt) => {
            const isActive = activeLayoutMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (activeLayoutMode === opt.id) return;
                  audio.playTap();
                  updateCard({ layoutMode: opt.id });
                }}
                className={[
                  'min-w-0 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl text-xs transition-all',
                  isActive
                    ? 'bg-white text-[#1C1B19] font-bold shadow-[0_2px_6px_rgba(28,27,25,0.08)] border border-[#1C1B19]/8'
                    : 'text-[#5E5B54] hover:text-[#1C1B19] font-medium',
                ].join(' ')}
              >
                <span className={isActive ? 'text-[#4A6B63]' : 'text-[#8E8A81]'}>
                  {opt.icon}
                </span>
                <span className="truncate">{opt.label}</span>
                <span
                  className={`hidden min-[380px]:inline-block text-[10px] px-1.5 py-0.2 rounded-md shrink-0 ${
                    isActive
                      ? 'bg-[#E6F0ED] text-[#4A6B63] font-semibold'
                      : 'bg-black/5 text-[#8E8A81]'
                  }`}
                >
                  {opt.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Sub-Tabs Rail (Scrollable & Anti-Overflow) */}
      <Tabs
        options={SUB_TABS}
        value={activeSubTab}
        onChange={(sub) => {
          audio.playTap();
          setActiveSubTab(sub);
        }}
        layoutId="card-studio-subtabs"
        size="sm"
        scrollable
        fullWidth={false}
      />

      {/* 1. SUB-TAB: 15 TEMPLATES */}
      {activeSubTab === 'template' && (
        <div className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2 px-0.5 min-w-0">
            <span className="text-[11px] font-semibold text-[#5E5B54] truncate">
              {CARD_TEMPLATES.length} Varian Desain
            </span>
            <span className="text-[11px] font-medium text-[#4A6B63] truncate">
              {activeTemplate.name}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[256px] overflow-y-auto thin-scrollbar pr-0.5 pb-1 min-w-0">
            {CARD_TEMPLATES.map((tpl, idx) => {
              const isSelected = card.templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    updateCard({ templateId: tpl.id });
                  }}
                  className={[
                    'min-w-0 p-2.5 rounded-2xl border text-left transition-all active:scale-98',
                    isSelected
                      ? 'bg-[#1C1B19] text-[#F6F5F0] border-[#1C1B19] shadow-xs'
                      : 'bg-[#F6F5F0]/85 text-[#1C1B19] border-[#1C1B19]/10 hover:bg-white',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-1 mb-1 min-w-0">
                    <span className="text-[11px] sm:text-xs font-bold truncate min-w-0">
                      {idx + 1}. {tpl.name}
                    </span>
                    <span className="flex -space-x-1 shrink-0">
                      {[
                        tpl.defaultColors.background,
                        tpl.defaultColors.accent,
                        tpl.defaultColors.text,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          style={{ backgroundColor: hex }}
                          className="w-2.5 h-2.5 rounded-full border border-black/20"
                        />
                      ))}
                    </span>
                  </div>
                  <p
                    className={`text-[10px] leading-snug truncate ${
                      isSelected ? 'text-white/70' : 'text-[#5E5B54]'
                    }`}
                  >
                    {tpl.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. SUB-TAB: TEKS & VIBE QUOTE */}
      {activeSubTab === 'text' && (
        <div className="space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap min-w-0">
            <span className="text-xs font-semibold text-[#5E5B54]">
              Teks & Caption
            </span>
            <Button
              size="sm"
              variant="subtle"
              leftIcon={<Wand2 className="w-3.5 h-3.5 text-[#4A6B63]" />}
              onClick={() => {
                randomizeVibeQuote();
                audio.playPop();
              }}
            >
              Acak Quote
            </Button>
          </div>

          <div className="space-y-2.5 min-w-0">
            <div className="min-w-0">
              <label className="block text-[11px] font-medium text-[#5E5B54] mb-1">
                Judul Kartu
              </label>
              <input
                type="text"
                maxLength={48}
                value={card.title}
                placeholder="Tulis judul atau vibe..."
                onFocus={recordHistoryCheckpoint}
                onChange={(e) =>
                  updateCard({ title: e.target.value }, { recordHistory: false })
                }
                className="w-full min-w-0 h-10 px-3 rounded-xl bg-[#F6F5F0] border border-[#1C1B19]/12 text-sm text-[#1C1B19] focus:outline-none focus:border-[#4A6B63] focus:bg-white transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 min-[355px]:grid-cols-2 gap-2.5 min-w-0">
              <div className="min-w-0">
                <label className="block text-[11px] font-medium text-[#5E5B54] mb-1">
                  Subtitle / Username
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={card.subtitle}
                  placeholder="@username"
                  onFocus={recordHistoryCheckpoint}
                  onChange={(e) =>
                    updateCard(
                      { subtitle: e.target.value },
                      { recordHistory: false }
                    )
                  }
                  className="w-full min-w-0 h-9 px-3 rounded-xl bg-[#F6F5F0] border border-[#1C1B19]/12 text-xs text-[#1C1B19] focus:outline-none focus:border-[#4A6B63] focus:bg-white transition-colors"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-[11px] font-medium text-[#5E5B54] mb-1">
                  Tanggal
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={card.dateText}
                  placeholder="2026.12.30"
                  onFocus={recordHistoryCheckpoint}
                  onChange={(e) =>
                    updateCard(
                      { dateText: e.target.value },
                      { recordHistory: false }
                    )
                  }
                  className="w-full min-w-0 h-9 px-3 rounded-xl bg-[#F6F5F0] border border-[#1C1B19]/12 text-xs font-mono text-[#1C1B19] focus:outline-none focus:border-[#4A6B63] focus:bg-white transition-colors"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SUB-TAB: WARNA & 5 GOOGLE FONTS */}
      {activeSubTab === 'style' && (
        <div className="space-y-3.5 max-h-[260px] overflow-y-auto thin-scrollbar pr-0.5 min-w-0">
          {/* 5 Google Fonts Typography Responsive Grid */}
          <div className="space-y-1.5 min-w-0">
            <span className="text-xs font-medium text-[#5E5B54] block">
              Tipografi (5 Google Fonts)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 min-w-0">
              {STUDIO_FONTS.map((font) => {
                const isSelected = card.fontId === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      audio.playTap();
                      updateCard({ fontId: font.id });
                    }}
                    className={[
                      'min-w-0 px-2.5 py-2 rounded-xl border text-left transition-all',
                      isSelected
                        ? 'bg-[#1C1B19] text-[#F6F5F0] border-[#1C1B19]'
                        : 'bg-[#F6F5F0] text-[#1C1B19] border-[#1C1B19]/10 hover:bg-white',
                    ].join(' ')}
                  >
                    <span
                      style={{ fontFamily: font.cssFamily }}
                      className="block text-xs font-bold leading-tight truncate"
                    >
                      {font.label}
                    </span>
                    <span
                      className={`block text-[10px] truncate ${
                        isSelected ? 'text-white/65' : 'text-[#8E8A81]'
                      }`}
                    >
                      {font.styleTag}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6 Preset Color Palettes Responsive Grid */}
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap min-w-0">
              <span className="text-xs font-medium text-[#5E5B54]">
                Preset Tema Warna
              </span>
              {(card.colors.background ||
                card.colors.accent ||
                card.colors.text) && (
                <button
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    resetCardColors();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4A6B63] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Default
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 min-w-0">
              {COLOR_PALETTE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    if (preset.id === 'default') {
                      resetCardColors();
                    } else {
                      updateCardColors(preset.colors);
                    }
                  }}
                  className="min-w-0 inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#F6F5F0] hover:bg-white border border-[#1C1B19]/10 text-xs font-medium transition-colors"
                >
                  <span className="flex -space-x-1 shrink-0">
                    {preset.swatches.map((hex, i) => (
                      <span
                        key={i}
                        style={{ backgroundColor: hex }}
                        className="w-3 h-3 rounded-full border border-black/15"
                      />
                    ))}
                  </span>
                  <span className="truncate">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Color Pickers (Background, Accent, Text) */}
          <div className="space-y-3 pt-1 border-t border-[#1C1B19]/8 min-w-0">
            <ColorPicker
              label="Background Kartu"
              value={card.colors.background}
              fallbackHex={activeTemplate.defaultColors.background}
              onPickStart={recordHistoryCheckpoint}
              onChange={(hex, isCont) =>
                updateCardColors(
                  { background: hex },
                  { recordHistory: !isCont }
                )
              }
            />
            <ColorPicker
              label="Warna Aksen"
              value={card.colors.accent}
              fallbackHex={activeTemplate.defaultColors.accent}
              onPickStart={recordHistoryCheckpoint}
              onChange={(hex, isCont) =>
                updateCardColors({ accent: hex }, { recordHistory: !isCont })
              }
            />
            <ColorPicker
              label="Warna Teks"
              value={card.colors.text}
              fallbackHex={activeTemplate.defaultColors.text}
              onPickStart={recordHistoryCheckpoint}
              onChange={(hex, isCont) =>
                updateCardColors({ text: hex }, { recordHistory: !isCont })
              }
            />
          </div>
        </div>
      )}

      {/* 4. SUB-TAB: ATUR FOTO PER-SLOT (Zoom, Pan X/Y, Flip, Swap, Replace, Retake) */}
      {activeSubTab === 'photos' && (
        <div className="space-y-3 max-h-[260px] overflow-y-auto thin-scrollbar pr-0.5 min-w-0">
          {/* Responsive Slot Selector Pills */}
          <div
            className={`grid gap-1.5 min-w-0 ${
              slotCount >= 4
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-3'
            }`}
          >
            {Array.from({ length: slotCount }).map((_, idx) => {
              const isSelected = safeSlotIdx === idx;
              const shot = shots[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    setSelectedSlotIndex(idx);
                  }}
                  className={[
                    'min-w-0 h-9 px-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition-all',
                    isSelected
                      ? 'bg-[#1C1B19] text-white border-[#1C1B19]'
                      : 'bg-[#F6F5F0] text-[#5E5B54] border-[#1C1B19]/10 hover:bg-white',
                  ].join(' ')}
                >
                  {shot?.dataUrl && (
                    <img
                      src={shot.dataUrl}
                      alt=""
                      className="w-5 h-4 rounded-xs object-cover border border-white/25 shrink-0"
                    />
                  )}
                  <span className="truncate">Slot {idx + 1}</span>
                </button>
              );
            })}
          </div>

          {/* Zoom & Pan Sliders */}
          <div className="space-y-2.5 min-w-0">
            <Slider
              label={`Zoom Foto #${safeSlotIdx + 1}`}
              value={currentTransform.zoom}
              min={1}
              max={2}
              step={0.02}
              formatValue={(v) => `${v.toFixed(2)}x`}
              onScrubStart={recordHistoryCheckpoint}
              onChange={(val) =>
                updateShotTransform(
                  safeSlotIdx,
                  { zoom: val },
                  { recordHistory: false }
                )
              }
              showReset={currentTransform.zoom !== 1}
              onReset={() => updateShotTransform(safeSlotIdx, { zoom: 1 })}
            />

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 min-w-0">
              <Slider
                label="Geser X"
                value={currentTransform.offsetX}
                min={-100}
                max={100}
                step={1}
                formatValue={(v) => `${v}%`}
                onScrubStart={recordHistoryCheckpoint}
                onChange={(val) =>
                  updateShotTransform(
                    safeSlotIdx,
                    { offsetX: val },
                    { recordHistory: false }
                  )
                }
              />
              <Slider
                label="Geser Y"
                value={currentTransform.offsetY}
                min={-100}
                max={100}
                step={1}
                formatValue={(v) => `${v}%`}
                onScrubStart={recordHistoryCheckpoint}
                onChange={(val) =>
                  updateShotTransform(
                    safeSlotIdx,
                    { offsetY: val },
                    { recordHistory: false }
                  )
                }
              />
            </div>
          </div>

          {/* Flip, Reset, & 1-Click Swap Slot Row */}
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5 min-w-0">
            <Button
              size="sm"
              variant={currentTransform.flipX ? 'accent' : 'subtle'}
              leftIcon={<FlipHorizontal2 className="w-3.5 h-3.5" />}
              onClick={() => {
                audio.playTap();
                updateShotTransform(safeSlotIdx, {
                  flipX: !currentTransform.flipX,
                });
              }}
            >
              Flip
            </Button>

            <Button
              size="sm"
              variant="subtle"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={() => {
                audio.playTap();
                resetShotTransform(safeSlotIdx);
              }}
            >
              Reset
            </Button>

            {Array.from({ length: slotCount }).map((_, targetIdx) => {
              if (targetIdx === safeSlotIdx || !shots[targetIdx]) return null;
              return (
                <Button
                  key={targetIdx}
                  size="sm"
                  variant="secondary"
                  leftIcon={<ArrowLeftRight className="w-3 h-3 text-[#4A6B63]" />}
                  onClick={() => {
                    swapShots(safeSlotIdx, targetIdx);
                    setSelectedSlotIndex(targetIdx);
                    audio.playPop();
                  }}
                >
                  Tukar #{targetIdx + 1}
                </Button>
              );
            })}
          </div>

          {/* Replace from Gallery or Retake Camera for this Slot */}
          <div className="grid grid-cols-1 min-[355px]:grid-cols-2 gap-2 pt-1 border-t border-[#1C1B19]/8 min-w-0">
            <Button
              size="sm"
              variant="secondary"
              fullWidth
              leftIcon={<ImagePlus className="w-3.5 h-3.5 text-[#4A6B63]" />}
              onClick={() => replaceFileInputRef.current?.click()}
              className="min-w-0"
            >
              Ganti Foto
            </Button>
            <Button
              size="sm"
              variant="secondary"
              fullWidth
              leftIcon={<Camera className="w-3.5 h-3.5" />}
              onClick={() => {
                audio.playTap();
                startSlotRetake(safeSlotIdx);
              }}
              className="min-w-0"
            >
              Retake Kamera
            </Button>

            <input
              ref={replaceFileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleReplaceFromGallery(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>
      )}

      {/* 5. SUB-TAB: EFEK & ORNAMEN */}
      {activeSubTab === 'effects' && (
        <div className="space-y-3.5 min-w-0">
          <div className="grid grid-cols-1 min-[355px]:grid-cols-2 gap-2 min-w-0">
            {(
              [
                ['showDate', 'Tampilkan Tanggal'],
                ['showRarityBadge', 'Rarity Badge'],
                ['showBarcode', 'Barcode & Ornamen'],
                ['roundedCorners', 'Sudut Membulat'],
              ] as const
            ).map(([key, label]) => {
              const enabled = card.toggles[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    updateCardToggles({ [key]: !enabled });
                  }}
                  className={[
                    'min-w-0 p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-xs font-semibold transition-all',
                    enabled
                      ? 'bg-[#E6F0ED]/75 border-[#4A6B63]/40 text-[#1C1B19]'
                      : 'bg-[#F6F5F0] border-[#1C1B19]/10 text-[#5E5B54]',
                  ].join(' ')}
                >
                  <span className="truncate min-w-0">{label}</span>
                  <span
                    className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      enabled ? 'bg-[#4A6B63] justify-end' : 'bg-[#D6D3C9] justify-start'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white shadow-2xs" />
                  </span>
                </button>
              );
            })}
          </div>

          <Slider
            label="Film / Paper Grain"
            value={card.grainIntensity}
            min={0}
            max={100}
            formatValue={(v) => `${v}%`}
            onScrubStart={recordHistoryCheckpoint}
            onChange={(val) =>
              updateCard({ grainIntensity: val }, { recordHistory: false })
            }
            showReset={card.grainIntensity !== 18}
            onReset={() => updateCard({ grainIntensity: 18 })}
          />
        </div>
      )}
    </div>
  );
};
