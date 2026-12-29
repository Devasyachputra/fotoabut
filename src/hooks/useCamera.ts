import { useCallback, useEffect, useRef, useState } from 'react';
import { loadImageElementFromFile } from '../lib/captureFrame';
import { useSessionStore } from '../state/useSessionStore';
import type { CameraFacingMode } from '../types/photobooth';

export type CameraStatus =
  | 'initializing'
  | 'ready'
  | 'denied'
  | 'unavailable'
  | 'error'
  | 'gallery_stage';

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  errorMessage: string | null;
  hasMultipleCameras: boolean;
  stageImage: HTMLImageElement | null;
  stageImageName: string | null;
  switchCamera: () => void;
  retryCamera: () => void;
  loadStageImageFromFile: (file: File) => Promise<void>;
  exitStageImageMode: () => void;
}

export function useCamera(): UseCameraResult {
  const facingMode = useSessionStore((s) => s.facingMode);
  const setFacingMode = useSessionStore((s) => s.setFacingMode);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [status, setStatus] = useState<CameraStatus>('initializing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState<boolean>(false);
  const [stageImage, setStageImage] = useState<HTMLImageElement | null>(null);
  const [stageImageName, setStageImageName] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState<number>(0);

  const stopCurrentStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const detectCameras = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      setHasMultipleCameras(videoInputs.length > 1);
    } catch {
      // Ignore device enumeration errors
    }
  }, []);

  useEffect(() => {
    // When user loads a gallery image onto the live filter stage, pause hardware webcam stream
    if (stageImage) {
      stopCurrentStream();
      setStatus('gallery_stage');
      setErrorMessage(null);
      return;
    }

    let cancelled = false;

    async function startStream(targetFacing: CameraFacingMode) {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setStatus('unavailable');
        setErrorMessage(
          'Browser atau perangkat ini tidak mendukung akses kamera langsung. Gunakan fitur Upload dari Galeri.'
        );
        return;
      }

      setStatus('initializing');
      setErrorMessage(null);
      stopCurrentStream();

      let mediaStream: MediaStream | null = null;

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
            aspectRatio: { ideal: 4 / 3 },
          },
        });
      } catch (primaryErr) {
        // Fallback to unconstrained video stream if specific resolution/facingMode failed
        const errName = (primaryErr as DOMException)?.name;
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          if (!cancelled) {
            setStatus('denied');
            setErrorMessage(
              'Izin kamera ditolak. Anda tetap bisa mengunggah foto dari Galeri atau izinkan akses kamera di browser.'
            );
          }
          return;
        }

        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: true,
          });
        } catch (fallbackErr) {
          if (cancelled) return;
          const fbName = (fallbackErr as DOMException)?.name;
          if (fbName === 'NotAllowedError' || fbName === 'PermissionDeniedError') {
            setStatus('denied');
            setErrorMessage(
              'Izin kamera belum diberikan. Gunakan Upload Galeri atau aktifkan izin kamera.'
            );
          } else if (fbName === 'NotFoundError' || fbName === 'DevicesNotFoundError') {
            setStatus('unavailable');
            setErrorMessage(
              'Kamera tidak ditemukan pada perangkat ini. Silakan unggah foto dari Galeri.'
            );
          } else {
            setStatus('error');
            setErrorMessage(
              'Kamera sedang digunakan aplikasi lain atau tidak dapat diakses. Gunakan Upload Galeri.'
            );
          }
          return;
        }
      }

      if (cancelled || !mediaStream) {
        mediaStream?.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = mediaStream;
      const videoEl = videoRef.current;

      if (videoEl) {
        videoEl.srcObject = mediaStream;
        try {
          await videoEl.play();
        } catch {
          // Autoplay handled via muted playsInline attributes
        }
      }

      if (!cancelled) {
        setStatus('ready');
        void detectCameras();
      }
    }

    void startStream(facingMode);

    return () => {
      cancelled = true;
      stopCurrentStream();
    };
  }, [facingMode, retryTick, stageImage, stopCurrentStream, detectCameras]);

  const switchCamera = useCallback(() => {
    const nextMode: CameraFacingMode =
      facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
  }, [facingMode, setFacingMode]);

  const retryCamera = useCallback(() => {
    setStageImage(null);
    setStageImageName(null);
    setRetryTick((t) => t + 1);
  }, []);

  const loadStageImageFromFile = useCallback(async (file: File) => {
    const img = await loadImageElementFromFile(file);
    setStageImage(img);
    setStageImageName(file.name);
  }, []);

  const exitStageImageMode = useCallback(() => {
    setStageImage(null);
    setStageImageName(null);
  }, []);

  return {
    videoRef,
    status,
    errorMessage,
    hasMultipleCameras,
    stageImage,
    stageImageName,
    switchCamera,
    retryCamera,
    loadStageImageFromFile,
    exitStageImageMode,
  };
}
