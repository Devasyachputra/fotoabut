import { useSyncExternalStore } from 'react';
import { formatTodayCardDate, getRandomVibeQuote } from '../config/vibes';
import { rollWeightedRarity } from '../config/fonts';
import type {
  AppScreen,
  CameraFacingMode,
  CardCustomization,
  CardSubTab,
  CapturedShot,
  DoodleStroke,
  DoodleToolSettings,
  EditorHistorySnapshot,
  EditorTab,
  ExportRatio,
  FilterCategory,
  RarityTier,
  SlotCount,
  SlotTransform,
  StickerItem,
  TimerSeconds,
} from '../types/photobooth';

const MAX_HISTORY = 50;

export const DEFAULT_SLOT_TRANSFORM: SlotTransform = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  flipX: false,
};

export function createDefaultCardCustomization(): CardCustomization {
  return {
    templateId: 'polaroid-classic',
    layoutMode: 'strip',
    title: 'soft hours only',
    subtitle: '@fotoabut',
    dateText: formatTodayCardDate(),
    fontId: 'jakarta',
    colors: {
      background: null,
      accent: null,
      text: null,
    },
    toggles: {
      showDate: true,
      showRarityBadge: true,
      showBarcode: true,
      roundedCorners: true,
    },
    grainIntensity: 18,
  };
}

export const DEFAULT_DOODLE_TOOL: DoodleToolSettings = {
  color: '#1C1B19',
  size: 5,
  isEraser: false,
  isGlow: false,
};

function cloneSnapshot(state: {
  shots: CapturedShot[];
  card: CardCustomization;
  stickers: StickerItem[];
  doodles: DoodleStroke[];
}): EditorHistorySnapshot {
  return {
    shots: state.shots.map((shot) => ({
      ...shot,
      transform: { ...shot.transform },
    })),
    card: {
      ...state.card,
      colors: { ...state.card.colors },
      toggles: { ...state.card.toggles },
    },
    stickers: state.stickers.map((item) => ({ ...item })),
    doodles: state.doodles.map((stroke) => ({
      ...stroke,
      points: stroke.points.map((pt) => ({ ...pt })),
    })),
  };
}

function areSnapshotsEqual(a: EditorHistorySnapshot, b: EditorHistorySnapshot): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export interface HistoryOptions {
  recordHistory?: boolean;
}

export interface SessionState {
  // Navigation & UI Modes
  screen: AppScreen;
  activeEditorTab: EditorTab;
  activeCardSubTab: CardSubTab;
  selectedSlotIndex: number;
  retakeSlotIndex: number | null;
  selectedStickerId: string | null;
  exportRatio: ExportRatio;

  // Audio & Camera Settings
  isMuted: boolean;
  slotCount: SlotCount;
  timerSeconds: TimerSeconds;
  isMirrored: boolean;
  showGrid: boolean;
  facingMode: CameraFacingMode;
  activeFilterCategory: FilterCategory;
  activeFilterId: string;
  filterIntensity: number;

  // Gacha State
  rarity: RarityTier;

  // Editable Studio Content (Undo/Redo tracked)
  shots: CapturedShot[];
  card: CardCustomization;
  stickers: StickerItem[];
  doodles: DoodleStroke[];
  doodleTool: DoodleToolSettings;

  // Undo / Redo Stacks
  past: EditorHistorySnapshot[];
  future: EditorHistorySnapshot[];
  canUndo: boolean;
  canRedo: boolean;

  // Navigation & Preferences Actions
  setScreen: (screen: AppScreen) => void;
  setActiveEditorTab: (tab: EditorTab) => void;
  setActiveCardSubTab: (subTab: CardSubTab) => void;
  setSelectedSlotIndex: (index: number) => void;
  startSlotRetake: (slotIndex: number) => void;
  cancelSlotRetake: () => void;
  setSelectedStickerId: (id: string | null) => void;
  setExportRatio: (ratio: ExportRatio) => void;

  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  setSlotCount: (count: SlotCount) => void;
  setTimerSeconds: (seconds: TimerSeconds) => void;
  toggleMirror: () => void;
  setMirrored: (mirrored: boolean) => void;
  toggleGrid: () => void;
  setFacingMode: (mode: CameraFacingMode) => void;
  setActiveFilterCategory: (category: FilterCategory) => void;
  setActiveFilter: (filterId: string, defaultIntensity?: number) => void;
  setFilterIntensity: (intensity: number) => void;

  // Gacha Actions
  setRarity: (rarity: RarityTier) => void;
  rollRarity: () => RarityTier;
  proceedToGacha: () => RarityTier;

