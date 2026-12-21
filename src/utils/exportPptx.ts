import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import {PresenterCustomizations, SLIDES} from '../types/slides';
import {loadSlideVideo} from './storage';

const STAGE_W = 1920;
const STAGE_H = 1080;

const PAINTING_CREAM_SWIRL = '/assets/aistudio/_____________________51ee0395.png';
const PAINTING_BOTANICAL = '/assets/aistudio/__________________________bbdb3d4c.png';
const PAINTING_BEIGE_SWIRL = '/assets/aistudio/________________________fd7edb21.png';
const PAINTING_HORIZON_MIST = '/assets/aistudio/__________________________8e89b519.png';
const PAINTING_VALLEY_LAKE = '/assets/aistudio/____________________________97732eeb.png';
const PAINTING_SHORE_FOAM = '/assets/aistudio/________________________d10792a2.png';
const MIRATH_LOGO_SRC = '/assets/aistudio/Elegant_Arabic_Calligraphy_Logo_430a490b.png';
const ANAN_LOGO_SRC = '/assets/aistudio/Turquoise_Arabic_Logo_with_Golden_Emblem_8e3fd848.png';
const DEFAULT_VIDEO_URL = 'https://vid-5twi.onrender.com/';

const INK_PRIMARY = '#3A2314';
const INK_ROSE = '#A44756';
const INK_BODY = '#4A3122';
const RULE_ROSE = 'rgba(164, 71, 86, 0.36)';

const FONT_DISPLAY = '"Thmanyah Serif Display", "Thmanyah Sans", Georgia, serif';
const FONT_EDITORIAL = '"Thmanyah Serif Text", "Thmanyah Sans", Georgia, serif';
const FONT_UI = '"Thmanyah Sans", system-ui, -apple-system, sans-serif';

const SLIDE_BG: Record<number, string> = {
  1: PAINTING_VALLEY_LAKE,
  2: PAINTING_CREAM_SWIRL,
  3: PAINTING_HORIZON_MIST,
  4: PAINTING_BEIGE_SWIRL,
  5: PAINTING_BOTANICAL,
  6: PAINTING_BOTANICAL,
  7: PAINTING_SHORE_FOAM,
  8: PAINTING_BEIGE_SWIRL,
  9: PAINTING_CREAM_SWIRL,
};

const HONORING_ITEMS = [
  {title: 'فريق ميراث', subtitle: 'الادارات والمعلمات'},
  {title: 'شركة علي محمد المنيف وإخوانه'},
  {title: 'سفيرات العلم', subtitle: 'تحية تقدير للطالبات من خارج محافظة البدائع'},
  {title: 'ثابتات الخطى', subtitle: 'المواظبات'},
  {title: 'سواعد البذل', subtitle: 'فريق التطوع'},
  {title: 'حَمَلَة المتنين', subtitle: 'متن مختصر الأذكار والآداب ومتن أصول الإسلام'},
];

const REEL_ITEMS: Array<{
  id: string;
  type: 'video' | 'image';
  src: string;
  defaultRatio: number;
}> = [
  {
    id: 'clip-1',
    type: 'video',
    src: '/assets/aistudio/WhatsApp_Video_1448-07-09_at_19.38.12_4780f9bd.mp4',
    defaultRatio: 9 / 16,
  },
  {
    id: 'clip-2',
    type: 'video',
    src: '/assets/aistudio/WhatsApp_Video_1448-07-09_at_19.38.13_bc24d5a8.mp4',
    defaultRatio: 9 / 16,
  },
  {
    id: 'clip-3',
    type: 'video',
    src: '/assets/aistudio/WhatsApp_Video_1448-07-09_at_19.38.14_5ef4cdb1.mp4',
    defaultRatio: 9 / 16,
  },
  {
    id: 'clip-4',
    type: 'video',
    src: '/assets/aistudio/WhatsApp_Video_1448-07-09_at_19.38.15_a361d36c.mp4',
    defaultRatio: 9 / 16,
  },
  {
    id: 'photo-5',
    type: 'image',
    src: '/assets/aistudio/WhatsApp_Image_1448-07-09_at_19.38.11_65893fd6.jpeg',
    defaultRatio: 3 / 4,
  },
];

const GRATITUDE_P1 =
  'لقد فتحت لنا الجمعية أبوابها وقلوبها، وسخرت إمكانياتها ، وقدمت كل سبل الدعم والتسهيلات، لإنجاح هذا البرنامج - بفضل الله- واستضافة حلقاته ، وبرنامجه الختامي ..';
const GRATITUDE_P2 =
  'فبإسم جمعية الدعوة وإدارة البرنامج ومعلماته وطالباته نتقدّم بوافر الشكر وعظيم الإمتنان لإدارة الجمعية ومنسوبيها ، سائلين الله أن يبارك في جهودهم ، وأن يجعل هذا الصرح المبارك منارة دائمة للعلم والخير والعطاء في محافظتنا ..';

export interface ExportPptxOptions {
  customizations: PresenterCustomizations;
  includeVideos: boolean;
  onProgress?: (percent: number, label: string) => void;
}

