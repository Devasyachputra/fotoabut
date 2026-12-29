import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAudio } from '../../hooks/useAudio';

export interface AudioToggleProps {
  showLabel?: boolean;
  className?: string;
}

export const AudioToggle: React.FC<AudioToggleProps> = ({
  showLabel = false,
  className = '',
}) => {
  const { isMuted, toggleMute, playTap } = useAudio();

  const handleToggle = () => {
    const willUnmute = isMuted;
    toggleMute();
    if (willUnmute) {
      // Confirm unmuted audio immediately with a gentle tactile click
      requestAnimationFrame(() => playTap());
    }
  };

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={handleToggle}
      aria-label={isMuted ? 'Aktifkan suara' : 'Bisukan suara'}
      title={isMuted ? 'Suara Mati (Klik untuk aktifkan)' : 'Suara Aktif'}
      className={[
        'tactile-pill inline-flex items-center justify-center gap-1.5 rounded-2xl text-xs font-medium transition-colors',
        showLabel ? 'h-9 px-3' : 'h-9 w-9',
        isMuted
          ? 'text-[#8E8A81] bg-[#ECEAE3]/70'
          : 'text-[#1C1B19] bg-white',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isMuted ? (
        <VolumeX className="w-4 h-4 text-[#8E8A81]" />
      ) : (
        <Volume2 className="w-4 h-4 text-[#4A6B63]" />
      )}
      {showLabel && <span>{isMuted ? 'Muted' : 'Sound On'}</span>}
    </motion.button>
  );
};
