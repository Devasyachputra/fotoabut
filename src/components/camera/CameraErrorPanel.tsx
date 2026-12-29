import React, { useRef } from 'react';
import { CameraOff, ImagePlus, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '../ui';

export interface CameraErrorPanelProps {
  message: string | null;
  onRetryCamera: () => void;
  onUploadSlots: (files: FileList) => void;
  onLoadLivePreviewPhoto: (file: File) => void;
}

export const CameraErrorPanel: React.FC<CameraErrorPanelProps> = ({
  message,
  onRetryCamera,
  onUploadSlots,
  onLoadLivePreviewPhoto,
}) => {
  const multiInputRef = useRef<HTMLInputElement>(null);
  const stageInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#F6F5F0]/96 backdrop-blur-xs">
      <div className="w-12 h-12 rounded-2xl bg-[#ECEAE3] text-[#5E5B54] flex items-center justify-center mb-3">
        <CameraOff className="w-5 h-5" />
      </div>

      <h3 className="text-sm font-bold text-[#1C1B19] mb-1">
        Kamera Belum Tersedia
      </h3>
      <p className="text-xs text-[#5E5B54] max-w-[260px] leading-relaxed mb-5">
        {message ??
          'Izin kamera tidak aktif atau perangkat tidak memiliki kamera. Anda tetap dapat menggunakan foto dari Galeri.'}
      </p>

      <div className="w-full max-w-[250px] space-y-2">
        <Button
          variant="primary"
          size="md"
          fullWidth
          leftIcon={<ImagePlus className="w-4 h-4" />}
          onClick={() => multiInputRef.current?.click()}
        >
          Upload Foto dari Galeri
        </Button>

        <Button
          variant="secondary"
          size="sm"
          fullWidth
          leftIcon={<Sparkles className="w-3.5 h-3.5 text-[#4A6B63]" />}
          onClick={() => stageInputRef.current?.click()}
        >
          Coba Live Filter dengan Foto
        </Button>

        <Button
          variant="ghost"
          size="sm"
          fullWidth
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={onRetryCamera}
        >
          Coba Akses Kamera Lagi
        </Button>
      </div>

      {/* Multi-file upload directly to Shot Tray */}
      <input
        ref={multiInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onUploadSlots(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Single photo loaded onto live filter canvas */}
      <input
        ref={stageInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onLoadLivePreviewPhoto(file);
            e.target.value = '';
          }
        }}
      />
    </div>
  );
};