function getCircularOffset(idx: number, activeIndex: number, total: number): number {
  let diff = (idx - activeIndex + total) % total;
  if (diff > total / 2) diff -= total;
  return diff;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read blob as data URL'));
      }
    };
    reader.onerror = () => reject(new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

async function fetchAsDataUrl(src: string): Promise<string> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`Failed to fetch media: ${src}`);
  const blob = await res.blob();
  return blobToDataUrl(blob);
}

interface VideoPosterInfo {
  dataUrl: string;
  ratio: number;
  width: number;
  height: number;
}

function captureVideoPoster(src: string): Promise<VideoPosterInfo> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.preload = 'auto';

    let settled = false;
    const cleanup = () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const timer = window.setTimeout(() => fail(new Error(`Video timeout: ${src}`)), 12000);

    const grabFrame = () => {
      if (settled) return;
      try {
        const vw = video.videoWidth || 720;
        const vh = video.videoHeight || 1280;
        const c = document.createElement('canvas');
        c.width = vw;
        c.height = vh;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('No 2d context');
        ctx.drawImage(video, 0, 0, vw, vh);
        const dataUrl = c.toDataURL('image/jpeg', 0.9);
        settled = true;
        window.clearTimeout(timer);
        cleanup();
        resolve({dataUrl, ratio: vw / vh, width: vw, height: vh});
      } catch (e) {
        window.clearTimeout(timer);
        fail(e instanceof Error ? e : new Error('Frame capture failed'));
      }
    };

    video.onloadeddata = () => {
      if (video.duration && video.duration > 0.25) {
        video.currentTime = 0.15;
      } else {
        grabFrame();
      }
    };
    video.onseeked = grabFrame;
    video.onerror = () => {
      window.clearTimeout(timer);
      fail(new Error(`Video load error: ${src}`));
    };

    video.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const scale = Math.max(dw / imgW, dh / imgH);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (imgW - sw) / 2;
  const sy = (imgH - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  strokeColor: string,
  fillColor?: string,
  lineWidth = 2,
) {
  const half = size / Math.SQRT2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - half);
  ctx.lineTo(cx + half, cy);
  ctx.lineTo(cx, cy + half);
  ctx.lineTo(cx - half, cy);
  ctx.closePath();
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

interface PanelRect {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

function createSlideCanvas(
  bgImg: HTMLImageElement,
  mirathLogo: HTMLImageElement,
  panelFracW: number,
  panelFracH: number,
  arabicNumber: string,
  showCornerMirathLogo: boolean,
  customEmblemImg: HTMLImageElement | null,
): {canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; panel: PanelRect} {
  const canvas = document.createElement('canvas');
  canvas.width = STAGE_W;
  canvas.height = STAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas 2D context');

  // 1. Full-bleed impasto painting background
  drawImageCover(ctx, bgImg, bgImg.naturalWidth, bgImg.naturalHeight, 0, 0, STAGE_W, STAGE_H);

  // 2. Frosted glass panel geometry
  const pw = Math.round(STAGE_W * panelFracW);
  const ph = Math.round(STAGE_H * panelFracH);
  const px = Math.round((STAGE_W - pw) / 2);
  const py = Math.round((STAGE_H - ph) / 2);
  const pr = 46;
  const panel: PanelRect = {x: px, y: py, w: pw, h: ph, r: pr};

  // Soft outer drop shadows matching .frosted-glass-panel
  ctx.save();
  drawRoundedRectPath(ctx, px, py, pw, ph, pr);
  ctx.shadowColor = 'rgba(24, 30, 26, 0.18)';
  ctx.shadowBlur = 72;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.01)';
  ctx.fill();
  ctx.restore();

  // Real blurred backdrop clipped to the rounded panel
  ctx.save();
  drawRoundedRectPath(ctx, px, py, pw, ph, pr);
  ctx.clip();

  const blurPad = 90;
  ctx.save();
  ctx.filter = 'blur(46px) saturate(135%) brightness(1.03)';
  drawImageCover(
    ctx,
    bgImg,
    bgImg.naturalWidth,
    bgImg.naturalHeight,
    -blurPad,
    -blurPad,
    STAGE_W + blurPad * 2,
    STAGE_H + blurPad * 2,
  );
  ctx.restore();

