import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { RARITY_META } from '../../config/fonts';
import type { RarityTier } from '../../types/photobooth';

export interface RarityBadgeProps {
  rarity: RarityTier;
  animateStamp?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export const RarityBadge: React.FC<RarityBadgeProps> = ({
  rarity,
  animateStamp = false,
  size = 'sm',
  className = '',
}) => {
  const meta = RARITY_META[rarity];
  const showSparkle = rarity === 'epic' || rarity === 'ssr';

  return (
    <motion.div
      initial={animateStamp ? { scale: 2.1, opacity: 0, rotate: -8 } : false}
      animate={animateStamp ? { scale: 1, opacity: 1, rotate: 0 } : undefined}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      style={{
        backgroundColor: meta.softBgColor,
        color: meta.accentColor,
        borderColor: meta.borderColor,
      }}
      className={[
        'inline-flex items-center gap-1.5 rounded-full border font-bold uppercase tracking-wider select-none shadow-2xs',
        size === 'md' ? 'px-3.5 py-1.5 text-xs' : 'px-2.5 py-1 text-[10px]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {showSparkle && <Sparkles className="w-3 h-3 shrink-0" />}
      <span>{meta.badgeText}</span>
    </motion.div>
  );
};
