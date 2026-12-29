import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  Maximize2,
  Minimize2,
  Paintbrush,
  Palette,
  Smile,
} from 'lucide-react';
import { useAudio } from '../../hooks/useAudio';
import { useSessionStore } from '../../state/useSessionStore';
import type { EditorTab } from '../../types/photobooth';
import { Tabs, type TabOption } from '../ui';
import { CardStage } from './CardStage';
import { RarityBadge } from './RarityBadge';
import { CardPanel } from './panels/CardPanel';
import { DoodlePanel } from './panels/DoodlePanel';
import { ExportPanel } from './panels/ExportPanel';
import { StickerPanel } from './panels/StickerPanel';

const MAIN_EDITOR_TABS: Array<TabOption<EditorTab>> = [
  { id: 'card', label: 'Card Studio', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'sticker', label: 'Stiker', icon: <Smile className="w-3.5 h-3.5" /> },
  { id: 'doodle', label: 'Doodle', icon: <Paintbrush className="w-3.5 h-3.5" /> },
  { id: 'export', label: 'Export', icon: <Download className="w-3.5 h-3.5" /> },
];

export const EditorScreen: React.FC = () => {
  const activeTab = useSessionStore((s) => s.activeEditorTab);
  const setActiveTab = useSessionStore((s) => s.setActiveEditorTab);
  const rarity = useSessionStore((s) => s.rarity);
  const stickersCount = useSessionStore((s) => s.stickers.length);
  const doodlesCount = useSessionStore((s) => s.doodles.length);

  const audio = useAudio();
  const [compactStage, setCompactStage] = useState(false);

  const tabsWithCounts = MAIN_EDITOR_TABS.map((t) => {
    if (t.id === 'sticker' && stickersCount > 0) {
      return { ...t, badge: `${stickersCount}` };
    }
    if (t.id === 'doodle' && doodlesCount > 0) {
      return { ...t, badge: `${doodlesCount}` };
    }
    return t;
  });

  return (
    <div className="flex-1 flex flex-col gap-2.5 pb-8 w-full max-w-full min-w-0 overflow-x-clip">
      {/* Stage Meta Subbar: Rarity Pill + Compact Stage Toggle */}
      <div className="flex items-center justify-between gap-2 px-0.5 min-w-0">
        <RarityBadge rarity={rarity} className="shrink-0" />

        <button
          type="button"
          onClick={() => {
            audio.playTap();
            setCompactStage((v) => !v);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-medium text-[#5E5B54] hover:text-[#1C1B19] hover:bg-[#ECEAE3]/70 transition-colors shrink-0"
        >
          {compactStage ? (
            <>
              <Maximize2 className="w-3 h-3" />
              <span>Perbesar</span>
            </>
          ) : (
            <>
              <Minimize2 className="w-3 h-3" />
              <span>Ringkas</span>
            </>
          )}
        </button>
      </div>

      {/* Upper Interactive 3D Card Stage */}
      <CardStage compact={compactStage} />

      {/* Lower Creative Studio Control Dock */}
      <section className="tactile-card rounded-3xl p-3 sm:p-3.5 space-y-3 w-full max-w-full min-w-0 overflow-x-clip">
        <Tabs
          options={tabsWithCounts}
          value={activeTab}
          onChange={(tab) => {
            audio.playTap();
            setActiveTab(tab);
          }}
          layoutId="editor-main-tabs"
          size="sm"
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-full min-w-0"
          >
            {activeTab === 'card' && <CardPanel />}
            {activeTab === 'sticker' && <StickerPanel />}
            {activeTab === 'doodle' && <DoodlePanel />}
            {activeTab === 'export' && <ExportPanel />}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
};
