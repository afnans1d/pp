import React, {useEffect, useRef} from 'react';

const AUDIO_SRC = '/assets/aistudio/_________________1_mixed_84359302.mp3';

// The source file has 3.74s of pure silence (< -50dB) at the start.
// Start and loop at 3.5s so playback begins immediately with no awkward silent gap.
const LOOP_START_SEC = 3.5;

// Volume levels (0.0 - 1.0) per slide requirement:
// Slide 7 (حصاد الغراس - تكريم): very soft background bed for TV so presenter stays clear
// Slides 8 & 9 (لقطات من أجواء البرنامج -> نهاية العرض): full volume
const SOFT_VOLUME = 0.05;
const LOUD_VOLUME = 1.0;

function getTargetVolume(slideId: number): number {
  if (slideId === 7) return SOFT_VOLUME;
  if (slideId >= 8) return LOUD_VOLUME;
  return 0;
}

interface BackgroundAudioProps {
  currentSlideId: number;
}

export const BackgroundAudio: React.FC<BackgroundAudioProps> = ({currentSlideId}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const slideIdRef = useRef(currentSlideId);
  const fadeRafRef = useRef<number | null>(null);
  const currentVolRef = useRef(0);
  const hasStartedOnceRef = useRef(false);
  const intentionalPauseRef = useRef(true);
  const pendingSeekToStartRef = useRef(false);

  slideIdRef.current = currentSlideId;

  const cancelFade = () => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  };

  const clampVolume = (vol: number) => Math.max(0, Math.min(1, vol));

  const seekToStart = (audio: HTMLAudioElement) => {
    if (audio.readyState >= 1) {
      try {
        audio.currentTime = LOOP_START_SEC;
        pendingSeekToStartRef.current = false;
      } catch {
        pendingSeekToStartRef.current = true;
      }
    } else {
      pendingSeekToStartRef.current = true;
    }
  };

  const ensurePlayingAndLooping = (audio: HTMLAudioElement) => {
    if (getTargetVolume(slideIdRef.current) <= 0) return;
    intentionalPauseRef.current = false;
    if (audio.paused) {
      audio.play().catch(() => {
        // Browser blocked autoplay; next user gesture will retry
      });
    }
  };

  const fadeVolumeTo = (target: number, durationMs: number, onComplete?: () => void) => {
    const audio = audioRef.current;
    if (!audio) return;

    cancelFade();
    const safeTarget = clampVolume(target);
    const startVol = currentVolRef.current;

    if (Math.abs(safeTarget - startVol) < 0.002) {
      currentVolRef.current = safeTarget;
      audio.volume = safeTarget;
      onComplete?.();
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      // Smooth ease-in-out curve
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const vol = clampVolume(startVol + (safeTarget - startVol) * eased);
      currentVolRef.current = vol;
      audio.volume = vol;
      if (t < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
        onComplete?.();
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  };

  const applySlideAudio = (slideId: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    const targetVol = getTargetVolume(slideId);

    if (targetVol > 0) {
      intentionalPauseRef.current = false;
      if (!hasStartedOnceRef.current) {
        hasStartedOnceRef.current = true;
        currentVolRef.current = 0;
        audio.volume = 0;
        seekToStart(audio);
      }
      ensurePlayingAndLooping(audio);
      const duration = targetVol >= LOUD_VOLUME ? 750 : 900;
      fadeVolumeTo(targetVol, duration);
    } else {
      intentionalPauseRef.current = true;
      fadeVolumeTo(0, 500, () => {
        if (getTargetVolume(slideIdRef.current) === 0 && audioRef.current) {
          intentionalPauseRef.current = true;
          audioRef.current.pause();
          seekToStart(audioRef.current);
          hasStartedOnceRef.current = false;
        }
      });
    }
  };

  // React to slide changes immediately
  useEffect(() => {
    applySlideAudio(currentSlideId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlideId]);

  // Keep audio alive on user gestures (if autoplay was blocked) and tab visibility return
  useEffect(() => {
    const retryIfNeeded = () => {
      const audio = audioRef.current;
      const targetVol = getTargetVolume(slideIdRef.current);
      if (!audio || targetVol <= 0) return;
      if (audio.paused) {
        intentionalPauseRef.current = false;
        if (!hasStartedOnceRef.current || audio.currentTime < LOOP_START_SEC - 0.5) {
          seekToStart(audio);
        }
        audio.volume = currentVolRef.current;
        audio
          .play()
          .then(() => {
            hasStartedOnceRef.current = true;
            if (getTargetVolume(slideIdRef.current) > 0) {
              const target = getTargetVolume(slideIdRef.current);
              fadeVolumeTo(target, target >= LOUD_VOLUME ? 750 : 900);
            }
          })
          .catch(() => {
            // Still blocked; keep waiting for next gesture
          });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        retryIfNeeded();
      }
    };

    window.addEventListener('pointerdown', retryIfNeeded, {capture: true});
    window.addEventListener('keydown', retryIfNeeded, {capture: true});
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pointerdown', retryIfNeeded, {capture: true});
      window.removeEventListener('keydown', retryIfNeeded, {capture: true});
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      intentionalPauseRef.current = true;
      cancelFade();
      if (audio) {
        audio.pause();
      }
    };
  }, []);

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (pendingSeekToStartRef.current || audio.currentTime < LOOP_START_SEC - 0.5) {
      seekToStart(audio);
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || getTargetVolume(slideIdRef.current) <= 0) return;

    // If native loop wrapped back to 0, skip the 3.5s leading silence immediately
    if (audio.currentTime < LOOP_START_SEC - 0.5 && hasStartedOnceRef.current) {
      seekToStart(audio);
      return;
    }

    // Proactively restart slightly before EOF for a seamless endless loop
    if (Number.isFinite(audio.duration) && audio.duration > LOOP_START_SEC + 1) {
      if (audio.currentTime >= audio.duration - 0.25) {
        seekToStart(audio);
        ensurePlayingAndLooping(audio);
      }
    }
  };

  const handleEnded = () => {
    const audio = audioRef.current;
    if (!audio || getTargetVolume(slideIdRef.current) <= 0) return;
    seekToStart(audio);
    ensurePlayingAndLooping(audio);
  };

  const handlePause = () => {
    const audio = audioRef.current;
    if (!audio || intentionalPauseRef.current || getTargetVolume(slideIdRef.current) <= 0) return;
    // Never let an unexpected pause leave the room silent during Slides 7-9
    ensurePlayingAndLooping(audio);
  };

  return (
    <audio
      ref={audioRef}
      src={AUDIO_SRC}
      loop
      preload="auto"
      aria-hidden="true"
      className="hidden"
      onLoadedMetadata={handleLoadedMetadata}
      onTimeUpdate={handleTimeUpdate}
      onEnded={handleEnded}
      onPause={handlePause}
    />
  );
};
