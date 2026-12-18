import React, {useState} from 'react';
import {motion} from 'motion/react';
import {PresenterCustomizations, SlideDefinition} from '../types/slides';
import {VideoStage} from './VideoStage';
import {MomentsReel} from './MomentsReel';

const PAINTING_CREAM_SWIRL = '/assets/aistudio/_____________________51ee0395.png';
const PAINTING_BOTANICAL = '/assets/aistudio/__________________________bbdb3d4c.png';
const PAINTING_BEIGE_SWIRL = '/assets/aistudio/________________________fd7edb21.png';
const PAINTING_HORIZON_MIST = '/assets/aistudio/__________________________8e89b519.png';
const PAINTING_VALLEY_LAKE = '/assets/aistudio/____________________________97732eeb.png';
const PAINTING_SHORE_FOAM = '/assets/aistudio/________________________d10792a2.png';
const MIRATH_LOGO_SRC = '/assets/aistudio/Elegant_Arabic_Calligraphy_Logo_430a490b.png';

interface SlideVisualTheme {
  bg: string;
  headingColor: string;
  accentColor: string;
  bodyColor: string;
  ruleColor: string;
}

const LOGO_INK_PRIMARY = '#3A2314'; // Deep espresso brown from Mirath calligraphy & book
const LOGO_INK_ROSE = '#A44756';    // Warm dusty rose-coral ("لحمي") from Mirath feather & diamond accents
const LOGO_INK_BODY = '#4A3122';    // Warm dark brown for body copy
const LOGO_RULE_ROSE = 'rgba(164, 71, 86, 0.36)';

