import { AnimatePresence, motion } from 'framer-motion';
import { Aperture, ArrowLeft, Redo2, Undo2 } from 'lucide-react';
import { CaptureScreen } from './components/camera/CaptureScreen';
import { EditorScreen } from './components/editor/EditorScreen';
import { GachaReveal } from './components/editor/GachaReveal';
import { AudioToggle, Button } from './components/ui';
import { useAudio } from './hooks/useAudio';
import { useSessionStore } from './state/useSessionStore';

export function App() {
  const screen = useSessionStore((s) => s.screen);
  const setScreen = useSessionStore((s) => s.setScreen);
  const cancelSlotRetake = useSessionStore((s) => s.cancelSlotRetake);
  const retakeSlotIndex = useSessionStore((s) => s.retakeSlotIndex);

  const canUndo = useSessionStore((s) => s.canUndo);
  const canRedo = useSessionStore((s) => s.canRedo);
  const pastCount = useSessionStore((s) => s.past.length);
  const futureCount = useSessionStore((s) => s.future.length);
  const undo = useSessionStore((s) => s.undo);
  const redo = useSessionStore((s) => s.redo);

  const audio = useAudio();

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#F6F5F0] text-[#1C1B19] flex flex-col">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col min-w-0 px-3 sm:px-4 pt-safe pb-safe">
        {/* Clean Mobile-First Studio Header */}
        <header className="flex items-center justify-between py-2.5 gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            {screen === 'editor' ? (
              <Button
                variant="secondary"
                size="icon"
                onClick={() => {
                  audio.playTap();
                  setScreen('capture');
                }}
                aria-label="Kembali ke Kamera"
                title="Kembali ke Kamera"
                className="h-9 w-9 rounded-2xl"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            ) : screen === 'capture' && retakeSlotIndex !== null ? (
              <Button
                variant="secondary"
                size="icon"
                onClick={() => {
                  audio.playTap();
                  cancelSlotRetake();
                }}
                aria-label="Kembali ke Studio"
                title="Batal Retake & Kembali ke Studio"
                className="h-9 w-9 rounded-2xl"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            ) : (
              <div className="w-8 h-8 rounded-xl bg-[#1C1B19] text-[#F6F5F0] flex items-center justify-center shadow-2xs">
                <Aperture className="w-4 h-4" />
              </div>
            )}

            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight leading-none">
                fotoabut
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E6F0ED] text-[#4A6B63]">
                {screen === 'capture'
                  ? 'BOOTH'
                  : screen === 'gacha'
                    ? 'GACHA'
                    : 'STUDIO'}
              </span>
            </div>
          </div>

          {/* Global Undo / Redo & Audio Controls */}
          {screen === 'editor' ? (
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="icon"
                disabled={!canUndo}
                onClick={() => {
                  undo();
                  audio.playPop();
                }}
                aria-label="Undo"
                title={`Undo (${pastCount})`}
                className="h-9 w-9 rounded-2xl"
              >
                <Undo2 className="w-4 h-4" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                disabled={!canRedo}
                onClick={() => {
                  redo();
                  audio.playPop();
                }}
                aria-label="Redo"
                title={`Redo (${futureCount})`}
                className="h-9 w-9 rounded-2xl"
              >
                <Redo2 className="w-4 h-4" />
              </Button>
              <AudioToggle />
            </div>
          ) : screen === 'gacha' ? (
            <AudioToggle />
          ) : null}
        </header>

        {/* Animated 3-Screen Flow: Capture -> Gacha Reveal -> Creative Studio */}
        <main className="flex-1 flex flex-col min-w-0 max-w-full">
          <AnimatePresence mode="wait">
            {screen === 'capture' && (
              <motion.div
                key="screen-capture"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 flex flex-col min-w-0 max-w-full"
              >
                <CaptureScreen />
              </motion.div>
            )}

            {screen === 'gacha' && (
              <motion.div
                key="screen-gacha"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 flex flex-col min-w-0 max-w-full"
              >
                <GachaReveal />
              </motion.div>
            )}

            {screen === 'editor' && (
              <motion.div
                key="screen-editor"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 flex flex-col min-w-0 max-w-full"
              >
                <EditorScreen />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default App;