  // Milky matte cream gradient overlay matching src/index.css
  const grad = ctx.createLinearGradient(px, py, px + pw * 0.85, py + ph);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(252, 250, 246, 0.58)');
  grad.addColorStop(1, 'rgba(248, 245, 238, 0.64)');
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, pw, ph);

  // Subtle top specular sheen
  const sheen = ctx.createRadialGradient(px + pw * 0.5, py + ph * 0.12, 20, px + pw * 0.5, py + ph * 0.12, pw * 0.58);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(px, py, pw, ph);

  // Top inner crisp highlight
  const topHighlight = ctx.createLinearGradient(px, py, px, py + 4);
  topHighlight.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  topHighlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topHighlight;
  ctx.fillRect(px, py, pw, 4);
  ctx.restore();

  // Delicate outer glass hairline border
  ctx.save();
  drawRoundedRectPath(ctx, px, py, pw, ph, pr);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Custom emblem top-left if present
  if (customEmblemImg && customEmblemImg.naturalHeight > 0) {
    const ch = 60;
    const cw = (customEmblemImg.naturalWidth / customEmblemImg.naturalHeight) * ch;
    ctx.drawImage(customEmblemImg, 42, 36, cw, ch);
  }

  // Arabic slide numeral bottom-left in Mirath rose
  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = `500 20px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(164, 71, 86, 0.75)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(arabicNumber, 44, STAGE_H - 30);
  ctx.restore();

  // Small borderless Mirath logo top-right inside panel (Slides 2–9)
  if (showCornerMirathLogo && mirathLogo.naturalHeight > 0) {
    const lh = 64;
    const lw = (mirathLogo.naturalWidth / mirathLogo.naturalHeight) * lh;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.drawImage(mirathLogo, px + pw - lw - 42, py + 36, lw, lh);
    ctx.restore();
  }

  return {canvas, ctx, panel};
}

function drawCoverflowSlideCanvas(
  bgImg: HTMLImageElement,
  mirathLogo: HTMLImageElement,
  mediaImages: Array<{src: CanvasImageSource; w: number; h: number; ratio: number}>,
  activeIndex: number,
  drawCenterPhoto: boolean,
  customEmblemImg: HTMLImageElement | null,
): {
  canvas: HTMLCanvasElement;
  centerRectPx: {x: number; y: number; w: number; h: number};
} {
  const {canvas, ctx, panel} = createSlideCanvas(bgImg, mirathLogo, 0.9, 0.86, '٨', true, customEmblemImg);
  const padX = 84;
  const padY = 48;

  // Right side (RTL): Title + hairline + silky gradient ribbon
  const titleColW = Math.round(panel.w * 0.29);
  const titleRightX = panel.x + panel.w - padX;
  const centerY = panel.y + panel.h / 2;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = `700 66px ${FONT_DISPLAY}`;
  ctx.fillStyle = INK_PRIMARY;
  const titleLines = ['لقطات من', 'أجواء البرنامج'];
  const lineH = 88;
  const titleStartY = centerY - 62;
  titleLines.forEach((line, i) => {
    ctx.fillText(line, titleRightX, titleStartY + i * lineH);
  });

  // Rose hairline divider
  const ruleY = titleStartY + lineH + 54;
  ctx.fillStyle = RULE_ROSE;
  ctx.fillRect(titleRightX - 144, ruleY, 144, 2);

  // Silky morphing gradient pill ribbon (right-to-left, ZERO numbers, ZERO buttons)
  const ribbonY = ruleY + 34;
  let cursorRight = titleRightX;
  const pillH = 12;
  const gap = 14;
  for (let i = 0; i < REEL_ITEMS.length; i++) {
    const isPast = i < activeIndex;
    const isCurrent = i === activeIndex;
    const pillW = isCurrent ? 88 : 16;
    const px = cursorRight - pillW;

    ctx.save();
    drawRoundedRectPath(ctx, px, ribbonY, pillW, pillH, pillH / 2);
    if (isCurrent) {
      const pGrad = ctx.createLinearGradient(px + pillW, ribbonY, px, ribbonY);
      pGrad.addColorStop(0, INK_PRIMARY);
      pGrad.addColorStop(1, INK_ROSE);
      ctx.fillStyle = pGrad;
      ctx.globalAlpha = 1;
    } else if (isPast) {
      ctx.fillStyle = INK_ROSE;
      ctx.globalAlpha = 0.65;
    } else {
      ctx.fillStyle = 'rgba(58, 35, 20, 0.22)';
      ctx.globalAlpha = 0.6;
    }
    ctx.fill();
    ctx.restore();

    cursorRight = px - gap;
  }
  ctx.restore();

  // Left/Center (RTL): 3D Coverflow Gallery with B&W inactive side cards & full-color center card
  const galleryLeft = panel.x + padX;
  const galleryW = panel.w - padX * 2 - titleColW - 44;
  const galleryCenterX = galleryLeft + galleryW / 2;
  const galleryH = panel.h - padY * 2;
  const baseCardH = galleryH * 0.82;

  const order = REEL_ITEMS.map((_, idx) => ({
    idx,
    offset: getCircularOffset(idx, activeIndex, REEL_ITEMS.length),
  })).sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));

  let centerRectPx = {
    x: galleryCenterX - (baseCardH * 9) / 32,
    y: centerY - baseCardH / 2,
    w: (baseCardH * 9) / 16,
    h: baseCardH,
  };

  for (const {idx, offset} of order) {
    const media = mediaImages[idx];
    const absOffset = Math.abs(offset);
    const isCurrent = offset === 0;
    const scale = isCurrent ? 1 : absOffset === 1 ? 0.78 : 0.6;
    const cardH = baseCardH * scale;
    const cardW = Math.min(cardH * media.ratio, galleryW * 0.56 * scale);
    const actualCardH = cardW / media.ratio;

    const shiftFrac =
      offset === 0 ? 0 : offset === 1 ? -0.52 : offset === -1 ? 0.52 : offset === 2 ? -0.84 : 0.84;
    const cx = galleryCenterX + shiftFrac * cardW * (1 / scale) * 0.92;
    const x = cx - cardW / 2;
    const y = centerY - actualCardH / 2;
    const radius = Math.round(32 * scale);

    if (isCurrent) {
      centerRectPx = {x, y, w: cardW, h: actualCardH};
    }

    // Soft shadow beneath card
    ctx.save();
    drawRoundedRectPath(ctx, x, y, cardW, actualCardH, radius);
    ctx.shadowColor = isCurrent ? 'rgba(58, 35, 20, 0.36)' : 'rgba(58, 35, 20, 0.2)';
    ctx.shadowBlur = isCurrent ? 58 : 30;
    ctx.shadowOffsetY = isCurrent ? 22 : 12;
    ctx.fillStyle = isCurrent ? '#FFFFFF' : 'rgba(248, 244, 236, 0.9)';
    ctx.fill();
    ctx.restore();

    if (!isCurrent || drawCenterPhoto) {
      ctx.save();
      ctx.globalAlpha = isCurrent ? 1 : absOffset === 1 ? 0.78 : 0.42;
      drawRoundedRectPath(ctx, x, y, cardW, actualCardH, radius);
      ctx.clip();

      if (!isCurrent) {
        ctx.filter = absOffset === 1 ? 'grayscale(100%) blur(1.4px)' : 'grayscale(100%) blur(3.5px)';
      }
      drawImageCover(ctx, media.src, media.w, media.h, x, y, cardW, actualCardH);
      ctx.filter = 'none';

      // Subtle warm glass veil on inactive B&W cards
      if (!isCurrent) {
        ctx.fillStyle = `rgba(248, 244, 236, ${absOffset === 1 ? 0.16 : 0.26})`;
        ctx.fillRect(x, y, cardW, actualCardH);
      }
      ctx.restore();

      // Delicate white ring highlight
      ctx.save();
      drawRoundedRectPath(ctx, x, y, cardW, actualCardH, radius);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = isCurrent ? 2.5 : 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  return {canvas, centerRectPx};
}

function renderVideoCardPreview(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  label: string,
  subtitle: string,
) {
  const r = 34;

  // Soft shadow
  ctx.save();
  drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, r);
  ctx.shadowColor = 'rgba(58, 35, 20, 0.28)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#241710';
  ctx.fill();
  ctx.restore();

  // Deep espresso/rose cinematic gradient card
  ctx.save();
  drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, r);
  ctx.clip();

  const bg = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
  bg.addColorStop(0, '#2F1D13');
  bg.addColorStop(0.55, '#3A2314');
  bg.addColorStop(1, '#582934');
  ctx.fillStyle = bg;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Subtle ambient rose glow in center
  const glow = ctx.createRadialGradient(
    boxX + boxW / 2,
    boxY + boxH / 2,
    20,
    boxX + boxW / 2,
    boxY + boxH / 2,
    boxW * 0.48,
  );
  glow.addColorStop(0, 'rgba(164, 71, 86, 0.34)');
  glow.addColorStop(1, 'rgba(164, 71, 86, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Delicate inner border
  drawRoundedRectPath(ctx, boxX + 2, boxY + 2, boxW - 4, boxH - 4, r - 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Center frosted play button circle
  const cx = boxX + boxW / 2;
  const cy = boxY + boxH / 2 - 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(252, 248, 242, 0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Play triangle
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy - 26);
  ctx.lineTo(cx - 16, cy + 26);
  ctx.lineTo(cx + 28, cy);
  ctx.closePath();
  ctx.fillStyle = '#FAF6EF';
  ctx.fill();

  // Arabic instruction label
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 30px ${FONT_UI}`;
  ctx.fillStyle = 'rgba(250, 246, 239, 0.94)';
  ctx.fillText(label, cx, cy + 108);

  if (subtitle) {
    ctx.direction = 'ltr';
    ctx.font = `400 20px ${FONT_UI}`;
    ctx.fillStyle = 'rgba(244, 219, 224, 0.8)';
    ctx.fillText(subtitle, cx, cy + 148);
  }
  ctx.restore();
}

