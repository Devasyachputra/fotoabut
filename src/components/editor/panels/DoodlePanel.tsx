import React from 'react';
import { Eraser, Paintbrush, Pipette, Sparkles, Trash2 } from 'lucide-react';
import { useAudio } from '../../../hooks/useAudio';
import { useSessionStore } from '../../../state/useSessionStore';
import { Button, Slider } from '../../ui';

const DOODLE_SWATCHES = [
  '#1C1B19',
  '#FFFFFF',
  '#4A6B63',
  '#EF476F',
  '#F78C6B',
  '#FFD166',
  '#06D6A0',
  '#6B53C4',
  '#F472B6',
];

export const DoodlePanel: React.FC = () => {
  const doodleTool = useSessionStore((s) => s.doodleTool);
  const updateDoodleTool = useSessionStore((s) => s.updateDoodleTool);
  const doodlesCount = useSessionStore((s) => s.doodles.length);
  const clearDoodles = useSessionStore((s) => s.clearDoodles);

  const audio = useAudio();

  return (
    <div className="space-y-3.5 w-full max-w-full min-w-0">
      {/* Tool Mode Row: Brush, Glow Toggle, Eraser, Clear All */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={!doodleTool.isEraser ? 'primary' : 'subtle'}
            leftIcon={<Paintbrush className="w-3.5 h-3.5" />}
            onClick={() => {
              audio.playTap();
              updateDoodleTool({ isEraser: false });
            }}
          >
            Kuas
          </Button>

          <Button
            size="sm"
            variant={
              !doodleTool.isEraser && doodleTool.isGlow ? 'accent' : 'subtle'
            }
            disabled={doodleTool.isEraser}
            leftIcon={<Sparkles className="w-3.5 h-3.5" />}
            onClick={() => {
              audio.playTap();
              updateDoodleTool({ isGlow: !doodleTool.isGlow, isEraser: false });
            }}
          >
            Glow
          </Button>

          <Button
            size="sm"
            variant={doodleTool.isEraser ? 'primary' : 'subtle'}
            leftIcon={<Eraser className="w-3.5 h-3.5" />}
            onClick={() => {
              audio.playTap();
              updateDoodleTool({ isEraser: true });
            }}
          >
            Eraser
          </Button>
        </div>

        {doodlesCount > 0 && (
          <Button
            size="sm"
            variant="danger"
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => {
              audio.playTap();
              clearDoodles();
            }}
          >
            Clear
          </Button>
        )}
      </div>

      {/* Brush Color Swatches + Custom Color Picker */}
      {!doodleTool.isEraser && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {DOODLE_SWATCHES.map((swatch) => {
            const active =
              doodleTool.color.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                aria-label={`Warna kuas ${swatch}`}
                onClick={() => {
                  audio.playTap();
                  updateDoodleTool({ color: swatch });
                }}
                style={{ backgroundColor: swatch }}
                className={[
                  'w-7 h-7 rounded-full border transition-transform active:scale-90',
                  active
                    ? 'ring-2 ring-[#4A6B63] ring-offset-2 ring-offset-white scale-105 border-black/30'
                    : 'border-black/15 hover:scale-105',
                ].join(' ')}
              />
            );
          })}

          <label
            title="Pilih warna kuas bebas"
            className="w-7 h-7 rounded-full bg-[#ECEAE3] border border-[#1C1B19]/15 flex items-center justify-center cursor-pointer hover:bg-[#E2DFD6] transition-colors"
          >
            <Pipette className="w-3.5 h-3.5 text-[#1C1B19]" />
            <input
              type="color"
              value={doodleTool.color}
              onChange={(e) => updateDoodleTool({ color: e.target.value })}
              className="sr-only"
            />
          </label>
        </div>
      )}

      {/* Brush / Eraser Size Slider */}
      <Slider
        label={doodleTool.isEraser ? 'Ukuran Penghapus' : 'Ukuran Kuas'}
        value={doodleTool.size}
        min={2}
        max={24}
        step={1}
        formatValue={(v) => `${v}px`}
        onChange={(val) => updateDoodleTool({ size: val })}
      />
    </div>
  );
};