  // Shots Actions
  setShots: (shots: CapturedShot[], options?: HistoryOptions) => void;
  addOrReplaceShot: (shot: CapturedShot, slotIndex?: number) => void;
  removeShotAt: (slotIndex: number) => void;
  clearShots: () => void;
  updateShotTransform: (
    slotIndex: number,
    patch: Partial<SlotTransform>,
    options?: HistoryOptions
  ) => void;
  resetShotTransform: (slotIndex: number) => void;
  swapShots: (indexA: number, indexB: number) => void;

  // Card Studio Actions
  updateCard: (
    patch: Partial<Omit<CardCustomization, 'colors' | 'toggles'>>,
    options?: HistoryOptions
  ) => void;
  updateCardColors: (
    colorsPatch: Partial<CardCustomization['colors']>,
    options?: HistoryOptions
  ) => void;
  resetCardColors: () => void;
  updateCardToggles: (togglesPatch: Partial<CardCustomization['toggles']>) => void;
  randomizeVibeQuote: () => void;

  // Sticker Actions
  addSticker: (stickerKey: string) => StickerItem;
  updateSticker: (
    id: string,
    patch: Partial<Omit<StickerItem, 'id'>>,
    options?: HistoryOptions
  ) => void;
  duplicateSticker: (id: string) => StickerItem | null;
  removeSticker: (id: string) => void;
  clearStickers: () => void;

  // Doodle Actions
  updateDoodleTool: (patch: Partial<DoodleToolSettings>) => void;
  addDoodleStroke: (stroke: DoodleStroke) => void;
  clearDoodles: () => void;

  // History & Session Reset Actions
  recordHistoryCheckpoint: () => void;
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;
  resetSession: () => void;
}

type Listener = () => void;

