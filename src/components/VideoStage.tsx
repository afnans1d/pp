import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Film,
  Link2,
  Maximize2,
  Pause,
  Play,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {clearSlideVideo, loadSlideVideo, saveSlideVideo} from '../utils/storage';

function resolveEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube: youtu.be/<id>
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id) return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
    }

    // YouTube: youtube.com/watch?v=<id>, /shorts/<id>, /embed/<id>, /live/<id>
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}?rel=0&modestbranding=1`;

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
        return `https://www.youtube.com/embed/${parts[1]}?rel=0&modestbranding=1`;
      }
    }

    // Vimeo
    if (host === 'vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }

    // Google Drive share link
    if (host === 'drive.google.com') {
      const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (match?.[1]) {
        return `https://drive.google.com/file/d/${match[1]}/preview`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const VideoStage: React.FC = () => {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const embedUrl = useMemo(() => {
    if (!videoSrc || videoSrc.startsWith('blob:')) return null;
    return resolveEmbedUrl(videoSrc);
  }, [videoSrc]);

  useEffect(() => {
    let active = true;
    loadSlideVideo().then((record) => {
      if (!active || !record) return;
      if (record.blob) {
        const objUrl = URL.createObjectURL(record.blob);
        objectUrlRef.current = objUrl;
        setVideoSrc(objUrl);
        setFileName(record.fileName);
      } else if (record.url) {
        setVideoSrc(record.url);
        setFileName(record.fileName);
      }
    });

    return () => {
      active = false;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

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
    setFileName(file.name);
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
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setErrorMsg(null);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setVideoSrc(trimmed);
    setFileName(trimmed);
    setShowUrlForm(false);
    setUrlInput('');
    setIsPlaying(false);
    try {
      await saveSlideVideo({url: trimmed, fileName: trimmed});
    } catch {
      // Ignore storage error
    }
  };

  const handleClearVideo = async () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setVideoSrc(null);
    setFileName('');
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

  const handleVideoFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement === el) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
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
      className={`liquid-glass glass-refract relative w-full max-w-4xl mx-auto rounded-3xl overflow-hidden transition-all duration-200 ${
        isDragging ? 'ring-2 ring-emerald-700 dark:ring-amber-400 scale-[1.01]' : ''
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
        <div className="relative aspect-video bg-black group">
          <iframe
            src={embedUrl}
            title="عرض فيديو إحصائية البرنامج"
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />

          <div className="absolute top-3 left-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="استبدال بملف فيديو"
              aria-label="استبدال بملف فيديو"
              className="w-9 h-9 rounded-xl liquid-glass-dock flex items-center justify-center text-stone-900 dark:text-stone-100 hover:scale-105 transition-transform cursor-pointer"
            >
              <Upload className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleVideoFullscreen}
              title="ملء الشاشة"
              aria-label="ملء الشاشة"
              className="w-9 h-9 rounded-xl liquid-glass-dock flex items-center justify-center text-stone-900 dark:text-stone-100 hover:scale-105 transition-transform cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleClearVideo}
              title="إزالة الفيديو"
              aria-label="إزالة الفيديو"
              className="w-9 h-9 rounded-xl liquid-glass-dock flex items-center justify-center text-red-700 dark:text-red-300 hover:scale-105 transition-transform cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : videoSrc ? (
        <div className="relative aspect-video bg-black/95 flex items-center justify-center group">
          <video
            ref={videoRef}
            src={videoSrc}
            className="w-full h-full object-contain"
            playsInline
            onClick={togglePlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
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
              className="absolute inset-0 m-auto w-20 h-20 rounded-full liquid-glass-dock flex items-center justify-center text-stone-900 dark:text-stone-50 hover:scale-105 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <Play className="w-8 h-8 fill-current mr-[-3px]" />
            </button>
          )}

          {/* Liquid glass playback bar (hover-only while playing) */}
          <div
            className={`absolute bottom-3 inset-x-3 rounded-2xl liquid-glass-dock px-4 py-2.5 flex items-center gap-3 text-stone-900 dark:text-stone-100 transition-opacity duration-200 ${
              isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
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
              className="flex-1 h-1.5 accent-emerald-800 dark:accent-amber-400 cursor-pointer"
            />

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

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
              className="p-2 rounded-xl hover:bg-red-500/15 text-red-700 dark:text-red-300 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleVideoFullscreen}
              aria-label="ملء الشاشة للفيديو"
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="aspect-video flex flex-col items-center justify-center p-8 text-center">
          <div className="w-16 h-16 rounded-2xl liquid-glass-subtle flex items-center justify-center text-emerald-900 dark:text-amber-300 mb-5">
            <Film className="w-7 h-7 stroke-[1.5]" />
          </div>

          <p className="font-display text-xl md:text-2xl font-medium text-stone-900 dark:text-stone-100 mb-2">
            إضافة فيديو الإحصائية
          </p>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mb-6 leading-relaxed">
            اختر ملف الفيديو من جهازك أو أضف رابط يوتيوب ليُعرض مباشرة داخل الشريحة.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 rounded-xl bg-emerald-900 text-stone-50 dark:bg-amber-400 dark:text-stone-950 text-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>اختيار ملف فيديو من الجهاز</span>
            </button>

            <button
              type="button"
              onClick={() => setShowUrlForm((v) => !v)}
              className="px-4 py-2.5 rounded-xl liquid-glass-subtle text-stone-800 dark:text-stone-200 text-sm font-medium hover:bg-white/70 dark:hover:bg-white/10 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Link2 className="w-4 h-4" />
              <span>إضافة رابط يوتيوب أو فيديو</span>
            </button>
          </div>

          {showUrlForm && (
            <form
              onSubmit={handleUrlSubmit}
              className="mt-5 flex items-center gap-2 w-full max-w-md"
            >
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://youtu.be/..."
                dir="ltr"
                className="flex-1 px-3.5 py-2 rounded-xl liquid-glass-subtle text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-900 text-white dark:bg-amber-400 dark:text-stone-950 text-sm font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                حفظ
              </button>
            </form>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="px-5 py-2.5 text-xs text-red-800 dark:text-red-200 bg-red-500/10 border-t border-red-500/20 text-center flex items-center justify-center gap-3">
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
};
