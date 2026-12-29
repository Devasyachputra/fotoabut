import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  FlipHorizontal2,
  Grid3x3,
  ImagePlus,
  Layers,
  Repeat,
  Sparkles,
  Square,
  SwitchCamera,
  Timer,
} from 'lucide-react';
import { useAudio } from '../../hooks/useAudio';
import { useCamera } from '../../hooks/useCamera';
import { useCaptureSequence } from '../../hooks/useCaptureSequence';
import { processGalleryFileToShot } from '../../lib/captureFrame';
import { sessionStore, useSessionStore } from '../../state/useSessionStore';
import type { SlotCount, TimerSeconds } from '../../types/photobooth';
import { AudioToggle, Button } from '../ui';
import { CameraViewport } from './CameraViewport';
import { FilterPicker } from './FilterPicker';
import { ShotTray } from './ShotTray';

const TIMER_CYCLE: TimerSeconds[] = [0, 3, 5];
const SLOT_CHOICES: SlotCount[] = [3, 4];

export const CaptureScreen: React.FC = () => {
  const shots = useSessionStore((s) => s.shots);
  const slotCount = useSessionStore((s) => s.slotCount);
  const setSlotCount = useSessionStore((s) => s.setSlotCount);
  const timerSeconds = useSessionStore((s) => s.timerSeconds);
  const setTimerSeconds = useSessionStore((s) => s.setTimerSeconds);
  const isMirrored = useSessionStore((s) => s.isMirrored);
  const toggleMirror = useSessionStore((s) => s.toggleMirror);
  const showGrid = useSessionStore((s) => s.showGrid);
  const toggleGrid = useSessionStore((s) => s.toggleGrid);
  const retakeSlotIndex = useSessionStore((s) => s.retakeSlotIndex);
  const startSlotRetake = useSessionStore((s) => s.startSlotRetake);
  const clearShots = useSessionStore((s) => s.clearShots);
  const proceedToGacha = useSessionStore((s) => s.proceedToGacha);
  const setScreen = useSessionStore((s) => s.setScreen);
  const hasEditorHistory = useSessionStore((s) => s.past.length > 0);

  const audio = useAudio();
  const camera = useCamera();
  const galleryMultiInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const getActiveSource = useCallback((): HTMLVideoElement | HTMLImageElement | null => {
    if (camera.status === 'gallery_stage' && camera.stageImage) {
      return camera.stageImage;
    }
    if (
      camera.status === 'ready' &&
      camera.videoRef.current &&
      camera.videoRef.current.readyState >= 2
    ) {
      return camera.videoRef.current;
    }
    return null;
  }, [camera.stageImage, camera.status, camera.videoRef]);

  const sequence = useCaptureSequence({ getActiveSource });

  const cycleTimer = () => {
    audio.playTap();
    const nextIdx = (TIMER_CYCLE.indexOf(timerSeconds) + 1) % TIMER_CYCLE.length;
    setTimerSeconds(TIMER_CYCLE[nextIdx]);
  };

  /** Upload multiple photos from Gallery to fill empty slots (or remaining slots) */
  const handleMultiGalleryUpload = useCallback(
    async (files: FileList) => {
      if (!files || files.length === 0) return;
      setIsUploading(true);
      try {
        const current = sessionStore.getState();
        const fileArray = Array.from(files);

        // If user is targeting a single retake slot, replace that slot with the first selected file
        if (current.retakeSlotIndex !== null) {
          const shot = await processGalleryFileToShot(fileArray[0], {
            filterId: current.activeFilterId,
            intensity: current.filterIntensity,
          });
          current.addOrReplaceShot(shot, current.retakeSlotIndex);
          audio.playPop();
          return;
        }

        const nextShots = [...current.shots];
        for (const file of fileArray) {
          const shot = await processGalleryFileToShot(file, {
            filterId: current.activeFilterId,
            intensity: current.filterIntensity,
          });

          if (nextShots.length < current.slotCount) {
            nextShots.push(shot);
          } else {
            // Shift or overwrite last slot if already full
            nextShots[current.slotCount - 1] = shot;
          }
        }

        current.setShots(nextShots.slice(0, current.slotCount));
        audio.playPop();
      } finally {
        setIsUploading(false);
      }
    },
    [audio]
  );

  /** Replace one specific slot from Gallery */
  const handleReplaceSingleSlotFromGallery = useCallback(
    async (slotIndex: number, file: File) => {
      setIsUploading(true);
      try {
        const current = sessionStore.getState();
        const shot = await processGalleryFileToShot(file, {
          filterId: current.activeFilterId,
          intensity: current.filterIntensity,
        });
        current.addOrReplaceShot(shot, slotIndex);
        audio.playPop();
      } finally {
        setIsUploading(false);
      }
    },
    [audio]
  );

  const handleLoadLiveStagePhoto = useCallback(
    async (file: File) => {
      await camera.loadStageImageFromFile(file);
      audio.playPop();
    },
    [audio, camera]
  );

  const isSourceReady =
    camera.status === 'ready' || camera.status === 'gallery_stage';
  const filledCount = Math.min(shots.length, slotCount);
  const isReadyForCard = filledCount >= slotCount;

  const handleProceed = () => {
    audio.playPop();
    if (hasEditorHistory && retakeSlotIndex === null) {
      setScreen('editor');
      return;
    }
    proceedToGacha();
  };

  return (
    <div className="space-y-3.5 pb-8 w-full max-w-full min-w-0 overflow-x-clip">
      {/* Top Studio Header & Quick Camera Controls */}
      <div className="flex items-center justify-between gap-1.5 flex-wrap min-w-0">
        {/* Slot Count Selector (3 or 4 slots) */}
        <div className="tactile-well p-1 rounded-2xl inline-flex items-center gap-1">
          {SLOT_CHOICES.map((count) => {
            const active = slotCount === count;
            return (
              <button
                key={count}
                type="button"
                disabled={sequence.isCapturing}
                onClick={() => {
                  audio.playTap();
                  setSlotCount(count);
                }}
                className={[
                  'h-7 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-all',
                  active
                    ? 'bg-white text-[#1C1B19] shadow-2xs'
                    : 'text-[#5E5B54] hover:text-[#1C1B19]',
                ].join(' ')}
              >
                <Layers className="w-3 h-3" />
                <span>{count} Foto</span>
              </button>
            );
          })}
        </div>

        {/* Camera Utility Toggles: Timer, Mirror, Grid, Switch Camera, Audio */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleTimer}
            disabled={sequence.isCapturing}
            title="Timer Countdown"
            className={[
              'tactile-pill h-9 px-2.5 rounded-2xl inline-flex items-center gap-1 text-xs font-semibold',
              timerSeconds > 0
                ? 'text-[#4A6B63] border-[#4A6B63]/30 bg-[#E6F0ED]/60'
                : 'text-[#5E5B54]',
            ].join(' ')}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>{timerSeconds === 0 ? '0s' : `${timerSeconds}s`}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audio.playTap();
              toggleMirror();
            }}
            title="Mirror Horizontal"
            aria-label="Toggle Mirror"
            className={[
              'tactile-pill h-9 w-9 rounded-2xl inline-flex items-center justify-center',
              isMirrored
                ? 'text-[#4A6B63] border-[#4A6B63]/30 bg-[#E6F0ED]/60'
                : 'text-[#5E5B54]',
            ].join(' ')}
          >
            <FlipHorizontal2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              audio.playTap();
              toggleGrid();
            }}
            title="Garis Bantu Grid 3x3"
            aria-label="Toggle Grid 3x3"
            className={[
              'tactile-pill h-9 w-9 rounded-2xl inline-flex items-center justify-center',
              showGrid
                ? 'text-[#4A6B63] border-[#4A6B63]/30 bg-[#E6F0ED]/60'
                : 'text-[#5E5B54]',
            ].join(' ')}
          >
            <Grid3x3 className="w-4 h-4" />
          </button>

          {camera.status === 'ready' && (
            <button
              type="button"
              onClick={() => {
                audio.playTap();
                camera.switchCamera();
              }}
              title="Ganti Kamera Depan / Belakang"
              aria-label="Switch Camera"
              className="tactile-pill h-9 w-9 rounded-2xl inline-flex items-center justify-center text-[#5E5B54] hover:text-[#1C1B19]"
            >
              <SwitchCamera className="w-4 h-4" />
            </button>
          )}

          <AudioToggle />
        </div>
      </div>

      {/* Live Camera / Gallery Stage Viewport */}
      <CameraViewport
        videoRef={camera.videoRef}
        status={camera.status}
        errorMessage={camera.errorMessage}
        stageImage={camera.stageImage}
        stageImageName={camera.stageImageName}
        countdown={sequence.countdown}
        isFlashing={sequence.isFlashing}
        burstProgress={sequence.burstProgress}
        onRetryCamera={camera.retryCamera}
        onUploadSlots={handleMultiGalleryUpload}
        onLoadLivePreviewPhoto={handleLoadLiveStagePhoto}
        onExitStageImageMode={camera.exitStageImageMode}
      />

      {/* Primary Tactile Shutter & Upload Dock */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 px-1 sm:px-2 py-1 min-w-0">
        {/* Left: Upload from Gallery */}
        <Button
          variant="secondary"
          size="md"
          disabled={sequence.isCapturing || isUploading}
          leftIcon={<ImagePlus className="w-4 h-4 text-[#4A6B63]" />}
          onClick={() => {
            audio.playTap();
            galleryMultiInputRef.current?.click();
          }}
          className="flex-1 min-w-0 max-w-[128px] px-2.5 sm:px-4 text-xs sm:text-sm"
        >
          {isUploading ? 'Memuat...' : 'Galeri'}
        </Button>

        {/* Center: Tactile Hardware Shutter Button */}
        {sequence.isCapturing ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              audio.playTap();
              sequence.cancelCapture();
            }}
            aria-label="Batalkan Pemotretan"
            className="w-18 h-18 rounded-full p-1.5 bg-white border-2 border-[#C64B4B] shadow-md flex items-center justify-center shrink-0"
          >
            <span className="w-full h-full rounded-full bg-[#FDF2F2] text-[#C64B4B] flex items-center justify-center">
              <Square className="w-5 h-5 fill-current" />
            </span>
          </motion.button>
        ) : (
          <motion.button
            type="button"
            disabled={!isSourceReady}
            whileTap={isSourceReady ? { scale: 0.91 } : undefined}
            onClick={() => void sequence.triggerCapture()}
            aria-label="Ambil Foto"
            className="w-18 h-18 rounded-full p-1.5 bg-white border-2 border-[#1C1B19] shadow-[0_8px_20px_-6px_rgba(28,27,25,0.35)] flex items-center justify-center shrink-0 disabled:opacity-40"
          >
            <span
              className={[
                'w-full h-full rounded-full transition-colors flex items-center justify-center',
                retakeSlotIndex !== null
                  ? 'bg-[#4A6B63]'
                  : 'bg-[#1C1B19]',
              ].join(' ')}
            >
              <span className="w-6 h-6 rounded-full border border-white/30" />
            </span>
          </motion.button>
        )}

        {/* Right: Auto-Burst Toggle or Quick Proceed */}
        <Button
          variant={sequence.autoBurst ? 'accent' : 'secondary'}
          size="md"
          disabled={sequence.isCapturing}
          leftIcon={<Repeat className="w-3.5 h-3.5" />}
          onClick={() => {
            audio.playTap();
            sequence.setAutoBurst(!sequence.autoBurst);
          }}
          title={
            sequence.autoBurst
              ? `Mode Otomatis (${slotCount} foto beruntun)`
              : 'Mode 1x Jepret per klik'
          }
          className="flex-1 min-w-0 max-w-[128px] px-2.5 sm:px-4 text-xs sm:text-sm"
        >
          {sequence.autoBurst ? `Auto ${slotCount}x` : '1x Snap'}
        </Button>

        <input
          ref={galleryMultiInputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void handleMultiGalleryUpload(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </div>

      {/* Filter Categories (Aesthetic, Retro & Color, Lucu/Fun) + Intensity Slider */}
      <FilterPicker />

      {/* Interactive Shot Tray (Per-Slot Retake & Gallery Replace) */}
      <ShotTray
        shots={shots}
        slotCount={slotCount}
        retakeSlotIndex={retakeSlotIndex}
        onSelectRetakeSlot={(idx) => startSlotRetake(idx)}
        onReplaceSlotFromGallery={(idx, file) =>
          void handleReplaceSingleSlotFromGallery(idx, file)
        }
        onClearAll={clearShots}
      />

      {/* Proceed CTA once all slots are filled */}
      {isReadyForCard && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        >
          <Button
            variant="primary"
            size="lg"
            fullWidth
            leftIcon={<Sparkles className="w-4 h-4 text-[#FDE68A]" />}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            onClick={handleProceed}
          >
            {hasEditorHistory && retakeSlotIndex === null
              ? 'Kembali ke Card Studio'
              : 'Buat Kartu & Buka Gacha'}
          </Button>
        </motion.div>
      )}
    </div>
  );
};
