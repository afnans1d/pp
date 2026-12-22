import React, {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import {CheckCircle2, Download, FileText, Layers, Loader2, Sparkles, X} from 'lucide-react';
import {PresenterCustomizations} from '../types/slides';
import {exportPresentationToPptx, PptxExportMode} from '../utils/exportPptx';

interface ExportModalProps {
  customizations: PresenterCustomizations;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({customizations, onClose}) => {
  const [mode, setMode] = useState<PptxExportMode>('editable');
  const [includeVideos, setIncludeVideos] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [doneFile, setDoneFile] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExporting) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, {capture: true});
    return () => window.removeEventListener('keydown', onKeyDown, {capture: true});
  }, [isExporting, onClose]);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setErrorMsg(null);
    setDoneFile(null);
    setProgress(2);
    setStatusText('جاري تجهيز العرض…');

    try {
      const result = await exportPresentationToPptx({
        customizations,
        includeVideos,
        mode,
        onProgress: (pct, label) => {
          setProgress(pct);
          setStatusText(label);
        },
      });
      setDoneFile(result.fileName);
    } catch {
      setErrorMsg('تعذر تجهيز الملف الآن، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSavePdf = () => {
    if (isExporting) return;
    onClose();
    window.setTimeout(() => {
      window.print();
    }, 220);
  };

  return (
    <motion.div
      dir="rtl"
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.22}}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExporting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#241710]/38 backdrop-blur-md"
    >
      <motion.div
        initial={{opacity: 0, scale: 0.94, y: 16}}
        animate={{opacity: 1, scale: 1, y: 0}}
        exit={{opacity: 0, scale: 0.95, y: 12}}
        transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-dialog-title"
        className="frosted-glass-panel relative w-full max-w-lg rounded-[2rem] p-7 sm:p-8 text-center text-[#3A2314]"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isExporting}
          aria-label="إغلاق"
          className="absolute top-5 left-5 w-9 h-9 rounded-full flex items-center justify-center text-[#3A2314]/65 hover:text-[#3A2314] hover:bg-black/5 transition-colors cursor-pointer disabled:opacity-40"
        >
          <X className="w-4.5 h-4.5" />
        </button>

        <div className="mx-auto mb-3.5 w-12 h-12 rounded-2xl flex items-center justify-center bg-[#A44756]/12 text-[#A44756]">
          {doneFile ? (
            <CheckCircle2 className="w-6 h-6" />
          ) : isExporting ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <Layers className="w-6 h-6" />
          )}
        </div>

        <h3
          id="export-dialog-title"
          className="font-display text-2xl sm:text-[1.65rem] font-bold text-[#3A2314]"
        >
          حفظ العرض التقديمي
        </h3>

        <p className="mt-2 font-editorial text-sm sm:text-[0.95rem] leading-relaxed text-[#4A3122]/90">
          ملف <span dir="ltr" className="font-ui font-medium text-[#3A2314]">PPTX</span> يعمل على PowerPoint و Keynote و Google Slides بأعلى جودة.
        </p>

        {!isExporting && !doneFile && (
          <div className="mt-5 space-y-2.5 text-right">
            <button
              type="button"
              onClick={() => setMode('editable')}
              className={`w-full rounded-2xl p-3.5 border transition-all text-right flex items-start gap-3 cursor-pointer ${
                mode === 'editable'
                  ? 'bg-white/75 border-[#A44756]/60 shadow-sm'
                  : 'bg-white/35 border-[#3A2314]/10 hover:bg-white/55'
              }`}
            >
              <span
                className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === 'editable'
                    ? 'bg-[#3A2314] text-[#FAF7F2]'
                    : 'bg-[#3A2314]/10 text-[#3A2314]'
                }`}
              >
                <Layers className="w-4 h-4" />
              </span>
              <span className="flex flex-col">
                <span className="font-display text-[0.98rem] font-bold text-[#3A2314]">
                  قابل للتعديل والتفكيك بالكامل
                </span>
                <span className="font-ui text-xs text-[#4A3122]/85 mt-0.5 leading-relaxed">
                  كل نص وشعار وزجاج ومعين وخط ومقطع عنصر مستقل يمكنك تحريكه وتعديله بحرية.
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode('visual')}
              className={`w-full rounded-2xl p-3.5 border transition-all text-right flex items-start gap-3 cursor-pointer ${
                mode === 'visual'
                  ? 'bg-white/75 border-[#A44756]/60 shadow-sm'
                  : 'bg-white/35 border-[#3A2314]/10 hover:bg-white/55'
              }`}
            >
              <span
                className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === 'visual'
                    ? 'bg-[#A44756] text-white'
                    : 'bg-[#A44756]/12 text-[#A44756]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="flex flex-col">
                <span className="font-display text-[0.98rem] font-bold text-[#3A2314]">
                  تطابق بصري ثابت (دقة عالية)
                </span>
                <span className="font-ui text-xs text-[#4A3122]/85 mt-0.5 leading-relaxed">
                  يحافظ على شكل خط ثمانية بدقة عالية حتى لو فُتح على جهاز لا يثبّت الخط.
                </span>
              </span>
            </button>

            <label className="pt-2 flex items-center justify-center gap-2.5 cursor-pointer select-none text-xs sm:text-sm font-ui text-[#3A2314]">
              <input
                type="checkbox"
                checked={includeVideos}
                onChange={(e) => setIncludeVideos(e.target.checked)}
                className="w-4 h-4 accent-[#A44756] rounded cursor-pointer"
              />
              <span>تضمين مقاطع الفيديو داخل الملف (تشغيل تلقائي بدون صوت)</span>
            </label>
          </div>
        )}

        {(isExporting || doneFile) && (
          <div className="my-6 text-right">
            <div className="flex items-center justify-between text-xs font-ui text-[#4A3122] mb-2">
              <span>{doneFile ? 'تم حفظ الملف بنجاح' : statusText}</span>
              <span className="tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full overflow-hidden bg-[#3A2314]/12">
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(270deg, #3A2314 0%, #A44756 100%)',
                }}
              />
            </div>
            {doneFile && (
              <p className="mt-2.5 text-xs text-center text-[#A44756] font-ui leading-relaxed">
                {mode === 'editable'
                  ? 'افتح الملف في PowerPoint أو Keynote وستجد جميع العناصر منفصلة وقابلة للتحريك والتعديل.'
                  : 'يمكنك الآن فتح الملف مباشرة عبر PowerPoint أو Keynote بأعلى دقة.'}
              </p>
            )}
          </div>
        )}

        {errorMsg && (
          <p className="my-4 text-xs font-ui text-[#A44756] bg-[#A44756]/10 rounded-xl py-2 px-3">
            {errorMsg}
          </p>
        )}

        <div className="mt-5 flex items-center justify-center gap-2.5">
          {!doneFile ? (
            <button
              type="button"
              onClick={handleExport}
              disabled={isExporting}
              className="flex-1 py-2.5 px-5 rounded-xl bg-[#3A2314] hover:bg-[#4A2E1B] text-[#FAF7F2] text-sm font-ui font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-wait"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري التصدير…</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>حفظ بصيغة PPTX</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleExport}
              className="flex-1 py-2.5 px-5 rounded-xl bg-[#A44756] hover:bg-[#8E3A48] text-white text-sm font-ui font-medium transition-colors cursor-pointer"
            >
              تنزيل مرة أخرى
            </button>
          )}

          {!isExporting && (
            <button
              type="button"
              onClick={handleSavePdf}
              title="حفظ العرض كملف PDF"
              className="py-2.5 px-3.5 rounded-xl liquid-glass-subtle border border-[#A44756]/25 text-[#3A2314] text-xs font-ui font-medium hover:bg-[#A44756]/10 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-[#A44756]" />
              <span>PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="py-2.5 px-4 rounded-xl liquid-glass-subtle border border-[#3A2314]/15 text-[#3A2314] text-sm font-ui font-medium hover:bg-black/5 transition-colors cursor-pointer disabled:opacity-45 shrink-0"
          >
            إغلاق
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
