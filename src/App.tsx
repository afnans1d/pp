import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Maximize2, Minimize2} from 'lucide-react';
import {
  ArrowDirectionMode,
  PresenterCustomizations,
  SLIDES,
} from './types/slides';
import {
  loadArrowMode,
  loadCustomizations,
  loadThemePreference,
  saveArrowMode,
  saveCustomizations,
  saveThemePreference,
} from './utils/storage';
import {SlideRenderer} from './components/SlideRenderer';
import {OverviewGrid} from './components/OverviewGrid';
import {PresenterDrawer} from './components/PresenterDrawer';
import {ExportModal} from './components/ExportModal';
import {BackgroundAudio} from './components/BackgroundAudio';

const LONG_PRESS_DURATION_MS = 750;
const LONG_PRESS_SHOW_DELAY_MS = 160;
const LONG_PRESS_MOVE_LIMIT_PX = 12;

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? -120 : 120,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? 120 : -120,
    opacity: 0,
  }),
};

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [theme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [arrowMode, setArrowMode] = useState<ArrowDirectionMode>(() => loadArrowMode());
  const [customizations, setCustomizations] = useState<PresenterCustomizations>(() =>
    loadCustomizations(),
  );
  const [showOverview, setShowOverview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [holdIndicator, setHoldIndicator] = useState<{x: number; y: number; progress: number} | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const lastWheelNavRef = useRef<number>(0);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const holdOriginRef = useRef<{x: number; y: number} | null>(null);
  const holdTriggeredRef = useRef<boolean>(false);

  const focusStage = useCallback(() => {
    const active = document.activeElement as HTMLElement | null;
    if (
      active &&
      (active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        active.tagName === 'SELECT' ||
        active.tagName === 'IFRAME' ||
        active.tagName === 'VIDEO' ||
        active.isContentEditable)
    ) {
      return;
    }
    const fsEl = document.fullscreenElement;
    if (fsEl && fsEl !== document.documentElement) {
      return;
    }
    if (document.documentElement.classList.contains('video-fallback-expanded')) {
      return;
    }
    try {
      window.focus();
    } catch {
      // Ignore cross-origin focus restrictions
    }
    stageRef.current?.focus({preventScroll: true});
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Keep keyboard focus anchored to the presentation stage across mount, resize, and fullscreen toggles
  useEffect(() => {
    focusStage();
    const rafId = requestAnimationFrame(focusStage);

    const onFsChange = () => {
      const fsEl = document.fullscreenElement || (document as Document & {webkitFullscreenElement?: Element | null}).webkitFullscreenElement;
      setIsFullscreen(fsEl === document.documentElement);
      if (!fsEl || fsEl === document.documentElement) {
        focusStage();
        window.setTimeout(focusStage, 60);
      }
    };
    const onResize = () => {
      focusStage();
    };
    const onWindowFocus = () => {
      focusStage();
    };
    const onVisibility = () => {
      if (!document.hidden) focusStage();
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    window.addEventListener('focus', onWindowFocus);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('focus', onWindowFocus);
    };
  }, [focusStage]);

  // Immediately stop Slide 4 video/audio the instant the user navigates to any other slide
  useEffect(() => {
    const activeSlideId = SLIDES[currentIndex]?.id;
    if (activeSlideId === 4) return;
    document.querySelectorAll<HTMLMediaElement>('.video-stage-root video, .video-stage-root audio').forEach((m) => {
      try {
        m.pause();
        m.muted = true;
      } catch {
        // Ignore
      }
    });
    document.querySelectorAll<HTMLIFrameElement>('.video-stage-root iframe').forEach((frame) => {
      try {
        const doc = frame.contentDocument;
        if (doc) {
          doc.querySelectorAll<HTMLMediaElement>('audio, video').forEach((m) => {
            m.pause();
            m.muted = true;
          });
        }
      } catch {
        // Cross-origin iframe
      }
      try {
        frame.src = 'about:blank';
      } catch {
        // Ignore
      }
    });
  }, [currentIndex]);

  const goToSlide = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= SLIDES.length || targetIdx === currentIndex) {
        return;
      }
      setDirection(targetIdx > currentIndex ? 1 : -1);
      setCurrentIndex(targetIdx);
    },
    [currentIndex],
  );

  const goNext = useCallback(() => {
    if (currentIndex < SLIDES.length - 1) {
      setDirection(1);
      setCurrentIndex((prev) => prev + 1);
    }
    focusStage();
  }, [currentIndex, focusStage]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex((prev) => prev - 1);
    }
    focusStage();
  }, [currentIndex, focusStage]);

  const toggleFullscreen = useCallback(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) {
        doc.exitFullscreen().catch(() => {});
      } else if (doc.webkitExitFullscreen) {
        Promise.resolve(doc.webkitExitFullscreen()).catch(() => {});
      }
    } else if (root.requestFullscreen) {
      root.requestFullscreen().catch(() => {});
    } else if (root.webkitRequestFullscreen) {
      Promise.resolve(root.webkitRequestFullscreen()).catch(() => {});
    }
    window.setTimeout(focusStage, 50);
  }, [focusStage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (document.documentElement.classList.contains('video-fallback-expanded')) {
        return;
      }
      const fsEl = document.fullscreenElement || (document as Document & {webkitFullscreenElement?: Element | null}).webkitFullscreenElement;
      if (fsEl && fsEl !== document.documentElement) {
        return;
      }

      if (e.key === 'Escape') {
        if (showOverview) setShowOverview(false);
        if (showSettings) setShowSettings(false);
        if (showExport) setShowExport(false);
        return;
      }

      if (showOverview || showSettings || showExport) return;

      const isLeft = e.key === 'ArrowLeft' || e.code === 'ArrowLeft';
      const isRight = e.key === 'ArrowRight' || e.code === 'ArrowRight';

      if (isLeft) {
        e.preventDefault();
        if (arrowMode === 'rtl-left-next') {
          goNext();
        } else {
          goPrev();
        }
      } else if (isRight) {
        e.preventDefault();
        if (arrowMode === 'rtl-left-next') {
          goPrev();
        } else {
          goNext();
        }
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (
        (e.key === ' ' || e.code === 'Space') &&
        target?.tagName !== 'BUTTON' &&
        target?.tagName !== 'VIDEO'
      ) {
        e.preventDefault();
        goNext();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(SLIDES.length - 1);
      } else if (e.key.toLowerCase() === 'g' || e.code === 'KeyG') {
        e.preventDefault();
        setShowOverview(true);
      } else if (e.key.toLowerCase() === 'f' || e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown, {capture: true});
    return () => {
      window.removeEventListener('keydown', handleKeyDown, {capture: true});
    };
  }, [arrowMode, goNext, goPrev, goToSlide, showOverview, showSettings, showExport, toggleFullscreen]);

  const cancelLongPress = useCallback(() => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    holdOriginRef.current = null;
    setHoldIndicator(null);
  }, []);

  useEffect(() => {
    return () => cancelLongPress();
  }, [cancelLongPress]);

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || showOverview || showSettings || showExport) return;
      if (document.documentElement.classList.contains('video-fallback-expanded')) return;
      const fsEl =
        document.fullscreenElement ||
        (document as Document & {webkitFullscreenElement?: Element | null}).webkitFullscreenElement;
      if (fsEl && fsEl !== document.documentElement) return;

      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.closest('.video-stage-root') ||
          t.tagName === 'INPUT' ||
          t.tagName === 'TEXTAREA' ||
          t.tagName === 'SELECT' ||
          t.tagName === 'IFRAME' ||
          t.tagName === 'VIDEO' ||
          Boolean(t.closest('button:not([data-edge-nav])')))
      ) {
        return;
      }

      holdTriggeredRef.current = false;
      const origin = {x: e.clientX, y: e.clientY};
      holdOriginRef.current = origin;
      holdStartRef.current = performance.now();

      const step = (now: number) => {
        const elapsed = now - holdStartRef.current;
        if (elapsed >= LONG_PRESS_DURATION_MS) {
          holdRafRef.current = null;
          holdOriginRef.current = null;
          holdTriggeredRef.current = true;
          setHoldIndicator(null);
          setShowExport(true);
          return;
        }
        if (elapsed >= LONG_PRESS_SHOW_DELAY_MS) {
          const pct = (elapsed - LONG_PRESS_SHOW_DELAY_MS) / (LONG_PRESS_DURATION_MS - LONG_PRESS_SHOW_DELAY_MS);
          setHoldIndicator({x: origin.x, y: origin.y, progress: Math.min(1, Math.max(0, pct))});
        }
        holdRafRef.current = requestAnimationFrame(step);
      };

      holdRafRef.current = requestAnimationFrame(step);
    },
    [showExport, showOverview, showSettings],
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!document.hasFocus()) focusStage();
      if (!holdOriginRef.current) return;
      const dx = e.clientX - holdOriginRef.current.x;
      const dy = e.clientY - holdOriginRef.current.y;
      if (Math.hypot(dx, dy) > LONG_PRESS_MOVE_LIMIT_PX) {
        cancelLongPress();
      }
    },
    [cancelLongPress, focusStage],
  );

  const handleChangeArrowMode = (mode: ArrowDirectionMode) => {
    setArrowMode(mode);
    saveArrowMode(mode);
  };

  const handleSaveCustomizations = (next: PresenterCustomizations) => {
    setCustomizations(next);
    saveCustomizations(next);
  };

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (showOverview || showSettings || showExport) return;
    if (document.documentElement.classList.contains('video-fallback-expanded')) return;
    const fsEl = document.fullscreenElement || (document as Document & {webkitFullscreenElement?: Element | null}).webkitFullscreenElement;
    if (fsEl && fsEl !== document.documentElement) return;
    if (Math.abs(e.deltaX) > 42 && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4) {
      const now = Date.now();
      if (now - lastWheelNavRef.current < 480) return;
      lastWheelNavRef.current = now;
      if (e.deltaX < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const currentSlide = SLIDES[currentIndex];

  return (
    <>
      <main
        ref={stageRef}
        tabIndex={0}
        dir="rtl"
        onPointerEnter={() => {
          if (!document.hasFocus()) focusStage();
        }}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={cancelLongPress}
        onPointerCancel={cancelLongPress}
        onPointerLeave={cancelLongPress}
        onClickCapture={(e) => {
          if (holdTriggeredRef.current) {
            e.preventDefault();
            e.stopPropagation();
            holdTriggeredRef.current = false;
          }
        }}
        onContextMenu={(e) => {
          if (holdOriginRef.current || holdTriggeredRef.current) {
            e.preventDefault();
          }
        }}
        onMouseDown={(e) => {
          const t = e.target as HTMLElement | null;
          if (
            !t ||
            (t.tagName !== 'INPUT' &&
              t.tagName !== 'TEXTAREA' &&
              t.tagName !== 'BUTTON' &&
              !t.closest('.video-stage-root'))
          ) {
            focusStage();
          }
        }}
        onWheel={handleWheel}
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return;
          const deltaX = (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
          touchStartXRef.current = null;
          if (document.documentElement.classList.contains('video-fallback-expanded')) return;
          if (Math.abs(deltaX) > 48) {
            if (deltaX > 0) {
              goNext();
            } else {
              goPrev();
            }
          }
        }}
        className="no-print relative h-dvh w-screen overflow-hidden select-none outline-none"
      >
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentSlide.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: {type: 'spring', stiffness: 220, damping: 26, mass: 0.9},
              opacity: {duration: 0.28},
            }}
            className="slide-motion-wrapper w-full h-full"
          >
            <SlideRenderer
              slide={currentSlide}
              customizations={customizations}
            />
          </motion.div>
        </AnimatePresence>

        {/* Discreet in-app Fullscreen toggle (subtle before fullscreen, hidden once fullscreen) */}
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
          title={isFullscreen ? 'إنهاء ملء الشاشة (F)' : 'ملء الشاشة لإخفاء شريط المتصفح (F)'}
          className={`fixed top-4 left-4 z-30 w-9 h-9 rounded-full frosted-glass-panel flex items-center justify-center text-[#3A2314]/80 dark:text-[#F4F1EA]/85 transition-opacity duration-200 cursor-pointer ${
            isFullscreen
              ? 'opacity-0 hover:opacity-100 focus-visible:opacity-100'
              : 'opacity-45 hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* Invisible left/right screen edge click zones so navigation always works */}
        <button
          type="button"
          data-edge-nav="prev"
          onClick={goPrev}
          disabled={currentIndex === 0}
          aria-label="الشريحة السابقة"
          className="fixed inset-y-0 right-0 w-[8vw] z-20 opacity-0 cursor-pointer disabled:pointer-events-none"
        />
        <button
          type="button"
          data-edge-nav="next"
          onClick={goNext}
          disabled={currentIndex === SLIDES.length - 1}
          aria-label="الشريحة التالية"
          className="fixed inset-y-0 left-0 w-[8vw] z-20 opacity-0 cursor-pointer disabled:pointer-events-none"
        />

        {/* Discreet circular progress indicator shown ONLY during active long-press */}
        {holdIndicator && (
          <div
            aria-hidden="true"
            className="fixed z-40 pointer-events-none -translate-x-1/2 -translate-y-1/2"
            style={{left: holdIndicator.x, top: holdIndicator.y}}
          >
            <svg width="52" height="52" viewBox="0 0 52 52" className="drop-shadow-md">
              <circle
                cx="26"
                cy="26"
                r="20"
                fill="rgba(252, 250, 246, 0.52)"
                stroke="rgba(58, 35, 20, 0.18)"
                strokeWidth="3"
              />
              <circle
                cx="26"
                cy="26"
                r="20"
                fill="none"
                stroke="#A44756"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 20}
                strokeDashoffset={2 * Math.PI * 20 * (1 - holdIndicator.progress)}
                transform="rotate(-90 26 26)"
              />
            </svg>
          </div>
        )}

        {showOverview && (
          <OverviewGrid
            currentIndex={currentIndex}
            onSelectSlide={goToSlide}
            onClose={() => setShowOverview(false)}
          />
        )}

        {showSettings && (
          <PresenterDrawer
            arrowMode={arrowMode}
            onChangeArrowMode={handleChangeArrowMode}
            customizations={customizations}
            onSaveCustomizations={handleSaveCustomizations}
            onClose={() => setShowSettings(false)}
          />
        )}

        <AnimatePresence>
          {showExport && (
            <ExportModal
              customizations={customizations}
              onClose={() => setShowExport(false)}
            />
          )}
        </AnimatePresence>
        <BackgroundAudio currentSlideId={currentSlide.id} />
      </main>

      <div dir="rtl" className="hidden print-only-deck">
        {SLIDES.map((s) => (
          <div key={`print-${s.id}`} className="print-slide-page bg-[#ECE5D6]">
            <SlideRenderer
              slide={s}
              customizations={customizations}
              isPrintMode={true}
            />
          </div>
        ))}
      </div>
    </>
  );
}
