import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export interface TabOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

export interface TabsProps<T extends string> {
  options: Array<TabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  scrollable?: boolean;
  className?: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  fullWidth = true,
  scrollable = false,
  className = '',
}: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollBy({ left: e.deltaY * 0.85, behavior: 'auto' });
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <div
      ref={listRef}
      role="tablist"
      className={[
        'tactile-well p-1 rounded-2xl w-full max-w-full min-w-0 overflow-x-auto scroll-smooth no-scrollbar flex items-center gap-1',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {options.map((opt) => {
        const isActive = opt.id === value;
        return (
          <button
            key={opt.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={(e) => {
              onChange(opt.id);
              e.currentTarget.scrollIntoView({
                behavior: 'smooth',
                inline: 'center',
                block: 'nearest',
              });
            }}
            className={[
              'relative flex items-center justify-center gap-1.5 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0',
              size === 'sm'
                ? 'text-xs px-2.5 py-1.5 sm:px-3'
                : 'text-xs px-2.5 py-1.5 sm:text-sm sm:px-3.5',
              fullWidth && !scrollable ? 'flex-1' : '',
              isActive
                ? 'text-[#1C1B19] font-semibold'
                : 'text-[#5E5B54] hover:text-[#1C1B19]',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-white border border-[#1C1B19]/8 shadow-[0_2px_6px_rgba(28,27,25,0.07)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1">
              {opt.icon && <span className="shrink-0">{opt.icon}</span>}
              <span>{opt.label}</span>
              {opt.badge && (
                <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-[#E6F0ED] text-[#4A6B63] font-semibold">
                  {opt.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
