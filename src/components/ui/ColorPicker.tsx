import React from 'react';
import { Pipette, RotateCcw } from 'lucide-react';

export interface ColorPickerProps {
  label: string;
  value: string | null;
  fallbackHex?: string;
  presets?: string[];
  onChange: (hex: string | null, isContinuous?: boolean) => void;
  onPickStart?: () => void;
  allowAuto?: boolean;
  className?: string;
}

const DEFAULT_SWATCHES = [
  '#1C1B19',
  '#F6F5F0',
  '#4A6B63',
  '#C87A53',
  '#E88DA2',
  '#6B53C4',
  '#377294',
  '#D9A441',
];

export const ColorPicker: React.FC<ColorPickerProps> = ({
  label,
  value,
  fallbackHex = '#1C1B19',
  presets = DEFAULT_SWATCHES,
  onChange,
  onPickStart,
  allowAuto = true,
  className = '',
}) => {
  const effectiveHex = value ?? fallbackHex;

  return (
    <div className={`space-y-2 min-w-0 max-w-full ${className}`}>
      <div className="flex items-center justify-between gap-1.5 flex-wrap min-w-0">
        <span className="text-xs font-medium text-[#5E5B54] truncate">
          {label}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {allowAuto && value !== null && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#ECEAE3] text-[#5E5B54] hover:text-[#1C1B19] transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Default
            </button>
          )}

          <label
            onPointerDown={onPickStart}
            className="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-[#1C1B19]/12 shadow-2xs cursor-pointer hover:border-[#1C1B19]/25 transition-colors"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
              style={{ backgroundColor: effectiveHex }}
            />
            <span className="text-[11px] font-mono font-medium text-[#1C1B19] uppercase">
              {value ?? 'Auto'}
            </span>
            <Pipette className="w-3 h-3 text-[#8E8A81]" />
            <input
              type="color"
              value={effectiveHex}
              onChange={(e) => onChange(e.target.value, true)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {presets.map((swatch) => {
          const isSelected =
            value !== null && value.toLowerCase() === swatch.toLowerCase();
          return (
            <button
              key={swatch}
              type="button"
              aria-label={`Pilih warna ${swatch}`}
              onClick={() => onChange(swatch)}
              className={[
                'w-7 h-7 rounded-full border transition-transform active:scale-90',
                isSelected
                  ? 'ring-2 ring-[#4A6B63] ring-offset-2 ring-offset-[#F6F5F0] scale-105 border-black/25'
                  : 'border-black/12 hover:scale-105',
              ].join(' ')}
              style={{ backgroundColor: swatch }}
            />
          );
        })}
      </div>
    </div>
  );
};