async function injectSmoothTransitions(pptxBlob: Blob): Promise<Blob> {
  const zip = await JSZip.loadAsync(pptxBlob);
  const slideFiles = Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));

  for (const name of slideFiles) {
    const file = zip.file(name);
    if (!file) continue;
    let xml = await file.async('string');
    if (xml.includes('<p:transition')) continue;

    // Standard ECMA-376 Fade transition supported natively by both PowerPoint and Apple Keynote
    const transitionXml = '<p:transition spd="med" advClick="1"><p:fade/></p:transition>';
    if (xml.includes('<p:timing>')) {
      xml = xml.replace('<p:timing>', `${transitionXml}<p:timing>`);
    } else if (xml.includes('</p:clrMapOvr>')) {
      xml = xml.replace('</p:clrMapOvr>', `</p:clrMapOvr>${transitionXml}`);
    } else if (xml.includes('</p:sld>')) {
      xml = xml.replace('</p:sld>', `${transitionXml}</p:sld>`);
    }
    zip.file(name, xml);
  }

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}

export async function exportPresentationToPptx({
  customizations,
  includeVideos,
  onProgress,
}: ExportPptxOptions): Promise<{fileName: string; slideCount: number}> {
  onProgress?.(4, 'جاري تجهيز الخطوط والخلفيات…');

  // Ensure exact Thmanyah fonts are fully loaded before Canvas rendering
  try {
    await Promise.all([
      document.fonts.load(`700 64px "Thmanyah Serif Display"`),
      document.fonts.load(`500 40px "Thmanyah Serif Text"`),
      document.fonts.load(`500 24px "Thmanyah Sans"`),
    ]);
    await document.fonts.ready;
  } catch {
    // Continue gracefully if browser font API rejects a subset
  }

  // Preload unique paintings & logos in parallel
  const uniqueBgs = Array.from(new Set(Object.values(SLIDE_BG)));
  const bgMap = new Map<string, HTMLImageElement>();
  const [mirathLogo, ananLogo, customEmblemImg, ...loadedBgs] = await Promise.all([
    loadImage(MIRATH_LOGO_SRC),
    loadImage(ANAN_LOGO_SRC),
    customizations.customEmblemUrl ? loadImage(customizations.customEmblemUrl).catch(() => null) : Promise.resolve(null),
    ...uniqueBgs.map((src) => loadImage(src)),
  ]);
  uniqueBgs.forEach((src, i) => bgMap.set(src, loadedBgs[i]));

  onProgress?.(16, 'جاري تجهيز مقاطع وصور الأجواء…');

  // Load Slide 8 photo & video posters (plus video data if included)
  const photoImg = await loadImage(REEL_ITEMS[4].src);
  const videoPosters: Array<VideoPosterInfo | null> = [];
  for (let i = 0; i < 4; i++) {
    try {
      videoPosters.push(await captureVideoPoster(REEL_ITEMS[i].src));
    } catch {
      videoPosters.push(null);
    }
  }

  const mediaImages = REEL_ITEMS.map((item, idx) => {
    if (item.type === 'image') {
      return {
        src: photoImg as CanvasImageSource,
        w: photoImg.naturalWidth,
        h: photoImg.naturalHeight,
        ratio: photoImg.naturalWidth / Math.max(1, photoImg.naturalHeight),
      };
    }
    const poster = videoPosters[idx];
    if (poster) {
      const img = new Image();
      img.src = poster.dataUrl;
      return {src: img as CanvasImageSource, w: poster.width, h: poster.height, ratio: poster.ratio};
    }
    return {src: photoImg as CanvasImageSource, w: photoImg.naturalWidth, h: photoImg.naturalHeight, ratio: item.defaultRatio};
  });

  // Ensure data-URL poster Image elements finish decoding before Canvas drawing
  await Promise.all(
    mediaImages.map((m) => {
      if (m.src instanceof HTMLImageElement && !m.src.complete) {
        return new Promise<void>((res) => {
          const el = m.src as HTMLImageElement;
          el.onload = () => res();
          el.onerror = () => res();
        });
      }
      return Promise.resolve();
    }),
  );

  // Initialize PptxGenJS widescreen 16:9 presentation
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.rtlMode = true;
  pptx.title = 'برنامج ميراث لحفظ السنة النبوية والمتون العلمية — ١٤٤٨ هـ';
  pptx.author = 'برنامج ميراث';
  pptx.subject = 'العرض التقديمي الختامي — الفصل الأول لعام ١٤٤٨ هـ';

  const toInX = (px: number) => (px / STAGE_W) * 13.333;
  const toInY = (px: number) => (px / STAGE_H) * 7.5;

  const addFullBgSlide = (canvas: HTMLCanvasElement, notes?: string) => {
    const slide = pptx.addSlide();
    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    slide.addImage({data: imgData, x: 0, y: 0, w: 13.333, h: 7.5});
    if (notes) slide.addNotes(notes);
    return slide;
  };

  // ---------------- SLIDE 1 ----------------
  onProgress?.(28, 'جاري تصميم الشريحة ١…');
  {
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[1])!, mirathLogo, 0.82, 0.78, '١', false, customEmblemImg);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    const logoH = 192;
    const logoW = (mirathLogo.naturalWidth / mirathLogo.naturalHeight) * logoH;
    ctx.drawImage(mirathLogo, cx - logoW / 2, cy - 265, logoW, logoH);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 72px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_PRIMARY;
    const lines = wrapTextLines(ctx, 'برنامج ميراث لحفظ السنة النبوية والمتون العلمية', panel.w - 220);
    lines.forEach((line, idx) => {
      ctx.fillText(line, cx, cy + 28 + idx * 102);
    });

    const ruleY = cy + 28 + (lines.length - 1) * 102 + 82;
    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(cx - 84, ruleY, 168, 2);

    ctx.font = `500 42px ${FONT_EDITORIAL}`;
    ctx.fillStyle = INK_ROSE;
    ctx.fillText('- الفصل الأول لعام ١٤٤٨ هـ', cx, ruleY + 62);

    addFullBgSlide(canvas, 'برنامج ميراث لحفظ السنة النبوية والمتون العلمية — الفصل الأول لعام ١٤٤٨ هـ');
  }

  // ---------------- SLIDE 2 ----------------
  onProgress?.(36, 'جاري تصميم الشريحة ٢…');
  {
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[2])!, mirathLogo, 0.78, 0.7, '٢', true, customEmblemImg);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    drawDiamond(ctx, cx, cy - 110, 14, 'rgba(164, 71, 86, 0.68)', undefined, 2);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 104px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_PRIMARY;
    ctx.fillText('( نور على نور)', cx, cy + 4);

    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(cx - 96, cy + 98, 192, 2);

    addFullBgSlide(canvas, '( نور على نور)');
  }

  // ---------------- SLIDE 3 ----------------
  onProgress?.(44, 'جاري تصميم الشريحة ٣…');
  {
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[3])!, mirathLogo, 0.82, 0.74, '٣', true, customEmblemImg);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    const hasCustom = Boolean(customizations.visionText || customizations.missionText);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 96px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_PRIMARY;
    ctx.fillText('رؤية ورسالة', cx, hasCustom ? cy - 155 : cy - 16);

    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(cx - 96, hasCustom ? cy - 72 : cy + 72, 192, 2);

    if (hasCustom) {
      const cardGap = 36;
      const cardW = (panel.w - 220 - cardGap) / 2;
      const cardH = 260;
      const topY = cy - 22;

      const drawCard = (x: number, heading: string, body: string) => {
        ctx.save();
        drawRoundedRectPath(ctx, x, topY, cardW, cardH, 26);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = `700 36px ${FONT_DISPLAY}`;
        ctx.fillStyle = INK_ROSE;
        ctx.fillText(heading, x + cardW / 2, topY + 60);

        ctx.font = `400 28px ${FONT_EDITORIAL}`;
        ctx.fillStyle = INK_BODY;
        const bodyLines = wrapTextLines(ctx, body || '—', cardW - 60);
        bodyLines.slice(0, 4).forEach((ln, idx) => {
          ctx.fillText(ln, x + cardW / 2, topY + 124 + idx * 42);
        });
        ctx.restore();
      };

      drawCard(panel.x + 110 + cardW + cardGap, 'الرؤية', customizations.visionText);
      drawCard(panel.x + 110, 'الرسالة', customizations.missionText);
    }

    addFullBgSlide(canvas, 'رؤية ورسالة');
  }

  // ---------------- SLIDE 4 (Video + Live Hyperlink / Local Embed) ----------------
  onProgress?.(52, 'جاري تصميم الشريحة ٤…');
  {
    const savedVideo = await loadSlideVideo().catch(() => null);
    const activeUrl = savedVideo?.url || DEFAULT_VIDEO_URL;
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[4])!, mirathLogo, 0.86, 0.84, '٤', true, customEmblemImg);
    const cx = panel.x + panel.w / 2;

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 56px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_PRIMARY;
    ctx.fillText('عرض فيديو إحصائية البرنامج', cx, panel.y + 94);

    const maxBoxW = panel.w * 0.72;
    const maxBoxH = panel.h - 210;
    let boxW = maxBoxW;
    let boxH = boxW * (9 / 16);
    if (boxH > maxBoxH) {
      boxH = maxBoxH;
      boxW = boxH * (16 / 9);
    }
    const boxX = cx - boxW / 2;
    const boxY = panel.y + 150 + (maxBoxH - boxH) / 2;

    const canEmbedLocalBlob =
      includeVideos && savedVideo?.blob && savedVideo.blob.size > 0 && savedVideo.blob.size <= 40 * 1024 * 1024;

    if (!canEmbedLocalBlob) {
      renderVideoCardPreview(
        ctx,
        boxX,
        boxY,
        boxW,
        boxH,
        'اضغط لتشغيل عرض فيديو إحصائية البرنامج',
        activeUrl,
      );
    } else {
      ctx.save();
      drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 28);
      ctx.shadowColor = 'rgba(58, 35, 20, 0.28)';
      ctx.shadowBlur = 46;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.restore();
    }

    const slide = addFullBgSlide(
      canvas,
      `عرض فيديو إحصائية البرنامج\nالرابط المباشر: ${activeUrl}`,
    );

    if (canEmbedLocalBlob && savedVideo?.blob) {
      const localUrl = URL.createObjectURL(savedVideo.blob);
      const poster = await captureVideoPoster(localUrl).catch(() => null);
      URL.revokeObjectURL(localUrl);
      const dataUrl = await blobToDataUrl(savedVideo.blob);
      slide.addMedia({
        type: 'video',
        data: dataUrl,
        extn: savedVideo.blob.type.includes('webm') ? 'webm' : 'mp4',
        cover: poster?.dataUrl,
        x: toInX(boxX),
        y: toInY(boxY),
        w: toInX(boxW),
        h: toInY(boxH),
      });
    } else {
      // Real clickable PowerPoint & Keynote hyperlink covering the entire video card
      slide.addShape('rect', {
        x: toInX(boxX),
        y: toInY(boxY),
        w: toInX(boxW),
        h: toInY(boxH),
        fill: {color: 'FFFFFF', transparency: 100},
        line: {color: 'FFFFFF', transparency: 100},
        hyperlink: {
          url: activeUrl,
          tooltip: 'فتح عرض فيديو إحصائية البرنامج',
        },
      });
    }
  }

  // ---------------- SLIDE 5 ----------------
  onProgress?.(59, 'جاري تصميم الشريحة ٥…');
  {
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[5])!, mirathLogo, 0.78, 0.7, '٥', true, customEmblemImg);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(cx - 38, cy - 102, 76, 2);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 106px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_PRIMARY;
    ctx.fillText('رحيق المتون', cx, cy + 4);

    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(cx - 96, cy + 102, 192, 2);

    addFullBgSlide(canvas, 'رحيق المتون');
  }

  // ---------------- SLIDE 6 ----------------
  onProgress?.(66, 'جاري تصميم الشريحة ٦…');
  {
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[6])!, mirathLogo, 0.8, 0.72, '٦', true, customEmblemImg);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 94px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_PRIMARY;
    ctx.fillText('رسالة غرس', cx, cy - 64);

    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(cx - 84, cy + 16, 168, 2);

    ctx.font = `500 62px ${FONT_EDITORIAL}`;
    ctx.fillStyle = INK_ROSE;
    ctx.fillText('" صدى التجارب"', cx, cy + 88);

    addFullBgSlide(canvas, 'رسالة غرس — " صدى التجارب"');
  }

  // ---------------- SLIDE 7 (Exact two-column dual-tone honoring spread) ----------------
  onProgress?.(73, 'جاري تصميم شريحة حصاد الغراس…');
  {
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[7])!, mirathLogo, 0.9, 0.82, '٧', true, customEmblemImg);
    const padX = 82;
    const innerW = panel.w - padX * 2;
    const cy = panel.y + panel.h / 2;

    // Right column (RTL): Title + hairline + تكريم
    const titleColW = innerW * 0.24;
    const titleRightX = panel.x + panel.w - padX;

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `700 72px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_PRIMARY;
    const hLines = wrapTextLines(ctx, 'حصاد الغراس', titleColW + 10);
    const hLineStep = 86;
    const hStartY = cy - (hLines.length * hLineStep) / 2 - 20;
    hLines.forEach((ln, idx) => {
      ctx.fillText(ln, titleRightX, hStartY + idx * hLineStep);
    });

    const ruleY = hStartY + hLines.length * hLineStep + 2;
    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(titleRightX - 118, ruleY, 118, 2);

    ctx.font = `500 44px ${FONT_EDITORIAL}`;
    ctx.fillStyle = INK_ROSE;
    ctx.fillText('تكريم', titleRightX, ruleY + 52);

    // Center vertical hairline
    const dividerX = titleRightX - titleColW - 44;
    const dividerH = panel.h * 0.68;
    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(dividerX, cy - dividerH / 2, 2, dividerH);

    // Left column (RTL): Open borderless honoring list with dual-tone espresso & rose-coral inline text
    const listRightX = dividerX - 54;
    const listLeftX = panel.x + padX;
    const listW = listRightX - listLeftX;
    const rowCount = HONORING_ITEMS.length;
    const rowStep = Math.min(104, (panel.h - 190) / rowCount);
    const listStartY = cy - ((rowCount - 1) * rowStep) / 2;

    HONORING_ITEMS.forEach((item, idx) => {
      const rowY = listStartY + idx * rowStep;

      // Hollow rotated dusty rose diamond
      drawDiamond(ctx, listRightX - 10, rowY, 15, INK_ROSE, undefined, 2.2);

      const textStartX = listRightX - 40;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      // Draw title in bold deep espresso (#3A2314)
      ctx.font = `700 32px ${FONT_DISPLAY}`;
      ctx.fillStyle = INK_PRIMARY;
      ctx.fillText(item.title, textStartX, rowY);
      const titleW = ctx.measureText(item.title).width;

      if (item.subtitle) {
        const dashX = textStartX - titleW - 14;
        ctx.font = `400 26px ${FONT_EDITORIAL}`;
        ctx.fillStyle = RULE_ROSE;
        ctx.fillText('—', dashX, rowY);
        const dashW = ctx.measureText('—').width;

        const subX = dashX - dashW - 14;
        const maxSubW = Math.max(120, subX - listLeftX);
        ctx.font = `500 26px ${FONT_EDITORIAL}`;
        ctx.fillStyle = INK_ROSE;
        const subLines = wrapTextLines(ctx, item.subtitle, maxSubW);
        if (subLines.length === 1) {
          ctx.fillText(subLines[0], subX, rowY);
        } else {
          subLines.slice(0, 2).forEach((ln, li) => {
            ctx.fillText(ln, subX, rowY + (li === 0 ? -15 : 19));
          });
        }
      }

      // Subtle gradient horizontal hairline divider
      if (idx < rowCount - 1) {
        const lineY = rowY + rowStep / 2;
        const hGrad = ctx.createLinearGradient(listRightX, lineY, listLeftX, lineY);
        hGrad.addColorStop(0, RULE_ROSE);
        hGrad.addColorStop(1, 'rgba(164, 71, 86, 0.05)');
        ctx.fillStyle = hGrad;
        ctx.fillRect(listLeftX, lineY, listW, 1.5);
      }
    });

    const notes = [
      'حصاد الغراس — تكريم',
      ...HONORING_ITEMS.map((it) => (it.subtitle ? `- ${it.title} — ${it.subtitle}` : `- ${it.title}`)),
    ].join('\n');
    addFullBgSlide(canvas, notes);
  }

  // ---------------- SLIDE 8 (Sequential 3D Coverflow with Real Playable Videos) ----------------
  if (includeVideos) {
    for (let i = 0; i < REEL_ITEMS.length; i++) {
      const pct = 78 + Math.round((i / REEL_ITEMS.length) * 14);
      onProgress?.(pct, `جاري تضمين لقطات الأجواء (${i + 1} من ${REEL_ITEMS.length})…`);

      const item = REEL_ITEMS[i];
      const isVideo = item.type === 'video';
      const {canvas, centerRectPx} = drawCoverflowSlideCanvas(
        bgMap.get(SLIDE_BG[8])!,
        mirathLogo,
        mediaImages,
        i,
        !isVideo,
        customEmblemImg,
      );

      const slide = addFullBgSlide(
        canvas,
        `لقطات من أجواء البرنامج — اللقطة ${i + 1} من ${REEL_ITEMS.length}${isVideo ? ' (مقطع فيديو مدمج بدون صوت)' : ''}`,
      );

      if (isVideo) {
        const videoDataUrl = await fetchAsDataUrl(item.src);
        const poster = videoPosters[i];
        slide.addMedia({
          type: 'video',
          data: videoDataUrl,
          extn: 'mp4',
          cover: poster?.dataUrl,
          x: toInX(centerRectPx.x),
          y: toInY(centerRectPx.y),
          w: toInX(centerRectPx.w),
          h: toInY(centerRectPx.h),
        });
      }
    }
  } else {
    onProgress?.(85, 'جاري تصميم شريحة لقطات الأجواء…');
    const {canvas} = drawCoverflowSlideCanvas(
      bgMap.get(SLIDE_BG[8])!,
      mirathLogo,
      mediaImages,
      4,
      true,
      customEmblemImg,
    );
    addFullBgSlide(canvas, 'لقطات من أجواء البرنامج');
  }

  // ---------------- SLIDE 9 ----------------
  onProgress?.(94, 'جاري تصميم شريحة الشكر الختامي…');
  {
    const {canvas, ctx, panel} = createSlideCanvas(bgMap.get(SLIDE_BG[9])!, mirathLogo, 0.84, 0.82, '٩', true, customEmblemImg);
    const cx = panel.x + panel.w / 2;

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top block: شكر خاص + Anan logo + rose hairline
    ctx.font = `700 66px ${FONT_DISPLAY}`;
    ctx.fillStyle = INK_ROSE;
    ctx.fillText('شكر خاص', cx, panel.y + 108);

    const ananH = 66;
    const ananW = (ananLogo.naturalWidth / ananLogo.naturalHeight) * ananH;
    ctx.drawImage(ananLogo, cx - ananW / 2, panel.y + 162, ananW, ananH);

    ctx.fillStyle = RULE_ROSE;
    ctx.fillRect(cx - 84, panel.y + 264, 168, 2);

    // Centered verbatim gratitude paragraphs in deep espresso (#3A2314)
    const textMaxW = Math.min(1180, panel.w - 220);
    ctx.font = `500 31px ${FONT_EDITORIAL}`;
    ctx.fillStyle = INK_PRIMARY;
    const p1Lines = wrapTextLines(ctx, GRATITUDE_P1, textMaxW);
    const p2Lines = wrapTextLines(ctx, GRATITUDE_P2, textMaxW);
    const lineH = 60;
    const paraGap = 38;
    const totalTextH = p1Lines.length * lineH + paraGap + p2Lines.length * lineH;
    const contentMidY = panel.y + 292 + (panel.y + panel.h - 70 - (panel.y + 292)) / 2;
    let yCursor = contentMidY - totalTextH / 2 + lineH / 2;

    p1Lines.forEach((ln) => {
      ctx.fillText(ln, cx, yCursor);
      yCursor += lineH;
    });
    yCursor += paraGap;
    p2Lines.forEach((ln) => {
      ctx.fillText(ln, cx, yCursor);
      yCursor += lineH;
    });

    addFullBgSlide(canvas, `شكر خاص لجمعية عنان\n\n${GRATITUDE_P1}\n\n${GRATITUDE_P2}`);
  }

  // ---------------- BUILD & INJECT SMOOTH TRANSITIONS ----------------
  onProgress?.(97, 'جاري حفظ الملف بصيغة PPTX…');
  const rawBlob = (await pptx.write({outputType: 'blob'})) as Blob;
  const finalBlob = await injectSmoothTransitions(rawBlob);

  const fileName = 'برنامج-ميراث-١٤٤٨.pptx';
  const url = URL.createObjectURL(finalBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  onProgress?.(100, 'تم حفظ العرض بنجاح!');
  return {fileName, slideCount: SLIDES.length + (includeVideos ? REEL_ITEMS.length - 1 : 0)};
}
