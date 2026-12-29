import React, { useState } from 'react';
import { Copy, FlipHorizontal2, Trash2 } from 'lucide-react';
import {
  STICKER_CATEGORIES,
  getStickersByCategory,
} from '../../../config/stickers';
import { useAudio } from '../../../hooks/useAudio';
import { useSessionStore } from '../../../state/useSessionStore';
import type { StickerCategory } from '../../../types/photobooth';
import { Button, Slider, Tabs, type TabOption } from '../../ui';

const CATEGORY_TABS: Array<TabOption<StickerCategory>> = STICKER_CATEGORIES.map(
  (c) => ({
    id: c.id,
    label: c.label,
  })
);

export const StickerPanel: React.FC = () => {
  const [category, setCategory] = useState<StickerCategory>('kawaii');

  const stickers = useSessionStore((s) => s.stickers);
  const selectedStickerId = useSessionStore((s) => s.selectedStickerId);
  const addSticker = useSessionStore((s) => s.addSticker);
  const updateSticker = useSessionStore((s) => s.updateSticker);
  const duplicateSticker = useSessionStore((s) => s.duplicateSticker);
  const removeSticker = useSessionStore((s) => s.removeSticker);
  const clearStickers = useSessionStore((s) => s.clearStickers);
  const recordHistoryCheckpoint = useSessionStore(
    (s) => s.recordHistoryCheckpoint
  );

  const audio = useAudio();
  const visibleStickers = getStickersByCategory(category);
  const selectedSticker = stickers.find((s) => s.id === selectedStickerId);

  return (
    <div className="space-y-3 w-full max-w-full min-w-0">
      {/* Sticker Category Tabs */}
      <Tabs
        options={CATEGORY_TABS}
        value={category}
        onChange={(next) => {
          audio.playTap();
          setCategory(next);
        }}
        layoutId="sticker-category-tabs"
        size="sm"
        scrollable
        fullWidth={false}
        className="w-full"
      />

      {/* Vector SVG Sticker Catalog Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 min-w-0">
        {visibleStickers.map((stk) => (
          <button
            key={stk.key}
            type="button"
            title={`Tambah ${stk.label}`}
            onClick={() => {
              addSticker(stk.key);
              audio.playPop();
            }}
            className="aspect-square p-2 rounded-2xl bg-[#F6F5F0] hover:bg-white border border-[#1C1B19]/10 hover:border-[#4A6B63]/50 flex items-center justify-center transition-all active:scale-92"
          >
            <svg
              viewBox={stk.viewBox}
              className="w-full h-full"
              dangerouslySetInnerHTML={{ __html: stk.svgBody }}
            />
          </button>
        ))}
      </div>

      {/* Selected Sticker Precision Controls */}
      {selectedSticker ? (
        <div className="p-3 rounded-2xl bg-[#F6F5F0] border border-[#1C1B19]/8 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1C1B19]">
              Edit Stiker Terpilih
            </span>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  audio.playTap();
                  updateSticker(selectedSticker.id, {
                    flipX: !selectedSticker.flipX,
                  });
                }}
                title="Flip Horizontal"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  audio.playPop();
                  duplicateSticker(selectedSticker.id);
                }}
                title="Duplikat"
              >
                <Copy className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  audio.playTap();
                  removeSticker(selectedSticker.id);
                }}
                title="Hapus"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 min-w-0">
            <Slider
              label="Ukuran"
              value={selectedSticker.scale}
              min={0.4}
              max={2.8}
              step={0.05}
              formatValue={(v) => `${v.toFixed(1)}x`}
              onScrubStart={recordHistoryCheckpoint}
              onChange={(val) =>
                updateSticker(
                  selectedSticker.id,
                  { scale: val },
                  { recordHistory: false }
                )
              }
            />
            <Slider
              label="Rotasi"
              value={selectedSticker.rotation}
              min={-180}
              max={180}
              step={1}
              formatValue={(v) => `${v}°`}
              onScrubStart={recordHistoryCheckpoint}
              onChange={(val) =>
                updateSticker(
                  selectedSticker.id,
                  { rotation: val },
                  { recordHistory: false }
                )
              }
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between text-xs text-[#8E8A81] px-1">
          <span>
            Ketuk stiker di atas untuk menambah, lalu geser langsung di kartu.
          </span>
          {stickers.length > 0 && (
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                clearStickers();
              }}
              className="text-[#C64B4B] font-semibold shrink-0 ml-2 hover:underline"
            >
              Hapus Semua
            </button>
          )}
        </div>
      )}
    </div>
  );
};
