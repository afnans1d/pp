import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Film,
  Link2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {clearSlideVideo, loadSlideVideo, saveSlideVideo} from '../utils/storage';

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type WebkitVideoEl = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
};

function parseYouTubeStartTime(raw: string | null): number | null {
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return Number(raw);
  const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
  if (!match) return null;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  const total = h * 3600 + m * 60 + s;
  return total > 0 ? total : null;
}

function buildYouTubeEmbed(id: string, startSec: number | null, autoPlay = false): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    fs: '1',
    enablejsapi: '1',
  });
  if (autoPlay) {
    params.set('autoplay', '1');
  }
  if (startSec && startSec > 0) {
    params.set('start', String(startSec));
  }
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

function resolveEmbedUrl(rawUrl: string, autoPlay = false): string | null {
  if (rawUrl.startsWith('/stats-video/')) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vid-5twi.onrender.com') {
      return '/stats-video/index.html';
    }
    const startSec =
      parseYouTubeStartTime(parsed.searchParams.get('t')) ??
      parseYouTubeStartTime(parsed.searchParams.get('start'));

    // YouTube: youtu.be/<id>
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id) return buildYouTubeEmbed(id, startSec, autoPlay);
    }

    // YouTube: youtube.com/watch?v=<id>, /shorts/<id>, /embed/<id>, /live/<id>
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const v = parsed.searchParams.get('v');
      if (v) return buildYouTubeEmbed(v, startSec, autoPlay);

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
        return buildYouTubeEmbed(parts[1], startSec, autoPlay);
      }
    }

    // Vimeo
    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        const params = new URLSearchParams({api: '1'});
        if (autoPlay) params.set('autoplay', '1');
        return `https://player.vimeo.com/video/${id}?${params.toString()}`;
      }
    }

    // Google Drive share link
    if (host === 'drive.google.com') {
      const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (match?.[1]) {
        return `https://drive.google.com/file/d/${match[1]}/preview`;
      }
    }

    // Direct video file URLs -> play with HTML5 <video> element
    if (/\.(mp4|webm|mov|m4v|ogv|ogg)$/i.test(parsed.pathname)) {
      return null;
    }

    // Any other http/https video webpage URL -> embed in iframe
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

const DEFAULT_VIDEO_URL = '/stats-video/index.html';

interface VideoStageProps {
  autoPlayOnMount?: boolean;
  onVideoEnded?: () => void;
  fullBleed?: boolean;
}