const SLIDE_THEMES: Record<number, SlideVisualTheme> = {
  // Valley lake & sage pines
  1: {
    bg: PAINTING_VALLEY_LAKE,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Luminous cream swirl
  2: {
    bg: PAINTING_CREAM_SWIRL,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Horizon sea-sage mist
  3: {
    bg: PAINTING_HORIZON_MIST,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Warm sand beige swirl
  4: {
    bg: PAINTING_BEIGE_SWIRL,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Sage branches & buttercream blossoms
  5: {
    bg: PAINTING_BOTANICAL,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Sage branches & buttercream blossoms
  6: {
    bg: PAINTING_BOTANICAL,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Coastal sage shore & foam
  7: {
    bg: PAINTING_SHORE_FOAM,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Warm beige swirl for sequential moments reel
  8: {
    bg: PAINTING_BEIGE_SWIRL,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Valley lake & sage pines
  9: {
    bg: PAINTING_VALLEY_LAKE,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Horizon sea-sage mist
  10: {
    bg: PAINTING_HORIZON_MIST,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
  // Cream swirl for Anan closing letter
  11: {
    bg: PAINTING_CREAM_SWIRL,
    headingColor: LOGO_INK_PRIMARY,
    accentColor: LOGO_INK_ROSE,
    bodyColor: LOGO_INK_BODY,
    ruleColor: LOGO_RULE_ROSE,
  },
};

interface SlideRendererProps {
  slide: SlideDefinition;
  customizations: PresenterCustomizations;
  isPrintMode?: boolean;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface SlideStageShellProps {
  children: React.ReactNode;
  panelClassName?: string;
  slideId: number;
  theme: SlideVisualTheme;
  arabicNumber: string;
  customEmblemUrl: string | null;
  isPrintMode: boolean;
}

const SlideStageShell: React.FC<SlideStageShellProps> = ({
  children,
  panelClassName = 'w-[82%] h-[76%]',
  slideId,
  theme,
  arabicNumber,
  customEmblemUrl,
  isPrintMode,
}) => {
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (isPrintMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty('--pointer-x', `${x}%`);
    e.currentTarget.style.setProperty('--pointer-y', `${y}%`);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative w-full h-full overflow-hidden flex items-center justify-center"
    >
      {/* Full-bleed Impasto Painting Background with gentle zoom settle */}
      <motion.img
        src={theme.bg}
        alt=""
        referrerPolicy="no-referrer"
        initial={isPrintMode ? false : {scale: 1.07, opacity: 0.85}}
        animate={{scale: 1, opacity: 1}}
        transition={{duration: 1.05, ease: EASE_OUT_EXPO}}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
      />

      <div
        className="absolute inset-0 bg-black/0 dark:bg-black/35 transition-colors duration-300 pointer-events-none"
        aria-hidden="true"
      />

      {customEmblemUrl && (
        <img
          src={customEmblemUrl}
          alt="شعار"
          referrerPolicy="no-referrer"
          className="absolute top-6 left-7 z-20 h-10 w-auto object-contain"
        />
      )}

      <span
        style={{color: theme.accentColor}}
        className="absolute bottom-5 left-7 z-20 text-xs font-ui opacity-75 select-none dark:!text-[#F4F1EA]/75"
      >
        {arabicNumber}
      </span>

      {/* Frosted Blurred Glass Rectangle (opacity-only wrapper preserves native backdrop-filter in all browsers) */}
      <motion.div
        initial={isPrintMode ? false : {opacity: 0}}
        animate={{opacity: 1}}
        transition={{duration: 0.55, delay: 0.04, ease: EASE_OUT_EXPO}}
        className={`frosted-glass-panel relative z-10 rounded-[2rem] flex flex-col justify-center ${panelClassName}`}
      >
        <div
          className="glass-refract absolute inset-0 rounded-[2rem] pointer-events-none"
          aria-hidden="true"
        />
        {slideId !== 1 && (
          <motion.img
            src={MIRATH_LOGO_SRC}
            alt="شعار برنامج ميراث"
            referrerPolicy="no-referrer"
            initial={isPrintMode ? false : {opacity: 0, scale: 0.94}}
            animate={{opacity: 0.92, scale: 1}}
            transition={{duration: 0.5, delay: 0.12, ease: EASE_OUT_EXPO}}
            className="absolute top-5 right-6 sm:top-6 sm:right-7 z-20 h-9 sm:h-11 w-auto object-contain pointer-events-none select-none"
          />
        )}
        <div
          className="video-stage-inner relative z-10 w-full h-full flex flex-col items-center"
          style={{justifyContent: 'inherit'}}
        >
          {children}
        </div>
      </motion.div>
    </div>
  );
};

export const SlideRenderer: React.FC<SlideRendererProps> = React.memo(({
  slide,
  customizations,
  isPrintMode = false,
}) => {
  const [activeTeacherIdx, setActiveTeacherIdx] = useState<number | null>(null);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState<number | null>(null);

  const theme = SLIDE_THEMES[slide.id] || SLIDE_THEMES[1];

  const shellProps = {
    slideId: slide.id,
    theme,
    arabicNumber: slide.arabicNumber,
    customEmblemUrl: customizations.customEmblemUrl,
    isPrintMode,
  };

  /* Kinetic text reveal (blur-to-sharp + upward glide) */
  const textMotion = (delay = 0.14, y = 26) =>
    isPrintMode
      ? {}
      : {
          initial: {opacity: 0, y, filter: 'blur(8px)'},
          animate: {opacity: 1, y: 0, filter: 'blur(0px)'},
          transition: {duration: 0.72, delay, ease: EASE_OUT_EXPO},
        };

  /* Kinetic hairline draw */
  const lineMotion = (delay = 0.24) =>
    isPrintMode
      ? {}
      : {
          initial: {scaleX: 0, opacity: 0},
          animate: {scaleX: 1, opacity: 1},
          transition: {duration: 0.65, delay, ease: EASE_OUT_EXPO},
        };

  switch (slide.id) {
    /* =====================================================================
       ١- برنامج ميراث لحفظ السنة النبوية والمتون العلمية
       - الفصل الأول لعام ١٤٤٨ هـ
       ===================================================================== */
    case 1:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[82%] h-[78%] px-10 md:px-16 py-10 text-center items-center">
          <motion.img
            src={MIRATH_LOGO_SRC}
            alt="شعار برنامج ميراث"
            referrerPolicy="no-referrer"
            initial={isPrintMode ? false : {opacity: 0, y: 16, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            transition={{duration: 0.65, delay: 0.1, ease: EASE_OUT_EXPO}}
            className="h-24 sm:h-28 lg:h-32 w-auto object-contain mb-5 select-none pointer-events-none"
          />

          <motion.h1
            {...textMotion(0.22, 26)}
            style={{color: theme.headingColor}}
            className="font-display text-3xl sm:text-4xl lg:text-5xl xl:text-[3.2rem] font-bold leading-[1.4] max-w-4xl text-balance dark:!text-[#F4F1EA]"
          >
            برنامج ميراث لحفظ السنة النبوية والمتون العلمية
          </motion.h1>

          <motion.div
            {...lineMotion(0.34)}
            style={{backgroundColor: theme.ruleColor}}
            className="my-5 h-px w-28 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />

          <motion.p
            {...textMotion(0.4, 20)}
            style={{color: theme.accentColor}}
            className="font-editorial text-xl sm:text-2xl lg:text-[1.8rem] font-medium dark:!text-[#DFBE78]"
          >
            - الفصل الأول لعام ١٤٤٨ هـ
          </motion.p>
        </SlideStageShell>
      );

    /* =====================================================================
       ٢- ( نور على نور)
       ===================================================================== */
    case 2:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[78%] h-[70%] px-10 md:px-16 py-12 text-center items-center">
          <motion.div
            {...textMotion(0.12, 16)}
            style={{borderColor: theme.accentColor}}
            className="w-2.5 h-2.5 rotate-45 border opacity-65 mb-8 dark:!border-[#DFBE78]/70"
            aria-hidden="true"
          />

          <motion.h2
            {...textMotion(0.2, 30)}
            style={{color: theme.headingColor}}
            className="font-display text-5xl sm:text-6xl lg:text-[4.5rem] font-bold text-balance dark:!text-[#F4F1EA]"
          >
            ( نور على نور)
          </motion.h2>

          <motion.div
            {...lineMotion(0.34)}
            style={{backgroundColor: theme.ruleColor}}
            className="mt-8 h-px w-32 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />
        </SlideStageShell>
      );

    /* =====================================================================
       ٣- رؤية ورسالة
       ===================================================================== */
    case 3:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[82%] h-[74%] px-10 md:px-16 py-12 text-center items-center">
          <motion.h2
            {...textMotion(0.16, 28)}
            style={{color: theme.headingColor}}
            className="font-display text-5xl sm:text-6xl lg:text-[4.25rem] font-bold text-balance dark:!text-[#F4F1EA]"
          >
            رؤية ورسالة
          </motion.h2>

          <motion.div
            {...lineMotion(0.28)}
            style={{backgroundColor: theme.ruleColor}}
            className="mt-7 h-px w-32 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />

          {(customizations.visionText || customizations.missionText) && (
            <motion.div
              {...textMotion(0.36, 20)}
              className="mt-9 grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-4xl text-center"
            >
              <div className="rounded-2xl p-6 bg-white/25 dark:bg-black/20 border border-white/40 dark:border-white/15">
                <h3
                  style={{color: theme.accentColor}}
                  className="font-display text-2xl font-bold mb-2 dark:!text-[#DFBE78]"
                >
                  الرؤية
                </h3>
                <p
                  style={{color: theme.bodyColor}}
                  className="font-editorial text-lg leading-relaxed dark:!text-[#F4F1EA]"
                >
                  {customizations.visionText || '—'}
                </p>
              </div>
              <div className="rounded-2xl p-6 bg-white/25 dark:bg-black/20 border border-white/40 dark:border-white/15">
                <h3
                  style={{color: theme.accentColor}}
                  className="font-display text-2xl font-bold mb-2 dark:!text-[#DFBE78]"
                >
                  الرسالة
                </h3>
                <p
                  style={{color: theme.bodyColor}}
                  className="font-editorial text-lg leading-relaxed dark:!text-[#F4F1EA]"
                >
                  {customizations.missionText || '—'}
                </p>
              </div>
            </motion.div>
          )}
        </SlideStageShell>
      );

    /* =====================================================================
       ٤- عرض فيديو إحصائية البرنامج
       ===================================================================== */
    case 4:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[86%] h-[84%] px-8 md:px-12 py-6 items-center">
          <motion.h2
            {...textMotion(0.14, 22)}
            style={{color: theme.headingColor}}
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold mb-4 text-center text-balance dark:!text-[#F4F1EA]"
          >
            عرض فيديو إحصائية البرنامج
          </motion.h2>

          <motion.div {...textMotion(0.24, 18)} className="video-motion-host w-full max-w-[74%]">
            <VideoStage />
          </motion.div>
        </SlideStageShell>
      );

    /* =====================================================================
       ٥- رحيق المتون
       ===================================================================== */
    case 5:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[78%] h-[70%] px-10 md:px-16 py-12 text-center items-center">
          <motion.div
            {...lineMotion(0.16)}
            style={{backgroundColor: theme.ruleColor}}
            className="w-12 h-px mb-8 dark:!bg-[#DFBE78]/50"
            aria-hidden="true"
          />

          <motion.h2
            {...textMotion(0.22, 30)}
            style={{color: theme.headingColor}}
            className="font-display text-5xl sm:text-6xl lg:text-[4.6rem] font-bold text-balance dark:!text-[#F4F1EA]"
          >
            رحيق المتون
          </motion.h2>

          <motion.div
            {...lineMotion(0.34)}
            style={{backgroundColor: theme.ruleColor}}
            className="mt-8 h-px w-32 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />
        </SlideStageShell>
      );

    /* =====================================================================
       ٦- رسالة غرس
       " صدى التجارب"
       ===================================================================== */
    case 6:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[80%] h-[72%] px-10 md:px-16 py-12 text-center items-center">
          <motion.h2
            {...textMotion(0.16, 28)}
            style={{color: theme.headingColor}}
            className="font-display text-5xl sm:text-6xl lg:text-[4rem] font-bold text-balance dark:!text-[#F4F1EA]"
          >
            رسالة غرس
          </motion.h2>

          <motion.div
            {...lineMotion(0.28)}
            style={{backgroundColor: theme.ruleColor}}
            className="my-7 h-px w-28 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />

          <motion.blockquote
            {...textMotion(0.36, 22)}
            style={{color: theme.accentColor}}
            className="font-editorial text-3xl sm:text-4xl lg:text-[2.65rem] font-medium dark:!text-[#DFBE78]"
          >
            " صدى التجارب"
          </motion.blockquote>
        </SlideStageShell>
      );

    /* =====================================================================
       ٧- حصاد الغراس
       تكريم المعلمات …
       ===================================================================== */
    case 7:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[82%] h-[74%] px-10 md:px-16 py-12 text-center items-center">
          <motion.h2
            {...textMotion(0.16, 28)}
            style={{color: theme.headingColor}}
            className="font-display text-5xl sm:text-6xl lg:text-[4.25rem] font-bold text-balance dark:!text-[#F4F1EA]"
          >
            حصاد الغراس
          </motion.h2>

          <motion.div
            {...lineMotion(0.28)}
            style={{backgroundColor: theme.ruleColor}}
            className="my-7 h-px w-28 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />

          <motion.p
            {...textMotion(0.36, 22)}
            style={{color: theme.accentColor}}
            className="font-editorial text-3xl sm:text-4xl lg:text-[2.65rem] font-medium dark:!text-[#DFBE78]"
          >
            تكريم المعلمات …
          </motion.p>

          {customizations.teacherNames.length > 0 && (
            <motion.div
              {...textMotion(0.44, 18)}
              className="mt-8 w-full max-w-3xl grid grid-cols-2 sm:grid-cols-3 gap-3"
            >
              {customizations.teacherNames.map((name, idx) => (
                <button
                  key={`${name}-${idx}`}
                  type="button"
                  onClick={() =>
                    setActiveTeacherIdx(activeTeacherIdx === idx ? null : idx)
                  }
                  style={
                    activeTeacherIdx === idx
                      ? {backgroundColor: theme.headingColor, color: '#FFFFFF'}
                      : {color: theme.bodyColor}
                  }
                  className={`px-4 py-2.5 rounded-xl font-editorial text-lg transition-all cursor-pointer ${
                    activeTeacherIdx === idx
                      ? 'font-bold shadow-sm'
                      : 'bg-white/30 dark:bg-black/25 dark:!text-[#F4F1EA] border border-white/40 dark:border-white/15'
                  }`}
                >
                  {name}
                </button>
              ))}
            </motion.div>
          )}
        </SlideStageShell>
      );

    /* =====================================================================
       ٨- لقطات من أجواء البرنامج (عرض موشن تلقائي للمقاطع والصورة بالتتابع)
       ===================================================================== */
    case 8:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[90%] h-[86%] overflow-hidden items-center justify-center">
          <MomentsReel
            title={slide.title}
            headingColor={theme.headingColor}
            accentColor={theme.accentColor}
            ruleColor={theme.ruleColor}
            isPrintMode={isPrintMode}
          />
        </SlideStageShell>
      );

    /* =====================================================================
       ٩- تكريم شركة علي المنيف وإخوانه
       ===================================================================== */
    case 9:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[82%] h-[72%] px-10 md:px-16 py-12 text-center items-center">
          <motion.div
            {...textMotion(0.12, 16)}
            style={{borderColor: theme.accentColor}}
            className="w-2.5 h-2.5 rotate-45 border opacity-65 mb-8 dark:!border-[#DFBE78]/70"
            aria-hidden="true"
          />

          <motion.h2
            {...textMotion(0.2, 28)}
            style={{color: theme.headingColor}}
            className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.4] max-w-3xl text-balance dark:!text-[#F4F1EA]"
          >
            تكريم شركة علي المنيف وإخوانه
          </motion.h2>

          <motion.div
            {...lineMotion(0.34)}
            style={{backgroundColor: theme.ruleColor}}
            className="mt-8 h-px w-32 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />
        </SlideStageShell>
      );

    /* =====================================================================
       ١٠- فقرات التكريم
       ===================================================================== */
    case 10:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[80%] h-[72%] px-10 md:px-16 py-12 text-center items-center">
          <motion.h2
            {...textMotion(0.16, 28)}
            style={{color: theme.headingColor}}
            className="font-display text-5xl sm:text-6xl lg:text-[4.25rem] font-bold text-balance dark:!text-[#F4F1EA]"
          >
            فقرات التكريم
          </motion.h2>

          <motion.div
            {...lineMotion(0.28)}
            style={{backgroundColor: theme.ruleColor}}
            className="mt-7 h-px w-32 dark:!bg-[#F4F1EA]/25"
            aria-hidden="true"
          />

          {customizations.ceremonySegments.length > 0 && (
            <motion.div
              {...textMotion(0.36, 18)}
              className="mt-8 w-full max-w-2xl space-y-2.5 text-center"
            >
              {customizations.ceremonySegments.map((seg, idx) => (
                <button
                  key={`${seg}-${idx}`}
                  type="button"
                  onClick={() =>
                    setActiveSegmentIdx(activeSegmentIdx === idx ? null : idx)
                  }
                  style={
                    activeSegmentIdx === idx
                      ? {backgroundColor: theme.headingColor, color: '#FFFFFF'}
                      : {color: theme.bodyColor}
                  }
                  className={`w-full px-6 py-3 rounded-xl font-editorial text-lg transition-all cursor-pointer ${
                    activeSegmentIdx === idx
                      ? ''
                      : 'bg-white/30 dark:bg-black/25 dark:!text-[#F4F1EA] border border-white/40 dark:border-white/15'
                  }`}
                >
                  <span>{seg}</span>
                </button>
              ))}
            </motion.div>
          )}
        </SlideStageShell>
      );

    /* =====================================================================
       ١١- شكر خاص لجمعية عنان (نصوص في الوسط + موشن للنصوص + الشعار بدون خلفية)
       ===================================================================== */
    case 11:
    default:
      return (
        <SlideStageShell {...shellProps} panelClassName="w-[84%] h-[82%] px-10 md:px-16 pt-8 pb-10 text-center items-center justify-between">
          <div className="flex flex-col items-center">
            <motion.h2
              {...textMotion(0.14, 22)}
              style={{color: theme.accentColor}}
              className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold dark:!text-[#DFBE78]"
            >
              شكر خاص
            </motion.h2>

            {/* Refined compact Anan Logo directly underneath "شكر خاص" */}
            <motion.img
              src="/assets/aistudio/Turquoise_Arabic_Logo_with_Golden_Emblem_8e3fd848.png"
              alt="شعار جمعية عنان للتنمية الذاتية"
              referrerPolicy="no-referrer"
              initial={isPrintMode ? false : {opacity: 0, y: 14, scale: 0.95}}
              animate={{opacity: 1, y: 0, scale: 1}}
              transition={{duration: 0.6, delay: 0.24, ease: EASE_OUT_EXPO}}
              className="mt-3 h-9 sm:h-10 md:h-11 w-auto object-contain"
            />

            <motion.div
              {...lineMotion(0.32)}
              style={{backgroundColor: theme.ruleColor}}
              className="mt-5 h-px w-28 dark:!bg-[#F4F1EA]/25"
              aria-hidden="true"
            />
          </div>

          <div className="my-auto space-y-5 max-w-3xl mx-auto text-center">
            <motion.p
              {...textMotion(0.38, 20)}
              style={{color: theme.headingColor}}
              className="font-editorial text-base sm:text-lg lg:text-[1.28rem] leading-[1.9] font-medium dark:!text-[#F4F1EA]"
            >
              لقد فتحت لنا الجمعية أبوابها وقلوبها، وسخرت إمكانياتها ، وقدمت كل سبل الدعم والتسهيلات، لإنجاح هذا البرنامج - بفضل الله- واستضافة حلقاته ، وبرنامجه الختامي ..
            </motion.p>

            <motion.p
              {...textMotion(0.5, 20)}
              style={{color: theme.headingColor}}
              className="font-editorial text-base sm:text-lg lg:text-[1.28rem] leading-[1.9] font-medium dark:!text-[#F4F1EA]"
            >
              فبإسم جمعية الدعوة وإدارة البرنامج ومعلماته وطالباته نتقدّم بوافر الشكر وعظيم الإمتنان لإدارة الجمعية ومنسوبيها ، سائلين الله أن يبارك في جهودهم ، وأن يجعل هذا الصرح المبارك منارة دائمة للعلم والخير والعطاء في محافظتنا ..
            </motion.p>
          </div>
        </SlideStageShell>
      );
  }
});
