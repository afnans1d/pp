import React, {useCallback, useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';

interface ReelItem {
  id: string;
  type: 'video' | 'image';
  src: string;
  defaultRatio: string;
  durationMs?: number;
}

const REEL_ITEMS: ReelItem[] = [
  {
    id: 'clip-1',
    type: 'video',
    src: '/assets/aistudio/reel_clip_1.mp4',
    defaultRatio: '576 / 1024',
    durationMs: 4500,
  },
  {
    id: 'clip-2',
    type: 'video',
    src: '/assets/aistudio/reel_clip_2.mp4',
    defaultRatio: '576 / 1024',
    durationMs: 5867,
  },
  {
    id: 'clip-3',
    type: 'video',
    src: '/assets/aistudio/reel_clip_3.mp4',
    defaultRatio: '576 / 1024',
    durationMs: 3667,
  },
  {
    id: 'clip-4',
    type: 'video',
    src: '/assets/aistudio/reel_clip_4.mp4',
    defaultRatio: '464 / 832',
    durationMs: 13647,
  },
  {
    id: 'photo-5',
    type: 'image',
    src: '/assets/aistudio/WhatsApp_Image_1448-07-09_at_19.38.11_65893fd6.jpeg',
    defaultRatio: '3 / 4',
    durationMs: 4800,
  },
];

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface MomentsReelProps {
  title: string;
  headingColor: string;
  accentColor: string;
  ruleColor: string;
  isPrintMode?: boolean;
}

function getCircularOffset(idx: number, activeIndex: number, total: number): number {
  let diff = (idx - activeIndex + total) % total;
  if (diff > total / 2) diff -= total;
  return diff;
}

export const MomentsReel: React.FC<MomentsReelProps> = ({
  title,
  headingColor,
  accentColor,
  ruleColor,
  isPrintMode = false,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [ratios, setRatios] = useState<Record<string, string>>({});
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const imageTimerRef = useRef<number | null>(null);
  const imageStartRef = useRef<number>(0);

  const activeItem = REEL_ITEMS[activeIndex];

  const goNextClip = useCallback(() => {
    setProgress(0);
    setActiveIndex((prev) => (prev + 1) % REEL_ITEMS.length);
  }, []);

  const selectClip = useCallback((idx: number) => {
    if (idx === activeIndex) return;
    setProgress(0);
    setActiveIndex(idx);
  }, [activeIndex]);

  // Play only the active video (always muted), pause side preview cards cleanly
  useEffect(() => {
    if (isPrintMode) return;
    REEL_ITEMS.forEach((item, idx) => {
      if (item.type !== 'video') return;
      const vid = videoRefs.current[item.id];
      if (!vid) return;
      vid.defaultMuted = true;
      vid.muted = true;
      if (idx === activeIndex) {
        try {
          vid.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads
        }
        const playPromise = vid.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else {
        vid.pause();
      }
    });
  }, [activeIndex, isPrintMode]);

  // Drive smooth ribbon progress & reliable auto-advance for both photo and video fallback
  useEffect(() => {
    if (isPrintMode) return;
    const totalMs = activeItem.durationMs ?? 4800;
    const fallbackMs = activeItem.type === 'video' ? totalMs + 1800 : totalMs;
    imageStartRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - imageStartRef.current;
      if (activeItem.type === 'image') {
        const pct = Math.min(100, (elapsed / totalMs) * 100);
        setProgress(pct);
      } else {
        // Keep video progress silky even between timeupdate ticks if playback started
        const vid = videoRefs.current[activeItem.id];
        if (vid && vid.duration && Number.isFinite(vid.duration) && !vid.paused) {
          setProgress(Math.min(100, (vid.currentTime / vid.duration) * 100));
        } else if (elapsed > 500 && (!vid || vid.paused)) {
          setProgress(Math.min(100, (elapsed / totalMs) * 100));
        }
      }

      if (elapsed >= fallbackMs) {
        goNextClip();
        return;
      }
      imageTimerRef.current = requestAnimationFrame(tick);
    };

    imageTimerRef.current = requestAnimationFrame(tick);
    return () => {
      if (imageTimerRef.current) {
        cancelAnimationFrame(imageTimerRef.current);
        imageTimerRef.current = null;
      }
    };
  }, [activeIndex, activeItem, goNextClip, isPrintMode]);

  if (isPrintMode) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-6 px-10 py-8">
        <h2 style={{color: headingColor}} className="font-display text-4xl font-bold">
          {title}
        </h2>
        <img
          src={REEL_ITEMS[4].src}
          alt={title}
          className="h-80 w-auto mx-auto rounded-2xl object-cover shadow-md"
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col md:flex-row items-center justify-between gap-6 md:gap-10 px-6 sm:px-10 md:px-14 py-6">
      {/* Right side (RTL): Editorial title + silky morphing motion ribbon (NO numbers, NO buttons) */}
      <div className="flex flex-col items-center md:items-start text-center md:text-right md:w-[30%] lg:w-[29%] shrink-0 z-30">
        <motion.h2
          initial={{opacity: 0, y: 24, filter: 'blur(8px)'}}
          animate={{opacity: 1, y: 0, filter: 'blur(0px)'}}
          transition={{duration: 0.72, delay: 0.14, ease: EASE_OUT_EXPO}}
          style={{color: headingColor}}
          className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.35] text-balance dark:!text-[#F4F1EA]"
        >
          {title}
        </motion.h2>

        <motion.div
          initial={{scaleX: 0, opacity: 0}}
          animate={{scaleX: 1, opacity: 1}}
          transition={{duration: 0.65, delay: 0.24, ease: EASE_OUT_EXPO}}
          style={{backgroundColor: ruleColor, transformOrigin: 'right'}}
          className="my-5 md:my-6 h-px w-24 dark:!bg-[#DFBE78]/45"
          aria-hidden="true"
        />

        {/* Creative silky morphing motion ribbon filling right-to-left */}
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.6, delay: 0.34, ease: EASE_OUT_EXPO}}
          className="flex items-center gap-2.5 py-2"
          aria-hidden="true"
        >
          {REEL_ITEMS.map((item, idx) => {
            const isPast = idx < activeIndex;
            const isCurrent = idx === activeIndex;

            return (
              <motion.div
                key={item.id}
                onClick={() => selectClip(idx)}
                animate={{
                  width: isCurrent ? 58 : 10,
                  opacity: isCurrent ? 1 : isPast ? 0.65 : 0.28,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 26,
                }}
                className="relative h-2 rounded-full cursor-pointer overflow-hidden flex justify-start"
                style={{
                  backgroundColor: isPast ? accentColor : 'rgba(58, 35, 20, 0.18)',
                }}
              >
                {isCurrent && (
                  <div
                    className="h-full rounded-full transition-[width] duration-100 ease-linear"
                    style={{
                      width: `${Math.max(4, progress)}%`,
                      background: `linear-gradient(270deg, ${headingColor} 0%, ${accentColor} 100%)`,
                    }}
                  />
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Left/Center (RTL): Refined 3D Coverflow Gallery — scaled cleanly away from the title */}
      <div className="relative w-full md:flex-1 h-[50vh] sm:h-[58vh] md:h-full flex items-center justify-center">
        {REEL_ITEMS.map((item, idx) => {
          const offset = getCircularOffset(idx, activeIndex, REEL_ITEMS.length);
          const isCurrent = offset === 0;
          const absOffset = Math.abs(offset);
          const ratio = ratios[item.id] || item.defaultRatio;

          // In RTL, next clip (offset +1) peeks gracefully to the LEFT (-x), previous (-1) to the RIGHT (+x)
          const translateX =
            offset === 0
              ? '0%'
              : offset === 1
                ? '-64%'
                : offset === -1
                  ? '64%'
                  : offset === 2
                    ? '-108%'
                    : '108%';

          const scale = offset === 0 ? 1 : absOffset === 1 ? 0.78 : 0.6;
          const opacity = offset === 0 ? 1 : absOffset === 1 ? 0.76 : 0.4;
          const filterStr =
            offset === 0
              ? 'blur(0px) grayscale(0%)'
              : absOffset === 1
                ? 'blur(0.8px) grayscale(100%)'
                : 'blur(2px) grayscale(100%)';
          const zIndex = offset === 0 ? 30 : absOffset === 1 ? 20 : 10;

          return (
            <motion.div
              key={item.id}
              onClick={() => selectClip(idx)}
              initial={false}
              animate={{
                x: translateX,
                scale,
                opacity,
                filter: filterStr,
              }}
              transition={{
                type: 'spring',
                stiffness: 145,
                damping: 22,
                mass: 0.95,
                opacity: {duration: 0.45},
                filter: {duration: 0.6, ease: EASE_OUT_EXPO},
              }}
              style={{
                aspectRatio: ratio,
                zIndex,
              }}
              className={`absolute h-[82%] max-h-full max-w-full rounded-[1.75rem] overflow-hidden ring-1 ring-white/80 ${
                isCurrent
                  ? 'shadow-[0_28px_65px_-16px_rgba(58,35,20,0.42)] cursor-default'
                  : 'shadow-[0_16px_38px_-14px_rgba(58,35,20,0.26)] cursor-pointer hover:opacity-90'
              }`}
            >
              {item.type === 'video' ? (
                <video
                  ref={(el) => {
                    videoRefs.current[item.id] = el;
                  }}
                  src={item.src}
                  autoPlay={isCurrent}
                  muted
                  playsInline
                  preload="auto"
                  onLoadedMetadata={(e) => {
                    const vid = e.currentTarget;
                    if (vid.videoWidth && vid.videoHeight) {
                      const ratioStr = `${vid.videoWidth} / ${vid.videoHeight}`;
                      setRatios((prev) =>
                        prev[item.id] === ratioStr ? prev : {...prev, [item.id]: ratioStr},
                      );
                    }
                  }}
                  onTimeUpdate={(e) => {
                    if (!isCurrent) return;
                    const vid = e.currentTarget;
                    if (vid.duration && Number.isFinite(vid.duration)) {
                      setProgress((vid.currentTime / vid.duration) * 100);
                    }
                  }}
                  onEnded={() => {
                    if (isCurrent) goNextClip();
                  }}
                  className="block w-full h-full object-cover"
                />
              ) : (
                <motion.img
                  src={item.src}
                  alt={title}
                  referrerPolicy="no-referrer"
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (img.naturalWidth && img.naturalHeight) {
                      const ratioStr = `${img.naturalWidth} / ${img.naturalHeight}`;
                      setRatios((prev) =>
                        prev[item.id] === ratioStr ? prev : {...prev, [item.id]: ratioStr},
                      );
                    }
                  }}
                  animate={{scale: isCurrent ? 1.08 : 1}}
                  transition={{
                    duration: isCurrent ? (item.durationMs ?? 4800) / 1000 : 0.6,
                    ease: isCurrent ? 'linear' : EASE_OUT_EXPO,
                  }}
                  className="block w-full h-full object-cover"
                />
              )}

              {/* Subtle warm glass veil on inactive side preview cards so the active clip stands out clearly */}
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-500"
                style={{
                  backgroundColor: 'rgba(248, 244, 236, 0.22)',
                  opacity: isCurrent ? 0 : absOffset === 1 ? 0.55 : 0.8,
                }}
                aria-hidden="true"
              />

              {/* Delicate inner highlight ring */}
              <div
                className="absolute inset-0 pointer-events-none rounded-[1.85rem] ring-1 ring-inset ring-white/35"
                aria-hidden="true"
              />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
