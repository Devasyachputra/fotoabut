import React from 'react';
import { RotateCcw } from 'lucide-react';

export interface SliderProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  formatValue?: (val: number) => string;
  showValue?: boolean;
  onChange: (value: number) => void;
  onScrubStart?: () => void;
  onReset?: () => void;
  showReset?: boolean;
  disabled?: boolean;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  formatValue = (v) => `${v}`,
  showValue = true,
  onChange,
  onScrubStart,
  onReset,
  showReset = false,
  disabled = false,
  className = '',
}) => {
  const range = max - min;
  const percentage =
    range > 0 ? Math.max(0, Math.min(100, ((value - min) / range) * 100)) : 0;

  return (
    <div className={`w-full select-none ${className}`}>
      {(Boolean(label) || showValue) && (
        <div className="flex items-center justify-between mb-1.5 gap-2">
          {label && (
            <span className="text-xs font-medium text-[#5E5B54] tracking-tight">
              {label}
            </span>
          )}
          <div className="flex items-center gap-1.5 ml-auto">
            {showValue && (
              <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-lg bg-[#ECEAE3] text-[#1C1B19]">
                {formatValue(value)}
              </span>
            )}
            {showReset && onReset && (
              <button
                type="button"
                onClick={onReset}
                title="Reset"
                className="p-1 rounded-lg text-[#8E8A81] hover:text-[#1C1B19] hover:bg-[#ECEAE3] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="relative flex items-center h-7">
        {/* Recessed Track */}
        <div className="absolute inset-x-0 h-1.5 rounded-full bg-[#E2DFD6] overflow-hidden pointer-events-none">
          <div
            className="h-full rounded-full bg-[#4A6B63] transition-[width] duration-75"
            style={{ width: `${percentage}%` }}
          />
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onPointerDown={onScrubStart}
          onChange={(e) => onChange(Number(e.target.value))}
          className="sv-range relative z-10 w-full h-7 disabled:opacity-40"
        />
      </div>
    </div>
  );
};