export const VideoStage: React.FC<VideoStageProps> = React.memo(({
  autoPlayOnMount = false,
  onVideoEnded,
  fullBleed = false,
}) => {
  const [videoSrc, setVideoSrc] = useState<string | null>(DEFAULT_VIDEO_URL);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isFallbackExpanded, setIsFallbackExpanded] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const endedFiredRef = useRef(false);
  const onVideoEndedRef = useRef(onVideoEnded);
  onVideoEndedRef.current = onVideoEnded;

  const isExpanded = isNativeFullscreen || isFallbackExpanded;

  const triggerEnded = useCallback(() => {
    if (endedFiredRef.current) return;
    endedFiredRef.current = true;
    onVideoEndedRef.current?.();
  }, []);

  const embedUrl = useMemo(() => {
    if (!videoSrc || videoSrc.startsWith('blob:')) return null;
    return resolveEmbedUrl(videoSrc, autoPlayOnMount);
  }, [autoPlayOnMount, videoSrc]);

  useEffect(() => {
    endedFiredRef.current = false;
  }, [videoSrc]);

  // Listen for YouTube / Vimeo completion postMessages to auto-advance to Slide 5
  useEffect(() => {
    if (!embedUrl) return;
    const isYouTube = embedUrl.includes('youtube.com/embed/') || embedUrl.includes('youtube-nocookie.com/embed/');
    const isVimeo = embedUrl.includes('player.vimeo.com/video/');
    if (!isYouTube && !isVimeo) return;

    const onMessage = (e: MessageEvent) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (!data || typeof data !== 'object') return;
        if (isYouTube) {
          if (
            (data.event === 'onStateChange' && data.info === 0) ||
            (data.event === 'infoDelivery' && data.info?.playerState === 0)
          ) {
            triggerEnded();
          }
        } else if (isVimeo && data.event === 'finish') {
          triggerEnded();
        }
      } catch {
        // Ignore non-JSON postMessage traffic
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [embedUrl, triggerEnded]);

  // Auto-play local/direct HTML5 video immediately upon entering Slide 4
  useEffect(() => {
    if (!autoPlayOnMount || !videoSrc || embedUrl) return;
    const vid = videoRef.current;
    if (!vid) return;

    endedFiredRef.current = false;
    vid.currentTime = 0;
    const attemptPlay = async () => {
      try {
        await vid.play();
      } catch {
        // Fallback to muted autoplay if browser blocks unmuted autoplay before gesture
        try {
          vid.muted = true;
          setIsMuted(true);
          await vid.play();
        } catch {
          // Wait for manual user play click
        }
      }
    };
    void attemptPlay();
  }, [autoPlayOnMount, embedUrl, videoSrc]);

  useEffect(() => {
    let active = true;
    loadSlideVideo().then((record) => {
      if (!active || !record) return;
      if (record.blob) {
        const objUrl = URL.createObjectURL(record.blob);
        objectUrlRef.current = objUrl;
        setVideoSrc(objUrl);
      } else if (record.url) {
        setVideoSrc(record.url);
      }
    });

    return () => {
      active = false;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      // Immediately silence any local <video> or same-origin iframe audio/video on unmount
      const vid = videoRef.current;
      if (vid) {
        try {
          vid.pause();
          vid.currentTime = 0;
        } catch {
          // Ignore
        }
      }
      const frame = iframeRef.current;
      if (frame) {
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
      }
    };
  }, []);

  // Sync native Fullscreen API state without recreating DOM or iframe
  useEffect(() => {
    const doc = document as FullscreenDoc;
    const handleFsChange = () => {
      const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement || null;
      const activeHere = Boolean(containerRef.current && fsEl === containerRef.current);
      setIsNativeFullscreen(activeHere);
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Apply root helper class while fallback 100vw x 100vh mode is active
  useEffect(() => {
    const root = document.documentElement;
    if (isFallbackExpanded) {
      root.classList.add('video-fallback-expanded');
    } else {
      root.classList.remove('video-fallback-expanded');
    }
    return () => {
      root.classList.remove('video-fallback-expanded');
    };
  }, [isFallbackExpanded]);

  // Allow ESC key to close fallback expanded mode cleanly
  useEffect(() => {
    if (!isFallbackExpanded) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsFallbackExpanded(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown, {capture: true});
    return () => {
      window.removeEventListener('keydown', handleKeyDown, {capture: true});
    };
  }, [isFallbackExpanded]);

  const exitExpanded = useCallback(async () => {
    const doc = document as FullscreenDoc;
    setIsFallbackExpanded(false);
    const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement || null;
    if (fsEl && fsEl === containerRef.current) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignore fullscreen exit errors
      }
    }
  }, []);

  const enterExpanded = useCallback(async () => {
    const doc = document as FullscreenDoc;
    const el = containerRef.current as FullscreenEl | null;
    if (!el) return;

    // If the presentation deck itself is already in fullscreen, use seamless 100vw x 100vh overlay
    // so exiting video expand returns cleanly to Slide 4 without exiting presentation fullscreen.
    const currentFs = doc.fullscreenElement || doc.webkitFullscreenElement || null;
    if (currentFs && currentFs !== el) {
      setIsFallbackExpanded(true);
      return;
    }

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        window.setTimeout(() => {
          const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement || null;
          if (!activeFs) {
            setIsFallbackExpanded(true);
          }
        }, 140);
        return;
      }
      if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        window.setTimeout(() => {
          const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement || null;
          if (!activeFs) {
            setIsFallbackExpanded(true);
          }
        }, 140);
        return;
      }
    } catch {
      // Browser or iframe blocked Fullscreen API -> use 100vw x 100vh fallback below
    }

    // iOS Safari local <video> fallback
    const vid = videoRef.current as WebkitVideoEl | null;
    if (!embedUrl && vid?.webkitEnterFullscreen) {
      try {
        vid.webkitEnterFullscreen();
        return;
      } catch {
        // Fall through to CSS expanded mode
      }
    }

    setIsFallbackExpanded(true);
  }, [embedUrl]);

  const toggleVideoExpand = useCallback(() => {
    if (isExpanded) {
      void exitExpanded();
    } else {
      void enterExpanded();
    }
  }, [enterExpanded, exitExpanded, isExpanded]);

  const handleFileSelected = async (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('video/')) {
      setErrorMsg('يرجى اختيار ملف فيديو صالح بصيغة MP4 أو WebM أو MOV.');
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const objUrl = URL.createObjectURL(file);
    objectUrlRef.current = objUrl;
    setVideoSrc(objUrl);
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);

    try {
      await saveSlideVideo({blob: file, fileName: file.name});
    } catch {
      // Keep session URL active even if file is too large for IndexedDB
    }
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let normalized = urlInput.trim();
    if (!normalized) return;
    if (!/^https?:\/\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    }
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setErrorMsg('يرجى إدخال رابط موقع أو فيديو صالح.');
        return;
      }
      normalized = parsed.toString();
    } catch {
      setErrorMsg('يرجى إدخال رابط موقع أو فيديو صالح.');
      return;
    }

    setErrorMsg(null);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setVideoSrc(normalized);
    setShowUrlForm(false);
    setUrlInput('');
    setIsPlaying(false);
    try {
      await saveSlideVideo({url: normalized, fileName: normalized});
    } catch {
      // Ignore storage error
    }
  };

  const handleClearVideo = async () => {
    if (isExpanded) {
      await exitExpanded();
    }
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setVideoSrc(null);
    setErrorMsg(null);
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
    await clearSlideVideo();
  };

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {
        setErrorMsg('تعذر تشغيل الفيديو، تأكد من صلاحية الملف أو الرابط.');
      });
    } else {
      vid.pause();
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    if (!vid || !duration) return;
    const pct = Number(e.target.value);
    const targetTime = (pct / 100) * duration;
    vid.currentTime = targetTime;
    setProgress(pct);
    setCurrentTime(targetTime);
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec)) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      ref={containerRef}
      className={`video-stage-root overflow-hidden transition-colors duration-200 ${
        isFallbackExpanded
          ? 'fixed inset-0 w-screen h-dvh z-[9999] max-w-none rounded-none border-0 bg-black flex items-center justify-center'
          : isNativeFullscreen
            ? 'w-screen h-screen max-w-none rounded-none border-0 bg-black flex items-center justify-center'
            : fullBleed
              ? `relative w-full h-full max-w-none rounded-none border-0 flex items-center justify-center ${
                  embedUrl ? 'bg-[#F6F1E9]' : 'bg-black'
                } ${isDragging ? 'ring-2 ring-inset ring-[#A44756]' : ''}`
              : `liquid-glass glass-refract relative w-full max-w-4xl mx-auto rounded-3xl ${
                  isDragging ? 'ring-2 ring-[#A44756] dark:ring-[#DFBE78] scale-[1.01]' : ''
                }`
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void handleFileSelected(file);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFileSelected(file);
        }}
      />

      {videoSrc && embedUrl ? (
        <div
          className={`relative bg-[#F6F1E9] group ${
            isExpanded || fullBleed ? 'w-full h-full' : 'aspect-video w-full'
          }`}
        >
          <iframe
            ref={iframeRef}
            key="video-embed-iframe"
            src={embedUrl}
            title="عرض فيديو إحصائية البرنامج"
            className="w-full h-full border-0"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture; accelerometer; gyroscope; clipboard-write"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              // Subscribe to YouTube / Vimeo player state events once loaded
              const win = iframeRef.current?.contentWindow;
              if (!win) return;
              if (embedUrl.includes('youtube.com/embed/') || embedUrl.includes('youtube-nocookie.com/embed/')) {
                win.postMessage(JSON.stringify({event: 'listening', id: 1}), '*');
              } else if (embedUrl.includes('player.vimeo.com/video/')) {
                win.postMessage(JSON.stringify({method: 'addEventListener', value: 'finish'}), '*');
              }
            }}
          />

          {!isExpanded && (
            <div
              className={`absolute top-3 left-3 flex items-center gap-1.5 z-30 transition-opacity duration-200 ${
                fullBleed ? 'opacity-0 hover:opacity-100 focus-within:opacity-100' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="استبدال بملف فيديو"
                aria-label="استبدال بملف فيديو"
                className="w-9 h-9 rounded-xl liquid-glass-dock flex items-center justify-center text-[#3A2314] dark:text-stone-100 opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:scale-105 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4" />
              </button>

              {!fullBleed && (
                <button
                  type="button"
                  onClick={toggleVideoExpand}
                  title="تشغيل وتكبير العرض بملء الشاشة"
                  aria-label="تشغيل وتكبير العرض بملء الشاشة"
                  className="h-9 px-3 rounded-xl liquid-glass-dock flex items-center justify-center gap-1.5 text-[#3A2314] dark:text-stone-100 opacity-95 hover:opacity-100 hover:scale-105 transition-all cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4 text-[#A44756] dark:text-[#DFBE78]" />
                  <span className="text-xs font-medium">تكبير</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleClearVideo}
                title="إزالة الفيديو"
                aria-label="إزالة الفيديو"
                className="w-9 h-9 rounded-xl liquid-glass-dock flex items-center justify-center text-[#A44756] dark:text-rose-300 opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:scale-105 transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      ) : videoSrc ? (
        <div
          className={`relative bg-black flex items-center justify-center group ${
            isExpanded || fullBleed ? 'w-full h-full' : 'aspect-video w-full'
          }`}
        >
          <video
            key="video-local-element"
            ref={videoRef}
            src={videoSrc}
            className="w-full h-full object-contain"
            autoPlay={autoPlayOnMount}
            playsInline
            onClick={togglePlay}
            onPlay={() => {
              endedFiredRef.current = false;
              setIsPlaying(true);
            }}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              if (isExpanded) {
                void exitExpanded();
              }
              triggerEnded();
            }}
            onError={() =>
              setErrorMsg('تعذر تحميل مصدر الفيديو، تأكد من الرابط أو جرب اختيار ملف فيديو محلي.')
            }
            onLoadedMetadata={(e) => {
              const target = e.currentTarget;
              setErrorMsg(null);
              setDuration(target.duration || 0);
            }}
            onTimeUpdate={(e) => {
              const target = e.currentTarget;
              const curr = target.currentTime || 0;
              const dur = target.duration || 1;
              setCurrentTime(curr);
              setProgress((curr / dur) * 100);
            }}
          />

          {!isPlaying && !errorMsg && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="تشغيل الفيديو"
              className="absolute inset-0 m-auto w-20 h-20 rounded-full liquid-glass-dock flex items-center justify-center text-[#3A2314] dark:text-stone-50 hover:scale-105 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[#A44756]"
            >
              <Play className="w-8 h-8 fill-current mr-[-3px]" />
            </button>
          )}

          {/* Liquid glass playback bar */}
          <div
            className={`absolute bottom-3 inset-x-3 rounded-2xl liquid-glass-dock px-4 py-2.5 flex items-center gap-3 text-[#3A2314] dark:text-stone-100 transition-opacity duration-200 z-20 ${
              isPlaying ? 'opacity-90 md:opacity-0 md:group-hover:opacity-100' : 'opacity-100'
            }`}
            dir="ltr"
          >
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <span className="text-xs font-mono tabular-nums opacity-80 shrink-0">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <input
              type="range"
              min={0}
              max={100}
              step={0.1}
              value={progress}
              onChange={handleSeek}
              aria-label="تقديم وتأخير الفيديو"
              className="flex-1 h-1.5 accent-[#A44756] dark:accent-[#DFBE78] cursor-pointer"
            />

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {!isExpanded && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="تبديل ملف الفيديو"
                  aria-label="تبديل ملف الفيديو"
                  className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <Upload className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleClearVideo}
                  title="إزالة الفيديو"
                  aria-label="إزالة الفيديو"
                  className="p-2 rounded-xl hover:bg-[#A44756]/15 text-[#A44756] dark:text-rose-300 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleVideoExpand}
              aria-label={isExpanded ? 'تصغير الفيديو' : 'ملء الشاشة للفيديو'}
              title={isExpanded ? 'تصغير الفيديو (ESC)' : 'ملء الشاشة للفيديو'}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      ) : (
        <div className="aspect-video flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 rounded-2xl liquid-glass-subtle border border-[#A44756]/25 flex items-center justify-center text-[#A44756] dark:text-[#DFBE78] mb-5">
            <Film className="w-7 h-7 stroke-[1.5]" />
          </div>

          <p className="font-display text-xl md:text-2xl font-bold text-[#3A2314] dark:text-[#F4F1EA] mb-2">
            إضافة فيديو الإحصائية
          </p>
          <p className="text-sm text-[#4A3122]/85 dark:text-[#D4D0C5] max-w-md mb-6 leading-relaxed">
            اختر ملف الفيديو من جهازك أو أضف رابط يوتيوب ليُعرض مباشرة داخل الشريحة.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 rounded-xl bg-[#3A2314] text-[#FAF7F2] hover:bg-[#4A2E1B] dark:bg-[#DFBE78] dark:text-[#23150C] text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>اختيار ملف فيديو من الجهاز</span>
            </button>

            <button
              type="button"
              onClick={() => setShowUrlForm((v) => !v)}
              className="px-4 py-2.5 rounded-xl liquid-glass-subtle border border-[#A44756]/30 text-[#3A2314] dark:text-[#F4F1EA] text-sm font-medium hover:bg-[#A44756]/10 dark:hover:bg-white/10 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Link2 className="w-4 h-4 text-[#A44756] dark:text-[#DFBE78]" />
              <span>إضافة رابط يوتيوب أو فيديو</span>
            </button>
          </div>

          {showUrlForm && (
            <form
              onSubmit={handleUrlSubmit}
              className="mt-5 flex items-center gap-2 w-full max-w-md"
            >
              <input
                type="text"
                inputMode="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://youtu.be/... أو https://..."
                dir="ltr"
                className="flex-1 px-3.5 py-2 rounded-xl liquid-glass-subtle border border-[#A44756]/25 text-sm text-[#3A2314] dark:text-[#F4F1EA] placeholder:text-[#4A3122]/45 focus:outline-none focus:ring-2 focus:ring-[#A44756]/55"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A44756] text-white hover:bg-[#8E3A48] dark:bg-[#DFBE78] dark:text-[#23150C] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                حفظ
              </button>
            </form>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="px-5 py-2.5 text-xs text-[#7D2B39] dark:text-rose-200 bg-[#A44756]/10 border-t border-[#A44756]/20 text-center flex items-center justify-center gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={handleClearVideo}
            className="underline cursor-pointer"
          >
            إزالة
          </button>
        </div>
      )}
    </div>
  );
});
