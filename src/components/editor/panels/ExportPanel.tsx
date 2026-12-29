import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  RectangleVertical,
  RotateCcw,
  Share2,
  Smartphone,
  Square,
} from 'lucide-react';
import { getCardDimensions } from '../../../config/cardTemplates';
import { useAudio } from '../../../hooks/useAudio';
import {
  EXPORT_RATIO_SPECS,
  buildExportFilename,
  generateExportPngBlob,
  shareOrFallbackDownload,
  triggerPngDownload,
} from '../../../lib/exportCard';
import { sessionStore, useSessionStore } from '../../../state/useSessionStore';
import type { ExportRatio } from '../../../types/photobooth';
import { Button } from '../../ui';

const RATIO_OPTIONS: Array<{
  id: ExportRatio;
  icon: React.ReactNode;
}> = [
  { id: 'original', icon: <RectangleVertical className="w-4 h-4" /> },
  { id: 'story_9_16', icon: <Smartphone className="w-4 h-4" /> },
  { id: 'feed_4_5', icon: <Square className="w-4 h-4" /> },
];

export const ExportPanel: React.FC = () => {
  const exportRatio = useSessionStore((s) => s.exportRatio);
  const setExportRatio = useSessionStore((s) => s.setExportRatio);
  const resetSession = useSessionStore((s) => s.resetSession);
  const templateId = useSessionStore((s) => s.card.templateId);
  const layoutMode = useSessionStore((s) => s.card.layoutMode);
  const slotCount = useSessionStore((s) => s.slotCount);

  const cardDims = getCardDimensions(templateId, slotCount, layoutMode);

  const audio = useAudio();
  const [busyAction, setBusyAction] = useState<'download' | 'share' | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const buildCurrentBlob = async () => {
    const s = sessionStore.getState();
    return generateExportPngBlob({
      shots: s.shots,
      slotCount: s.slotCount,
      card: s.card,
      rarity: s.rarity,
      stickers: s.stickers,
      doodles: s.doodles,
      ratio: s.exportRatio,
    });
  };

  const handleDownload = async () => {
    if (busyAction) return;
    setBusyAction('download');
    audio.playTap();
    try {
      const blob = await buildCurrentBlob();
      const filename = buildExportFilename(exportRatio);
      triggerPngDownload(blob, filename);
      audio.playPop();
      showToast('PNG resolusi penuh berhasil diunduh!');
    } catch {
      showToast('Gagal mengekspor gambar. Silakan coba lagi.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (busyAction) return;
    setBusyAction('share');
    audio.playTap();
    try {
      const blob = await buildCurrentBlob();
      const filename = buildExportFilename(exportRatio);
      const outcome = await shareOrFallbackDownload(blob, filename);
      if (outcome === 'shared') {
        audio.playPop();
        showToast('Kartu berhasil dibagikan!');
      } else if (outcome === 'fallback_downloaded') {
        audio.playPop();
        showToast(
          'Share langsung tidak didukung browser ini — PNG otomatis diunduh!'
        );
      }
    } catch {
      showToast('Gagal membagikan kartu.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-3.5 w-full max-w-full min-w-0">
      {/* Responsive Ratio Selector Cards (2 cols on narrow mobile, 3 cols on sm+) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 min-w-0">
        {RATIO_OPTIONS.map(({ id, icon }) => {
          const spec = EXPORT_RATIO_SPECS[id];
          const isSelected = exportRatio === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                audio.playTap();
                setExportRatio(id);
              }}
              className={[
                'min-w-0 p-2.5 rounded-2xl border flex flex-col items-center text-center gap-1 transition-all active:scale-97 last:col-span-2 sm:last:col-span-1',
                isSelected
                  ? 'bg-[#1C1B19] text-[#F6F5F0] border-[#1C1B19] shadow-xs'
                  : 'bg-[#F6F5F0] text-[#1C1B19] border-[#1C1B19]/10 hover:bg-white',
              ].join(' ')}
            >
              <span className={isSelected ? 'text-[#86EFAC]' : 'text-[#4A6B63]'}>
                {icon}
              </span>
              <span className="text-xs font-bold leading-tight truncate max-w-full">
                {spec.label}
              </span>
              <span
                className={`text-[10px] truncate max-w-full ${
                  isSelected ? 'text-white/65' : 'text-[#8E8A81]'
                }`}
              >
                {id === 'original'
                  ? `${cardDims.width} × ${cardDims.height}`
                  : spec.subLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Primary Download & Native Web Share Buttons (Stacks cleanly below 360px) */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 min-w-0">
        <Button
          variant="primary"
          size="md"
          fullWidth
          disabled={busyAction !== null}
          leftIcon={
            busyAction === 'download' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )
          }
          onClick={() => void handleDownload()}
          className="min-w-0 h-11"
        >
          {busyAction === 'download' ? 'Merender...' : 'Download PNG'}
        </Button>

        <Button
          variant="accent"
          size="md"
          fullWidth
          disabled={busyAction !== null}
          leftIcon={
            busyAction === 'share' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Share2 className="w-4 h-4" />
            )
          }
          onClick={() => void handleShare()}
          className="min-w-0 h-11"
        >
          {busyAction === 'share' ? 'Menyiapkan...' : 'Share Langsung'}
        </Button>
      </div>

      {/* Status Confirmation Banner */}
      {statusMessage && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#E6F0ED] text-[#2F4F48] text-xs font-medium min-w-0">
          <CheckCircle2 className="w-4 h-4 text-[#4A6B63] shrink-0" />
          <span className="min-w-0 break-words">{statusMessage}</span>
        </div>
      )}

      {/* Start New Photobooth Session */}
      <div className="pt-1 border-t border-[#1C1B19]/8 flex items-center justify-between gap-2 flex-wrap min-w-0">
        <span className="text-[11px] text-[#8E8A81] min-w-0">
          100% client-side · privasi terjaga.
        </span>
        <button
          type="button"
          onClick={() => {
            audio.playTap();
            resetSession();
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5E5B54] hover:text-[#1C1B19] shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Sesi Baru
        </button>
      </div>
    </div>
  );
};
