import { useCallback, useEffect, useRef, useState } from 'react';
import { captureViewportFrame } from '../lib/captureFrame';
import { sessionStore, useSessionStore } from '../state/useSessionStore';
import { useAudio } from './useAudio';

export interface UseCaptureSequenceParams {
  getActiveSource: () => HTMLVideoElement | HTMLImageElement | null;
}

export interface BurstProgress {
  current: number;
  total: number;
}

export function useCaptureSequence({ getActiveSource }: UseCaptureSequenceParams) {
  const timerSeconds = useSessionStore((s) => s.timerSeconds);
  const slotCount = useSessionStore((s) => s.slotCount);
  const shotsCount = useSessionStore((s) => s.shots.length);
  const retakeSlotIndex = useSessionStore((s) => s.retakeSlotIndex);

  const audio = useAudio();

  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [autoBurst, setAutoBurst] = useState(false);
  const [burstProgress, setBurstProgress] = useState<BurstProgress | null>(null);

  const abortRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current = true;
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const sleep = useCallback((ms: number) => {
    return new Promise<void>((resolve) => {
      const id = window.setTimeout(() => {
        timersRef.current = timersRef.current.filter((t) => t !== id);
        resolve();
      }, ms);
      timersRef.current.push(id);
    });
  }, []);

  const cancelCapture = useCallback(() => {
    abortRef.current = true;
    clearAllTimers();
    setIsCapturing(false);
    setCountdown(null);
    setBurstProgress(null);
  }, [clearAllTimers]);

  const runCountdown = useCallback(
    async (seconds: number): Promise<boolean> => {
      if (seconds <= 0) return !abortRef.current;

      for (let remaining = seconds; remaining >= 1; remaining -= 1) {
        if (abortRef.current) return false;
        setCountdown(remaining);
        audio.playCountdownBeep(remaining === 1);
        await sleep(950);
      }

      setCountdown(null);
      return !abortRef.current;
    },
    [audio, sleep]
  );

  const snapSingleFrame = useCallback(
    (explicitTargetSlot?: number): boolean => {
      const source = getActiveSource();
      if (!source) return false;

      const current = sessionStore.getState();
      const shot = captureViewportFrame({
        source,
        filterId: current.activeFilterId,
        intensity: current.filterIntensity,
        isMirrored: current.isMirrored,
        targetAspect: 4 / 3,
        maxDimension: 1280,
        timeSec: performance.now() / 1000,
      });

      audio.playShutter();
      setIsFlashing(true);
      const flashId = window.setTimeout(() => setIsFlashing(false), 220);
      timersRef.current.push(flashId);

      current.addOrReplaceShot(shot, explicitTargetSlot);
      return true;
    },
    [audio, getActiveSource]
  );

  const triggerCapture = useCallback(
    async (explicitTargetSlot?: number) => {
      if (isCapturing) return;
      const source = getActiveSource();
      if (!source) return;

      abortRef.current = false;
      setIsCapturing(true);

      const stateAtStart = sessionStore.getState();
      const singleTarget =
        typeof explicitTargetSlot === 'number'
          ? explicitTargetSlot
          : stateAtStart.retakeSlotIndex;

      // Determine how many shots to capture in this sequence
      const isSingleMode =
        singleTarget !== null ||
        !autoBurst ||
        stateAtStart.shots.length >= stateAtStart.slotCount;

      const totalToTake = isSingleMode
        ? 1
        : Math.max(1, stateAtStart.slotCount - stateAtStart.shots.length);

      try {
        for (let step = 0; step < totalToTake; step += 1) {
          if (abortRef.current) break;

          if (totalToTake > 1) {
            setBurstProgress({ current: step + 1, total: totalToTake });
          }

          // For auto-burst without timer, provide a short 1.2s breather between shots 2..N
          const effectiveDelay =
            timerSeconds > 0 ? timerSeconds : step > 0 ? 1 : 0;

          const completedCountdown = await runCountdown(effectiveDelay);
          if (!completedCountdown || abortRef.current) break;

          const snapped = snapSingleFrame(
            singleTarget !== null ? singleTarget : undefined
          );
          if (!snapped) break;

          if (step < totalToTake - 1) {
            await sleep(550);
          }
        }
      } finally {
        setCountdown(null);
        setBurstProgress(null);
        setIsCapturing(false);
      }
    },
    [autoBurst, getActiveSource, isCapturing, runCountdown, sleep, snapSingleFrame, timerSeconds]
  );

  return {
    isCapturing,
    countdown,
    isFlashing,
    autoBurst,
    setAutoBurst,
    burstProgress,
    canProceedToGacha: shotsCount >= slotCount,
    isRetakingSingleSlot: retakeSlotIndex !== null,
    triggerCapture,
    cancelCapture,
  };
}