function createSessionStore() {
  const listeners = new Set<Listener>();

  const pushPastSnapshot = (current: SessionState): EditorHistorySnapshot[] => {
    const snap = cloneSnapshot(current);
    const last = current.past[current.past.length - 1];
    if (last && areSnapshotsEqual(last, snap)) {
      return current.past;
    }
    const nextPast = [...current.past, snap];
    return nextPast.length > MAX_HISTORY
      ? nextPast.slice(nextPast.length - MAX_HISTORY)
      : nextPast;
  };

  const setState = (updater: (prev: SessionState) => Partial<SessionState>) => {
    const patch = updater(state);
    const nextPast = patch.past ?? state.past;
    const nextFuture = patch.future ?? state.future;
    state = {
      ...state,
      ...patch,
      canUndo: nextPast.length > 0,
      canRedo: nextFuture.length > 0,
    };
    listeners.forEach((listener) => listener());
  };

  const applyEditableMutation = (
    options: HistoryOptions | undefined,
    mutator: (prev: SessionState) => Partial<
      Pick<SessionState, 'shots' | 'card' | 'stickers' | 'doodles' | 'selectedStickerId'>
    >
  ) => {
    const shouldRecord = options?.recordHistory ?? true;
    setState((prev) => {
      const nextPatch = mutator(prev);
      if (!shouldRecord) {
        return nextPatch;
      }
      const nextPast = pushPastSnapshot(prev);
      return {
        ...nextPatch,
        past: nextPast,
        future: [],
      };
    });
  };

  let state: SessionState = {
    screen: 'capture',
    activeEditorTab: 'card',
    activeCardSubTab: 'template',
    selectedSlotIndex: 0,
    retakeSlotIndex: null,
    selectedStickerId: null,
    exportRatio: 'original',

    isMuted: false,
    slotCount: 3,
    timerSeconds: 3,
    isMirrored: true,
    showGrid: false,
    facingMode: 'user',
    activeFilterCategory: 'aesthetic',
    activeFilterId: 'normal',
    filterIntensity: 80,

    rarity: 'common',

    shots: [],
    card: createDefaultCardCustomization(),
    stickers: [],
    doodles: [],
    doodleTool: { ...DEFAULT_DOODLE_TOOL },

    past: [],
    future: [],
    canUndo: false,
    canRedo: false,

    setScreen: (screen) => setState(() => ({ screen })),

    setActiveEditorTab: (activeEditorTab) =>
      setState((prev) => ({
        activeEditorTab,
        selectedStickerId:
          activeEditorTab === 'sticker' ? prev.selectedStickerId : null,
      })),

    setActiveCardSubTab: (activeCardSubTab) =>
      setState(() => ({ activeCardSubTab })),

    setSelectedSlotIndex: (selectedSlotIndex) =>
      setState(() => ({ selectedSlotIndex: Math.max(0, selectedSlotIndex) })),

    startSlotRetake: (slotIndex) =>
      setState(() => ({
        retakeSlotIndex: slotIndex,
        selectedSlotIndex: slotIndex,
        screen: 'capture',
      })),

    cancelSlotRetake: () =>
      setState((prev) => ({
        retakeSlotIndex: null,
        screen: prev.shots.length >= prev.slotCount ? 'editor' : 'capture',
      })),

    setSelectedStickerId: (selectedStickerId) =>
      setState(() => ({ selectedStickerId })),

    setExportRatio: (exportRatio) => setState(() => ({ exportRatio })),

    toggleMute: () => setState((prev) => ({ isMuted: !prev.isMuted })),
    setMuted: (isMuted) => setState(() => ({ isMuted })),

    setSlotCount: (slotCount) =>
      setState((prev) => ({
        slotCount,
        selectedSlotIndex: Math.min(prev.selectedSlotIndex, slotCount - 1),
      })),

    setTimerSeconds: (timerSeconds) => setState(() => ({ timerSeconds })),
    toggleMirror: () => setState((prev) => ({ isMirrored: !prev.isMirrored })),
    setMirrored: (isMirrored) => setState(() => ({ isMirrored })),
    toggleGrid: () => setState((prev) => ({ showGrid: !prev.showGrid })),
    setFacingMode: (facingMode) =>
      setState(() => ({
        facingMode,
        isMirrored: facingMode === 'user',
      })),

    setActiveFilterCategory: (activeFilterCategory) =>
      setState(() => ({ activeFilterCategory })),

    setActiveFilter: (activeFilterId, defaultIntensity) =>
      setState((prev) => ({
        activeFilterId,
        filterIntensity:
          typeof defaultIntensity === 'number'
            ? defaultIntensity
            : prev.filterIntensity,
      })),

    setFilterIntensity: (intensity) =>
      setState(() => ({
        filterIntensity: Math.max(0, Math.min(100, Math.round(intensity))),
      })),

    setRarity: (rarity) => setState(() => ({ rarity })),

    rollRarity: () => {
      const nextRarity = rollWeightedRarity();
      setState(() => ({ rarity: nextRarity }));
      return nextRarity;
    },

    proceedToGacha: () => {
      const nextRarity = rollWeightedRarity();
      setState(() => ({
        rarity: nextRarity,
        retakeSlotIndex: null,
        screen: 'gacha',
        past: [],
        future: [],
      }));
      return nextRarity;
    },

    setShots: (shots, options) =>
      applyEditableMutation(options ?? { recordHistory: false }, () => ({
        shots: shots.map((s) => ({
          ...s,
          transform: { ...s.transform },
        })),
      })),

    addOrReplaceShot: (shot, explicitSlotIndex) => {
      setState((prev) => {
        const targetIndex =
          typeof explicitSlotIndex === 'number'
            ? explicitSlotIndex
            : prev.retakeSlotIndex;

        const normalizedShot: CapturedShot = {
          ...shot,
          transform: { ...shot.transform },
        };

        // Replacing a specific slot (e.g. from editor or shot tray retake)
        if (typeof targetIndex === 'number' && targetIndex >= 0) {
          const nextShots = [...prev.shots];
          const isEditorReplacement = prev.past.length > 0 || prev.retakeSlotIndex !== null;
          if (targetIndex < nextShots.length) {
            nextShots[targetIndex] = normalizedShot;
          } else {
            nextShots.push(normalizedShot);
          }

          return {
            shots: nextShots,
            retakeSlotIndex: null,
            past: isEditorReplacement ? pushPastSnapshot(prev) : prev.past,
            future: isEditorReplacement ? [] : prev.future,
          };
        }

        // Appending next shot in capture flow up to slotCount
        if (prev.shots.length >= prev.slotCount) {
          const nextShots = [...prev.shots];
          nextShots[prev.slotCount - 1] = normalizedShot;
          return { shots: nextShots };
        }

        return {
          shots: [...prev.shots, normalizedShot],
        };
      });
    },

    removeShotAt: (slotIndex) =>
      setState((prev) => ({
        shots: prev.shots.filter((_, idx) => idx !== slotIndex),
        selectedSlotIndex: Math.max(0, Math.min(prev.selectedSlotIndex, prev.shots.length - 2)),
      })),

    clearShots: () =>
      setState(() => ({
        shots: [],
        selectedSlotIndex: 0,
        retakeSlotIndex: null,
      })),

    updateShotTransform: (slotIndex, patch, options) =>
      applyEditableMutation(options, (prev) => {
        if (!prev.shots[slotIndex]) return {};
        const nextShots = prev.shots.map((shot, idx) => {
          if (idx !== slotIndex) return shot;
          const nextZoom =
            patch.zoom !== undefined
              ? Math.max(1, Math.min(2, Number(patch.zoom.toFixed(2))))
              : shot.transform.zoom;
          const nextOffsetX =
            patch.offsetX !== undefined
              ? Math.max(-100, Math.min(100, Math.round(patch.offsetX)))
              : shot.transform.offsetX;
          const nextOffsetY =
            patch.offsetY !== undefined
              ? Math.max(-100, Math.min(100, Math.round(patch.offsetY)))
              : shot.transform.offsetY;
          const nextFlipX =
            patch.flipX !== undefined ? patch.flipX : shot.transform.flipX;

          return {
            ...shot,
            transform: {
              zoom: nextZoom,
              offsetX: nextOffsetX,
              offsetY: nextOffsetY,
              flipX: nextFlipX,
            },
          };
        });
        return { shots: nextShots };
      }),

    resetShotTransform: (slotIndex) =>
      applyEditableMutation({ recordHistory: true }, (prev) => {
        if (!prev.shots[slotIndex]) return {};
        return {
          shots: prev.shots.map((shot, idx) =>
            idx === slotIndex
              ? { ...shot, transform: { ...DEFAULT_SLOT_TRANSFORM } }
              : shot
          ),
        };
      }),

    swapShots: (indexA, indexB) =>
      applyEditableMutation({ recordHistory: true }, (prev) => {
        if (
          indexA === indexB ||
          indexA < 0 ||
          indexB < 0 ||
          indexA >= prev.shots.length ||
          indexB >= prev.shots.length
        ) {
          return {};
        }
        const nextShots = [...prev.shots];
        const temp = nextShots[indexA];
        nextShots[indexA] = nextShots[indexB];
        nextShots[indexB] = temp;
        return { shots: nextShots };
      }),

    updateCard: (patch, options) =>
      applyEditableMutation(options, (prev) => ({
        card: {
          ...prev.card,
          ...patch,
          grainIntensity:
            patch.grainIntensity !== undefined
              ? Math.max(0, Math.min(100, Math.round(patch.grainIntensity)))
              : prev.card.grainIntensity,
        },
      })),

    updateCardColors: (colorsPatch, options) =>
      applyEditableMutation(options, (prev) => ({
        card: {
          ...prev.card,
          colors: {
            ...prev.card.colors,
            ...colorsPatch,
          },
        },
      })),

    resetCardColors: () =>
      applyEditableMutation({ recordHistory: true }, (prev) => ({
        card: {
          ...prev.card,
          colors: {
            background: null,
            accent: null,
            text: null,
          },
        },
      })),

    updateCardToggles: (togglesPatch) =>
      applyEditableMutation({ recordHistory: true }, (prev) => ({
        card: {
          ...prev.card,
          toggles: {
            ...prev.card.toggles,
            ...togglesPatch,
          },
        },
      })),

    randomizeVibeQuote: () =>
      applyEditableMutation({ recordHistory: true }, (prev) => {
        const nextQuote = getRandomVibeQuote(prev.card.title);
        return {
          card: {
            ...prev.card,
            title: nextQuote.title,
            subtitle: nextQuote.subtitle,
          },
        };
      }),

    addSticker: (stickerKey) => {
      // Slight gentle offset when stacking multiple stickers so they don't hide 100% identically
      const count = state.stickers.length;
      const jitterOffset = ((count % 5) - 2) * 0.035;
      const newSticker: StickerItem = {
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        stickerKey,
        x: Math.max(0.2, Math.min(0.8, 0.5 + jitterOffset)),
        y: Math.max(0.2, Math.min(0.8, 0.5 + jitterOffset)),
        scale: 1,
        rotation: 0,
        flipX: false,
      };
      applyEditableMutation({ recordHistory: true }, (prev) => ({
        stickers: [...prev.stickers, newSticker],
        selectedStickerId: newSticker.id,
      }));
      return newSticker;
    },

    updateSticker: (id, patch, options) =>
      applyEditableMutation(options, (prev) => ({
        stickers: prev.stickers.map((item) =>
          item.id === id
            ? {
                ...item,
                ...patch,
                x:
                  patch.x !== undefined
                    ? Math.max(0.02, Math.min(0.98, patch.x))
                    : item.x,
                y:
                  patch.y !== undefined
                    ? Math.max(0.02, Math.min(0.98, patch.y))
                    : item.y,
                scale:
                  patch.scale !== undefined
                    ? Math.max(0.35, Math.min(3.2, patch.scale))
                    : item.scale,
              }
            : item
        ),
      })),

    duplicateSticker: (id) => {
      const target = state.stickers.find((item) => item.id === id);
      if (!target) return null;
      const copy: StickerItem = {
        ...target,
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        x: Math.min(0.92, target.x + 0.05),
        y: Math.min(0.92, target.y + 0.05),
      };
      applyEditableMutation({ recordHistory: true }, (prev) => ({
        stickers: [...prev.stickers, copy],
        selectedStickerId: copy.id,
      }));
      return copy;
    },

    removeSticker: (id) =>
      applyEditableMutation({ recordHistory: true }, (prev) => ({
        stickers: prev.stickers.filter((item) => item.id !== id),
        selectedStickerId:
          prev.selectedStickerId === id ? null : prev.selectedStickerId,
      })),

    clearStickers: () =>
      applyEditableMutation({ recordHistory: true }, () => ({
        stickers: [],
        selectedStickerId: null,
      })),

    updateDoodleTool: (patch) =>
      setState((prev) => ({
        doodleTool: {
          ...prev.doodleTool,
          ...patch,
        },
      })),

    addDoodleStroke: (stroke) =>
      applyEditableMutation({ recordHistory: true }, (prev) => ({
        doodles: [...prev.doodles, stroke],
      })),

    clearDoodles: () =>
      applyEditableMutation({ recordHistory: true }, (prev) => {
        if (prev.doodles.length === 0) return {};
        return { doodles: [] };
      }),

    recordHistoryCheckpoint: () =>
      setState((prev) => ({
        past: pushPastSnapshot(prev),
        future: [],
      })),

    undo: () =>
      setState((prev) => {
        if (prev.past.length === 0) return {};
        const previousSnapshot = prev.past[prev.past.length - 1];
        const nextPast = prev.past.slice(0, -1);
        const currentSnapshot = cloneSnapshot(prev);
        const restored = cloneSnapshot(previousSnapshot);

        return {
          shots: restored.shots,
          card: restored.card,
          stickers: restored.stickers,
          doodles: restored.doodles,
          selectedStickerId: restored.stickers.some(
            (s) => s.id === prev.selectedStickerId
          )
            ? prev.selectedStickerId
            : null,
          past: nextPast,
          future: [currentSnapshot, ...prev.future].slice(0, MAX_HISTORY),
        };
      }),

    redo: () =>
      setState((prev) => {
        if (prev.future.length === 0) return {};
        const nextSnapshot = prev.future[0];
        const nextFuture = prev.future.slice(1);
        const currentSnapshot = cloneSnapshot(prev);
        const restored = cloneSnapshot(nextSnapshot);

        return {
          shots: restored.shots,
          card: restored.card,
          stickers: restored.stickers,
          doodles: restored.doodles,
          selectedStickerId: restored.stickers.some(
            (s) => s.id === prev.selectedStickerId
          )
            ? prev.selectedStickerId
            : null,
          past: [...prev.past, currentSnapshot].slice(-MAX_HISTORY),
          future: nextFuture,
        };
      }),

    clearHistory: () =>
      setState(() => ({
        past: [],
        future: [],
      })),

    resetSession: () =>
      setState((prev) => ({
        screen: 'capture',
        activeEditorTab: 'card',
        activeCardSubTab: 'template',
        selectedSlotIndex: 0,
        retakeSlotIndex: null,
        selectedStickerId: null,
        exportRatio: 'original',
        rarity: 'common',
        shots: [],
        card: createDefaultCardCustomization(),
        stickers: [],
        doodles: [],
        doodleTool: { ...DEFAULT_DOODLE_TOOL },
        past: [],
        future: [],
        isMuted: prev.isMuted,
      })),
  };

  return {
    getState: () => state,
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const sessionStore = createSessionStore();

export function useSessionStore(): SessionState;
export function useSessionStore<T>(selector: (state: SessionState) => T): T;
export function useSessionStore<T>(selector?: (state: SessionState) => T): T | SessionState {
  return useSyncExternalStore(
    sessionStore.subscribe,
    () => (selector ? selector(sessionStore.getState()) : sessionStore.getState()),
    () => (selector ? selector(sessionStore.getState()) : sessionStore.getState())
  );
}
