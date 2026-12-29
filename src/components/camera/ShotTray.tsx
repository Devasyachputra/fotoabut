import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { useAudio } from '../../hooks/useAudio';
import { useSessionStore } from '../../state/useSessionStore';
import type { CapturedShot } from '../../types/photobooth';

export interface ShotTrayProps {
  shots: CapturedShot[];
  slotCount: number;
  retakeSlotIndex: number | null;
  onSelectRetakeSlot: (slotIndex: number) => void;
  onReplaceSlotFromGallery: (slotIndex: number, file: File) => void;
  onClearAll: () => void;
}

export const ShotTray: React.FC<ShotTrayProps> = ({
  shots,
  slotCount,
  retakeSlotIndex,
  onSelectRetakeSlot,
  onReplaceSlotFromGallery,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingUploadSlot, setPendingUploadSlot] = useState<number>(0);
  const cancelSlotRetake = useSessionStore((s) => s.cancelSlotRetake);
  const audio = useAudio();

  const openSlotGalleryPicker = (slotIdx: number) => {
    audio.playTap();
    setPendingUploadSlot(slotIdx);
    fileInputRef.current?.click();
  };

  return (
    <section className="tactile-card rounded-3xl p-3 sm:p-3.5 space-y-2.5 w-full max-w-full min-w-0 overflow-x-clip">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#1C1B19]">
            Shot Tray ({ Math.min(shots.length, slotCount) }/{slotCount})
          </span>
          {retakeSlotIndex !== null && (
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                cancelSlotRetake();
              }}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F0ED] text-[#4A6B63]"
            >
              Slot #{retakeSlotIndex + 1} aktif · Batal
            </button>
          )}
        </div>

        {shots.length > 0 && (
          <button
            type="button"
            onClick={() => {
              audio.playTap();
              onClearAll();
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8E8A81] hover:text-[#C64B4B] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Interactive Slot Thumbnails */}
      <div
        className={`grid gap-2.5 ${
          slotCount === 4
            ? 'grid-cols-4'
            : slotCount === 2
              ? 'grid-cols-2'
              : 'grid-cols-3'
        }`}
      >
        {Array.from({ length: slotCount }).map((_, idx) => {
          const shot = shots[idx];
          const isTargetRetake = retakeSlotIndex === idx;

          if (!shot) {
            return (
              <button
                key={`empty-${idx}`}
                type="button"
                onClick={() => openSlotGalleryPicker(idx)}
                title={`Isi Slot #${idx + 1} dari Galeri`}
                className={[
                  'aspect-4/3 rounded-2xl border border-dashed flex flex-col items-center justify-center gap-1 transition-colors',
                  isTargetRetake
                    ? 'border-[#4A6B63] bg-[#E6F0ED]/50 text-[#4A6B63]'
                    : 'border-[#1C1B19]/16 bg-[#F6F5F0]/80 text-[#8E8A81] hover:border-[#1C1B19]/35 hover:text-[#5E5B54]',
                ].join(' ')}
              >
                <span className="text-xs font-bold tabular-nums">
                  0{idx + 1}
                </span>
                <ImagePlus className="w-3.5 h-3.5 opacity-75" />
              </button>
            );
          }

          return (
            <motion.div
              key={shot.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className={[
                'group relative aspect-4/3 rounded-2xl overflow-hidden bg-[#ECEAE3] border transition-all',
                isTargetRetake
                  ? 'ring-2 ring-[#4A6B63] border-[#4A6B63]'
                  : 'border-[#1C1B19]/10',
              ].join(' ')}
            >
              <img
                src={shot.dataUrl}
                alt={`Slot ${idx + 1}`}
                className="w-full h-full object-cover block"
              />

              {/* Top Slot Number Pill */}
              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#1C1B19]/65 backdrop-blur-xs text-[10px] font-bold text-white tabular-nums">
                0{idx + 1}
              </span>

              {/* Bottom Tactile Action Bar (Retake Camera / Replace Gallery) */}
              <div className="absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 p-0.5 rounded-xl bg-[#1C1B19]/68 backdrop-blur-xs">
                <button
                  type="button"
                  onClick={() => {
                    audio.playTap();
                    onSelectRetakeSlot(idx);
                  }}
                  title={`Ulangi Slot #${idx + 1} dengan Kamera`}
                  className={[
                    'flex-1 h-6 rounded-lg flex items-center justify-center transition-colors',
                    isTargetRetake
                      ? 'bg-[#86EFAC] text-[#1C1B19]'
                      : 'text-white hover:bg-white/20',
                  ].join(' ')}
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openSlotGalleryPicker(idx)}
                  title={`Ganti Slot #${idx + 1} dari Galeri`}
                  className="flex-1 h-6 rounded-lg flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Single-slot Gallery Replacement Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onReplaceSlotFromGallery(pendingUploadSlot, file);
            e.target.value = '';
          }
        }}
      />
    </section>
  );
};
