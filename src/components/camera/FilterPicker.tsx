import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, SunMedium, Tv } from 'lucide-react';
import {
  FILTER_CATEGORIES,
  getFilterById,
  getFiltersByCategory,
} from '../../config/filters';
import { useAudio } from '../../hooks/useAudio';
import { useSessionStore } from '../../state/useSessionStore';
import type { FilterCategory } from '../../types/photobooth';
import { Slider, Tabs, type TabOption } from '../ui';

const CATEGORY_ICONS: Record<FilterCategory, React.ReactNode> = {
  aesthetic: <SunMedium className="w-3.5 h-3.5" />,
  retro: <Tv className="w-3.5 h-3.5" />,
  fun: <Sparkles className="w-3.5 h-3.5" />,
};

const CATEGORY_TABS: Array<TabOption<FilterCategory>> = FILTER_CATEGORIES.map(
  (cat) => ({
    id: cat.id,
    label: cat.label,
    icon: CATEGORY_ICONS[cat.id],
    badge: cat.id === 'fun' ? '10' : undefined,
  })
);

export const FilterPicker: React.FC = () => {
  const activeCategory = useSessionStore((s) => s.activeFilterCategory);
  const setActiveCategory = useSessionStore((s) => s.setActiveFilterCategory);
  const activeFilterId = useSessionStore((s) => s.activeFilterId);
  const setActiveFilter = useSessionStore((s) => s.setActiveFilter);
  const filterIntensity = useSessionStore((s) => s.filterIntensity);
  const setFilterIntensity = useSessionStore((s) => s.setFilterIntensity);

  const audio = useAudio();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const visibleFilters = getFiltersByCategory(activeCategory);
  const currentFilter = getFilterById(activeFilterId);
  const isNormalFilter = activeFilterId === 'normal';

  const updateScrollIndicators = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
  }, []);

  // Reset scroll to far left whenever category tab changes
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ left: 0, behavior: 'smooth' });
    const timerId = window.setTimeout(updateScrollIndicators, 180);
    updateScrollIndicators();
    return () => window.clearTimeout(timerId);
  }, [activeCategory, updateScrollIndicators]);

  // Observe container resize & scroll changes
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    updateScrollIndicators();
    const handleScroll = () => updateScrollIndicators();
    el.addEventListener('scroll', handleScroll, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => updateScrollIndicators());
      resizeObserver.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', handleScroll);
      resizeObserver?.disconnect();
    };
  }, [updateScrollIndicators, visibleFilters.length]);

  // Support desktop vertical mouse wheel translating smoothly to horizontal slide
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollBy({ left: e.deltaY * 0.9, behavior: 'auto' });
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const slideByOffset = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    audio.playTap();
    const step = Math.max(150, Math.round(el.clientWidth * 0.62));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const handleSelectFilter = (filterId: string, defaultIntensity: number) => {
    audio.playTap();
    setActiveFilter(filterId, defaultIntensity);
    const btn = chipRefs.current[filterId];
    btn?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  return (
    <section className="tactile-card rounded-3xl p-3 sm:p-3.5 space-y-3 w-full max-w-full min-w-0 overflow-x-clip">
      {/* 3 Filter Category Tabs */}
      <Tabs
        options={CATEGORY_TABS}
        value={activeCategory}
        onChange={(cat) => {
          audio.playTap();
          setActiveCategory(cat);
        }}
        layoutId="capture-filter-category-tabs"
        size="sm"
      />

      {/* Horizontal Filter Slide Rail with Edge Fades & Arrow Controls */}
      <div className="relative flex items-center">
        {/* Left Fade + Arrow Button */}
        <div
          className={[
            'pointer-events-none absolute left-0 inset-y-0 w-10 z-10 bg-gradient-to-r from-white via-white/85 to-transparent transition-opacity duration-150 flex items-center justify-start',
            canScrollLeft ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        >
          <button
            type="button"
            tabIndex={canScrollLeft ? 0 : -1}
            aria-label="Geser filter ke kiri"
            onClick={() => slideByOffset('left')}
            className={[
              'w-7 h-7 rounded-full bg-white border border-[#1C1B19]/14 shadow-xs text-[#1C1B19] flex items-center justify-center hover:bg-[#F6F5F0] active:scale-92 transition-all',
              canScrollLeft ? 'pointer-events-auto' : 'pointer-events-none',
            ].join(' ')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrollable Filter Chips */}
        <div
          ref={scrollContainerRef}
          className="flex items-center gap-2 overflow-x-auto scroll-smooth no-scrollbar py-0.5 px-0.5 w-full"
        >
          {visibleFilters.map((filter) => {
            const isSelected = filter.id === activeFilterId;
            return (
              <button
                key={filter.id}
                ref={(node) => {
                  chipRefs.current[filter.id] = node;
                }}
                type="button"
                onClick={() =>
                  handleSelectFilter(filter.id, filter.defaultIntensity)
                }
                className={[
                  'group relative flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-medium border shrink-0 transition-all active:scale-96',
                  isSelected
                    ? 'bg-[#1C1B19] text-[#F6F5F0] border-[#1C1B19] shadow-xs font-semibold'
                    : 'bg-[#F6F5F0] text-[#1C1B19] border-[#1C1B19]/8 hover:bg-white hover:border-[#1C1B19]/20',
                ].join(' ')}
              >
                {filter.category === 'fun' && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-[#86EFAC]' : 'bg-[#4A6B63]/65'
                    }`}
                  />
                )}
                <span>{filter.name}</span>
              </button>
            );
          })}
        </div>

        {/* Right Fade + Arrow Button */}
        <div
          className={[
            'pointer-events-none absolute right-0 inset-y-0 w-10 z-10 bg-gradient-to-l from-white via-white/85 to-transparent transition-opacity duration-150 flex items-center justify-end',
            canScrollRight ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        >
          <button
            type="button"
            tabIndex={canScrollRight ? 0 : -1}
            aria-label="Geser filter ke kanan"
            onClick={() => slideByOffset('right')}
            className={[
              'w-7 h-7 rounded-full bg-white border border-[#1C1B19]/14 shadow-xs text-[#1C1B19] flex items-center justify-center hover:bg-[#F6F5F0] active:scale-92 transition-all',
              canScrollRight ? 'pointer-events-auto' : 'pointer-events-none',
            ].join(' ')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Real-time Filter Intensity Slider */}
      <div className="pt-0.5">
        <Slider
          label={
            isNormalFilter
              ? 'Intensitas Filter (Pilih filter untuk mengatur)'
              : `Intensitas · ${currentFilter.name}`
          }
          value={isNormalFilter ? 0 : filterIntensity}
          min={0}
          max={100}
          disabled={isNormalFilter}
          formatValue={(val) => `${val}%`}
          onChange={(val) => setFilterIntensity(val)}
          showReset={
            !isNormalFilter && filterIntensity !== currentFilter.defaultIntensity
          }
          onReset={() => setFilterIntensity(currentFilter.defaultIntensity)}
        />
      </div>
    </section>
  );
};
