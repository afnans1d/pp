import React from 'react';
import {X} from 'lucide-react';
import {SLIDES} from '../types/slides';

interface OverviewGridProps {
  currentIndex: number;
  onSelectSlide: (index: number) => void;
  onClose: () => void;
}

export const OverviewGrid: React.FC<OverviewGridProps> = ({
  currentIndex,
  onSelectSlide,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/35 dark:bg-black/65 backdrop-blur-xl flex items-center justify-center p-6 md:p-10"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="شبكة عرض الشرائح"
    >
      <div
        className="liquid-glass w-full max-w-6xl max-h-[88vh] rounded-[2rem] p-6 md:p-8 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-5 border-b border-stone-900/10 dark:border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-stone-50">
              شرائح العرض التقديمي
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              اختر أي شريحة للانتقال المباشر
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق شبكة الشرائح"
            className="w-10 h-10 rounded-full liquid-glass-subtle flex items-center justify-center text-stone-700 dark:text-stone-200 hover:scale-105 transition-transform cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 overflow-y-auto p-1">
          {SLIDES.map((slide, idx) => {
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => {
                  onSelectSlide(idx);
                  onClose();
                }}
                className={`text-right rounded-2xl p-5 flex flex-col justify-between min-h-[156px] transition-all duration-200 cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-900 text-stone-50 dark:bg-amber-400 dark:text-stone-950 shadow-lg scale-[1.01]'
                    : 'liquid-glass-subtle text-stone-900 dark:text-stone-100 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between text-xs opacity-70">
                  <span>الشريحة {slide.arabicNumber}</span>
                  <span>{slide.navLabel}</span>
                </div>

                <div className="mt-4">
                  <p className="font-display text-base font-bold leading-snug line-clamp-3">
                    {slide.title}
                  </p>
                  {slide.subtitle && (
                    <p className="mt-1.5 text-xs opacity-80 line-clamp-1">
                      {slide.subtitle}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
