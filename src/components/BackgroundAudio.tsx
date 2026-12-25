import React, {useEffect, useRef} from 'react';

// Resolved from https://share.google/vyCqBODMoceXzttyP
const YOUTUBE_AUDIO_VIDEO_ID = 'sz1QzZcjcto';

// Volume levels (0-100) per slide requirement:
// Slide 7 (حصاد الغراس - تكريم): very soft background bed
// Slides 8 & 9 (لقطات من أجواء البرنامج -> نهاية العرض): very loud / full volume
const SOFT_VOLUME = 5;
const LOUD_VOLUME = 100;

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    config: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: {target: YTPlayer}) => void;
        onStateChange?: (event: {data: number; target: YTPlayer}) => void;
        onError?: () => void;
      };
    },
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API unavailable'));
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function getTargetVolume(slideId: number): number {
  if (slideId === 7) return SOFT_VOLUME;
  if (slideId >= 8) return LOUD_VOLUME;
  return 0;
}

interface BackgroundAudioProps {
  currentSlideId: number;
}

export const BackgroundAudio: React.FC<BackgroundAudioProps> = ({currentSlideId}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const isReadyRef = useRef(false);
  const slideIdRef = useRef(currentSlideId);
  const fadeRafRef = useRef<number | null>(null);
  const currentVolRef = useRef(0);
  const hasStartedOnceRef = useRef(false);

  slideIdRef.current = currentSlideId;

  const cancelFade = () => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  };

  const fadeVolumeTo = (target: number, durationMs: number, onComplete?: () => void) => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;

    cancelFade();
    const startVol = currentVolRef.current;
    if (Math.abs(target - startVol) < 0.5) {
      currentVolRef.current = target;
      try {
        player.setVolume(Math.round(target));
      } catch {
        // Ignore player errors
      }
      onComplete?.();
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      // Smooth ease-in-out curve
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const vol = startVol + (target - startVol) * eased;
      currentVolRef.current = vol;
      try {
        player.setVolume(Math.round(vol));
      } catch {
        // Ignore player errors
      }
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
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;

    const targetVol = getTargetVolume(slideId);

    if (targetVol > 0) {
      try {
        const state = player.getPlayerState();
        const isPlaying = state === 1 || state === 3;
        if (!hasStartedOnceRef.current) {
          hasStartedOnceRef.current = true;
          currentVolRef.current = 0;
          player.setVolume(0);
          player.seekTo(0, true);
          player.unMute();
          player.playVideo();
        } else {
          player.unMute();
          if (!isPlaying) {
            player.playVideo();
          }
        }
      } catch {
        // Ignore autoplay restrictions until user gesture retries
      }
      const duration = targetVol >= LOUD_VOLUME ? 750 : 900;
      fadeVolumeTo(targetVol, duration);
    } else {
      fadeVolumeTo(0, 500, () => {
        try {
          if (getTargetVolume(slideIdRef.current) === 0) {
            player.pauseVideo();
            player.seekTo(0, true);
            hasStartedOnceRef.current = false;
          }
        } catch {
          // Ignore
        }
      });
    }
  };

  // Mount hidden YouTube player once
  useEffect(() => {
    let mounted = true;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (!mounted || !hostRef.current) return;
        const container = document.createElement('div');
        hostRef.current.appendChild(container);

        playerRef.current = new YT.Player(container, {
          width: '200',
          height: '200',
          videoId: YOUTUBE_AUDIO_VIDEO_ID,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            loop: 1,
            playlist: YOUTUBE_AUDIO_VIDEO_ID,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (!mounted) return;
              isReadyRef.current = true;
              try {
                playerRef.current?.setVolume(0);
              } catch {
                // Ignore
              }
              if (getTargetVolume(slideIdRef.current) > 0) {
                applySlideAudio(slideIdRef.current);
              }
            },
            onStateChange: (event) => {
              // Ensure seamless continuous playback through the end of Slide 9
              if (event.data === YT.PlayerState.ENDED && getTargetVolume(slideIdRef.current) > 0) {
                try {
                  event.target.seekTo(0, true);
                  event.target.playVideo();
                } catch {
                  // Ignore
                }
              }
            },
          },
        });
      })
      .catch(() => {
        // Ignore network/script load errors gracefully
      });

    return () => {
      mounted = false;
      cancelFade();
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore
      }
      playerRef.current = null;
      isReadyRef.current = false;
    };
  }, []);

  // React to slide changes immediately
  useEffect(() => {
    applySlideAudio(currentSlideId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlideId]);

  // If browser blocked autoplay on direct refresh at Slide 7/8/9, retry on next user gesture
  useEffect(() => {
    const retryIfNeeded = () => {
      const targetVol = getTargetVolume(slideIdRef.current);
      if (targetVol <= 0 || !isReadyRef.current || !playerRef.current) return;
      try {
        const state = playerRef.current.getPlayerState();
        if (state !== 1 && state !== 3) {
          playerRef.current.unMute();
          playerRef.current.setVolume(Math.round(targetVol));
          currentVolRef.current = targetVol;
          playerRef.current.playVideo();
          hasStartedOnceRef.current = true;
        }
      } catch {
        // Ignore
      }
    };

    window.addEventListener('pointerdown', retryIfNeeded, {capture: true});
    window.addEventListener('keydown', retryIfNeeded, {capture: true});
    return () => {
      window.removeEventListener('pointerdown', retryIfNeeded, {capture: true});
      window.removeEventListener('keydown', retryIfNeeded, {capture: true});
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="fixed -left-[9999px] -top-[9999px] w-[200px] h-[200px] opacity-0 pointer-events-none overflow-hidden"
    />
  );
};
