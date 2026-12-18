export interface SlideDefinition {
  id: number;
  arabicNumber: string;
  navLabel: string;
  title: string;
  subtitle?: string;
}

export type ArrowDirectionMode = 'rtl-left-next' | 'ltr-right-next';

export interface PresenterCustomizations {
  visionText: string;
  missionText: string;
  teacherNames: string[];
  ceremonySegments: string[];
  customEmblemUrl: string | null;
}

export const DEFAULT_CUSTOMIZATIONS: PresenterCustomizations = {
  visionText: '',
  missionText: '',
  teacherNames: [],
  ceremonySegments: [],
  customEmblemUrl: null,
};

export const SLIDES: SlideDefinition[] = [
  {
    id: 1,
    arabicNumber: '١',
    navLabel: 'البداية',
    title: 'برنامج ميراث لحفظ السنة النبوية والمتون العلمية',
    subtitle: '- الفصل الأول لعام ١٤٤٨ هـ',
  },
  {
    id: 2,
    arabicNumber: '٢',
    navLabel: 'نور على نور',
    title: '( نور على نور)',
  },
  {
    id: 3,
    arabicNumber: '٣',
    navLabel: 'رؤية ورسالة',
    title: 'رؤية ورسالة',
  },
  {
    id: 4,
    arabicNumber: '٤',
    navLabel: 'الإحصائية',
    title: 'عرض فيديو إحصائية البرنامج',
  },
  {
    id: 5,
    arabicNumber: '٥',
    navLabel: 'رحيق المتون',
    title: 'رحيق المتون',
  },
  {
    id: 6,
    arabicNumber: '٦',
    navLabel: 'رسالة غرس',
    title: 'رسالة غرس',
    subtitle: '" صدى التجارب"',
  },
  {
    id: 7,
    arabicNumber: '٧',
    navLabel: 'حصاد الغراس',
    title: 'حصاد الغراس',
    subtitle: 'تكريم المعلمات …',
  },
  {
    id: 8,
    arabicNumber: '٨',
    navLabel: 'لقطات من الأجواء',
    title: 'لقطات من أجواء البرنامج',
  },
  {
    id: 9,
    arabicNumber: '٩',
    navLabel: 'شركة علي المنيف',
    title: 'تكريم شركة علي المنيف وإخوانه',
  },
  {
    id: 10,
    arabicNumber: '١٠',
    navLabel: 'فقرات التكريم',
    title: 'فقرات التكريم',
  },
  {
    id: 11,
    arabicNumber: '١١',
    navLabel: 'شكر خاص',
    title: 'شكر خاص',
    subtitle: 'لجمعية عنان',
  },
];

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => {
      const n = Number(ch);
      return Number.isNaN(n) ? ch : ARABIC_DIGITS[n];
    })
    .join('');
}
