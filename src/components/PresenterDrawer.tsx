import React, {useRef, useState} from 'react';
import {RotateCcw, Trash2, Upload, X} from 'lucide-react';
import {
  ArrowDirectionMode,
  DEFAULT_CUSTOMIZATIONS,
  PresenterCustomizations,
} from '../types/slides';

interface PresenterDrawerProps {
  arrowMode: ArrowDirectionMode;
  onChangeArrowMode: (mode: ArrowDirectionMode) => void;
  customizations: PresenterCustomizations;
  onSaveCustomizations: (next: PresenterCustomizations) => void;
  onClose: () => void;
}

export const PresenterDrawer: React.FC<PresenterDrawerProps> = ({
  arrowMode,
  onChangeArrowMode,
  customizations,
  onSaveCustomizations,
  onClose,
}) => {
  const [vision, setVision] = useState(customizations.visionText);
  const [mission, setMission] = useState(customizations.missionText);
  const [teachersText, setTeachersText] = useState(
    customizations.teacherNames.join('\n'),
  );
  const [segmentsText, setSegmentsText] = useState(
    customizations.ceremonySegments.join('\n'),
  );
  const [emblemUrl, setEmblemUrl] = useState<string | null>(
    customizations.customEmblemUrl,
  );
  const emblemInputRef = useRef<HTMLInputElement | null>(null);

  const handleEmblemUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEmblemUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApply = () => {
    onSaveCustomizations({
      visionText: vision.trim(),
      missionText: mission.trim(),
      teacherNames: teachersText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      ceremonySegments: segmentsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      customEmblemUrl: emblemUrl,
    });
    onClose();
  };

  const handleReset = () => {
    setVision('');
    setMission('');
    setTeachersText('');
    setSegmentsText('');
    setEmblemUrl(null);
    onSaveCustomizations(DEFAULT_CUSTOMIZATIONS);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/35 dark:bg-black/65 backdrop-blur-xl flex items-center justify-center p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات العرض التقديمي"
    >
      <div
        className="liquid-glass w-full max-w-2xl max-h-[88vh] rounded-[2rem] p-6 md:p-8 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-stone-900/10 dark:border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
              إعدادات العرض والتخصيص
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              ضبط اتجاه الأسهم وإضافة تفاصيل اختيارية للشرائح
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="w-10 h-10 rounded-full liquid-glass-subtle flex items-center justify-center text-stone-700 dark:text-stone-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6 overflow-y-auto pl-1">
          {/* Arrow key direction */}
          <div>
            <label className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-2.5">
              اتجاه الأسهم في لوحة المفاتيح
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeArrowMode('rtl-left-next')}
                className={`px-4 py-3 rounded-xl text-sm text-right transition-all cursor-pointer ${
                  arrowMode === 'rtl-left-next'
                    ? 'bg-emerald-900 text-white dark:bg-amber-400 dark:text-stone-950 font-medium'
                    : 'liquid-glass-subtle text-stone-700 dark:text-stone-300'
                }`}
              >
                السهم الأيسر (←) للشريحة التالية
              </button>
              <button
                type="button"
                onClick={() => onChangeArrowMode('ltr-right-next')}
                className={`px-4 py-3 rounded-xl text-sm text-right transition-all cursor-pointer ${
                  arrowMode === 'ltr-right-next'
                    ? 'bg-emerald-900 text-white dark:bg-amber-400 dark:text-stone-950 font-medium'
                    : 'liquid-glass-subtle text-stone-700 dark:text-stone-300'
                }`}
              >
                السهم الأيمن (→) للشريحة التالية
              </button>
            </div>
          </div>

          {/* Optional Emblem */}
          <div>
            <label className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-2">
              شعار إضافي للبرنامج (اختياري)
            </label>
            <input
              ref={emblemInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleEmblemUpload(file);
              }}
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => emblemInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl liquid-glass-subtle text-sm text-stone-800 dark:text-stone-100 flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>رفع صورة الشعار</span>
              </button>
              {emblemUrl && (
                <>
                  <img
                    src={emblemUrl}
                    alt="معاينة الشعار"
                    className="h-10 w-auto rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setEmblemUrl(null)}
                    aria-label="إزالة الشعار"
                    className="p-2 rounded-lg text-red-700 dark:text-red-300 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Slide 3 Vision & Mission optional text */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-2">
                نص الرؤية — الشريحة ٣ (اختياري)
              </label>
              <textarea
                rows={3}
                value={vision}
                onChange={(e) => setVision(e.target.value)}
                placeholder="اتركه فارغاً للحفاظ على التصميم الموجز"
                className="w-full rounded-xl liquid-glass-subtle px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-2">
                نص الرسالة — الشريحة ٣ (اختياري)
              </label>
              <textarea
                rows={3}
                value={mission}
                onChange={(e) => setMission(e.target.value)}
                placeholder="اتركه فارغاً للحفاظ على التصميم الموجز"
                className="w-full rounded-xl liquid-glass-subtle px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>
          </div>

          {/* Slide 7 Teachers optional list */}
          <div>
            <label className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-2">
              أسماء المعلمات المكرمات — الشريحة ٧ (سطر لكل اسم، اختياري)
            </label>
            <textarea
              rows={3}
              value={teachersText}
              onChange={(e) => setTeachersText(e.target.value)}
              placeholder="مثال: أ. فلانة بنت فلان"
              className="w-full rounded-xl liquid-glass-subtle px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </div>

          {/* Slide 9 Ceremony Segments optional list */}
          <div>
            <label className="block text-sm font-medium text-stone-800 dark:text-stone-200 mb-2">
              تفاصيل فقرات التكريم — الشريحة ٩ (سطر لكل فقرة، اختياري)
            </label>
            <textarea
              rows={3}
              value={segmentsText}
              onChange={(e) => setSegmentsText(e.target.value)}
              placeholder="اتركه فارغاً لعرض العنوان الرسمي فقط"
              className="w-full rounded-xl liquid-glass-subtle px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-stone-900/10 dark:border-white/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-xl text-xs text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الافتراضي</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl liquid-glass-subtle text-sm text-stone-700 dark:text-stone-200 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2 rounded-xl bg-emerald-900 text-white dark:bg-amber-400 dark:text-stone-950 text-sm font-medium cursor-pointer"
            >
              حفظ التغييرات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
