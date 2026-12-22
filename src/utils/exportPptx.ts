import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import {PresenterCustomizations, SLIDES} from '../types/slides';
import {loadSlideVideo} from './storage';

// Logical layout grid (16:9) -> 13.333in x 7.5in (540pt tall => 2px = 1pt exact)
const STAGE_W = 1920;
const STAGE_H = 1080;
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;
const FG_SCALE = 1.5; // 2880x1620 lossless PNG for visual mode

const toInX = (px: number) => (px / STAGE_W) * SLIDE_W;
const toInY = (px: number) => (px / STAGE_H) * SLIDE_H;
const pxToPt = (px: number) => Math.round(px * 0.5 * 2) / 2;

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
const INK_PRIMARY_HEX = '3A2314';
const INK_ROSE = '#A44756';
const INK_ROSE_HEX = 'A44756';
const INK_BODY = '#4A3122';
const INK_BODY_HEX = '4A3122';
const RULE_ROSE = 'rgba(164, 71, 86, 0.36)';

const FONT_DISPLAY_NAME = 'Thmanyah Serif Display';
const FONT_EDITORIAL_NAME = 'Thmanyah Serif Text';
const FONT_UI_NAME = 'Thmanyah Sans';

const FONT_DISPLAY = `"${FONT_DISPLAY_NAME}", "${FONT_UI_NAME}", Georgia, serif`;
const FONT_EDITORIAL = `"${FONT_EDITORIAL_NAME}", "${FONT_UI_NAME}", Georgia, serif`;
const FONT_UI = `"${FONT_UI_NAME}", system-ui, -apple-system, sans-serif`;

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
  width: number;
  height: number;
  durationMs: number;
}> = [
  {
    id: 'clip-1',
    type: 'video',
    src: '/assets/aistudio/reel_clip_1.mp4',
    width: 576,
    height: 1024,
    durationMs: 4500,
  },
  {
    id: 'clip-2',
    type: 'video',
    src: '/assets/aistudio/reel_clip_2.mp4',
    width: 576,
    height: 1024,
    durationMs: 5867,
  },
  {
    id: 'clip-3',
    type: 'video',
    src: '/assets/aistudio/reel_clip_3.mp4',
    width: 576,
    height: 1024,
    durationMs: 3667,
  },
  {
    id: 'clip-4',
    type: 'video',
    src: '/assets/aistudio/reel_clip_4.mp4',
    width: 464,
    height: 832,
    durationMs: 13647,
  },
  {
    id: 'photo-5',
    type: 'image',
    src: '/assets/aistudio/WhatsApp_Image_1448-07-09_at_19.38.11_65893fd6.jpeg',
    width: 1200,
    height: 1600,
    durationMs: 4800,
  },
];

const REEL_MOTION_SRC = '/assets/aistudio/moments_reel_motion.mp4';
const REEL_MOTION_RECT = {x: 180, y: 124, w: 1016, h: 832};

const GRATITUDE_P1 =
  'لقد فتحت لنا الجمعية أبوابها وقلوبها، وسخرت إمكانياتها ، وقدمت كل سبل الدعم والتسهيلات، لإنجاح هذا البرنامج - بفضل الله- واستضافة حلقاته ، وبرنامجه الختامي ..';
const GRATITUDE_P2 =
  'فبإسم جمعية الدعوة وإدارة البرنامج ومعلماته وطالباته نتقدّم بوافر الشكر وعظيم الإمتنان لإدارة الجمعية ومنسوبيها ، سائلين الله أن يبارك في جهودهم ، وأن يجعل هذا الصرح المبارك منارة دائمة للعلم والخير والعطاء في محافظتنا ..';

export type PptxExportMode = 'editable' | 'visual';

export interface ExportPptxOptions {
  customizations: PresenterCustomizations;
  includeVideos: boolean;
  mode?: PptxExportMode;
  onProgress?: (percent: number, label: string) => void;
}

interface SlideTransitionMeta {
  autoPlayVideo?: boolean;
  loopVideo?: boolean;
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

async function fetchAsDataUrl(src: string, forceMime?: string): Promise<string> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`Failed to fetch media: ${src}`);
  const blob = await res.blob();
  const raw = await blobToDataUrl(blob);
  if (!forceMime) return raw;
  const commaIdx = raw.indexOf(',');
  if (commaIdx === -1) return raw;
  return `data:${forceMime};base64,${raw.slice(commaIdx + 1)}`;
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

/**
 * Cross-browser frosted glass blur (identical on macOS Safari, Chrome, Edge, Firefox)
 * using progressive bilinear downsampling + upsampling.
 */
function renderBlurredBackground(
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  outW: number,
  outH: number,
  passes = 4,
): HTMLCanvasElement {
  const pad = 64;
  let currW = Math.max(16, Math.round((outW + pad * 2) / 2));
  let currH = Math.max(16, Math.round((outH + pad * 2) / 2));

  let prev = document.createElement('canvas');
  prev.width = currW;
  prev.height = currH;
  const pCtx = prev.getContext('2d');
  if (!pCtx) return prev;
  pCtx.imageSmoothingEnabled = true;
  pCtx.imageSmoothingQuality = 'high';
  drawImageCover(pCtx, img, imgW, imgH, 0, 0, currW, currH);

  for (let i = 0; i < passes; i++) {
    const nextW = Math.max(16, Math.round(currW * 0.52));
    const nextH = Math.max(16, Math.round(currH * 0.52));
    const next = document.createElement('canvas');
    next.width = nextW;
    next.height = nextH;
    const nCtx = next.getContext('2d');
    if (!nCtx) break;
    nCtx.imageSmoothingEnabled = true;
    nCtx.imageSmoothingQuality = 'high';
    nCtx.drawImage(prev, 0, 0, nextW, nextH);
    prev = next;
    currW = nextW;
    currH = nextH;
  }

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const oCtx = out.getContext('2d');
  if (!oCtx) return prev;
  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  oCtx.drawImage(prev, 0, 0, prev.width, prev.height, -pad, -pad, outW + pad * 2, outH + pad * 2);
  return out;
}

/**
 * Cross-browser grayscale + soft blur for inactive Slide 8 Coverflow preview cards.
 */
function renderGrayscaleCard(
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  dw: number,
  dh: number,
  blurFactor: number,
): HTMLCanvasElement {
  const tw = Math.max(32, Math.round(dw));
  const th = Math.max(32, Math.round(dh));
  const work = document.createElement('canvas');
  work.width = tw;
  work.height = th;
  const wCtx = work.getContext('2d');
  if (!wCtx) return work;

  wCtx.imageSmoothingEnabled = true;
  wCtx.imageSmoothingQuality = 'high';
  drawImageCover(wCtx, img, imgW, imgH, 0, 0, tw, th);

  const imageData = wCtx.getImageData(0, 0, tw, th);
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    const v = Math.min(255, Math.max(0, Math.round(lum * 1.03)));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }
  wCtx.putImageData(imageData, 0, 0);

  if (blurFactor <= 1) return work;

  const small = document.createElement('canvas');
  small.width = Math.max(16, Math.round(tw / blurFactor));
  small.height = Math.max(16, Math.round(th / blurFactor));
  const sCtx = small.getContext('2d');
  if (!sCtx) return work;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';
  sCtx.drawImage(work, 0, 0, small.width, small.height);

  const out = document.createElement('canvas');
  out.width = tw;
  out.height = th;
  const oCtx = out.getContext('2d');
  if (!oCtx) return work;
  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  oCtx.drawImage(small, 0, 0, tw, th);
  return out;
}

/**
 * Render an independent rounded frosted glass panel PNG (with soft outer shadow, blur, cream gradient & white specular border)
 * so the user can drag, resize, restyle, or delete the glass panel independently in PowerPoint / Keynote / Google Slides.
 */
function renderStandaloneGlassPanelPng(
  bgImg: HTMLImageElement,
  panel: {x: number; y: number; w: number; h: number; r: number},
): {dataUrl: string; x: number; y: number; w: number; h: number} {
  const shadowPad = 56;
  const outW = panel.w + shadowPad * 2;
  const outH = panel.h + shadowPad * 2;
  const c = document.createElement('canvas');
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('No 2d context');

  const lx = shadowPad;
  const ly = shadowPad;

  // Soft outer drop shadow
  ctx.save();
  drawRoundedRectPath(ctx, lx, ly, panel.w, panel.h, panel.r);
  ctx.shadowColor = 'rgba(24, 30, 26, 0.2)';
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.01)';
  ctx.fill();
  ctx.restore();

  // Frosted blurred region sampled accurately from underlying impasto painting
  const blurredFull = renderBlurredBackground(bgImg, bgImg.naturalWidth, bgImg.naturalHeight, STAGE_W, STAGE_H, 4);

  ctx.save();
  drawRoundedRectPath(ctx, lx, ly, panel.w, panel.h, panel.r);
  ctx.clip();
  ctx.drawImage(
    blurredFull,
    panel.x,
    panel.y,
    panel.w,
    panel.h,
    lx,
    ly,
    panel.w,
    panel.h,
  );

  // Milky matte cream tint matching .frosted-glass-panel
  const grad = ctx.createLinearGradient(lx, ly, lx + panel.w * 0.85, ly + panel.h);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(252, 250, 246, 0.58)');
  grad.addColorStop(1, 'rgba(248, 245, 238, 0.64)');
  ctx.fillStyle = grad;
  ctx.fillRect(lx, ly, panel.w, panel.h);

  // Specular top sheen
  const sheen = ctx.createRadialGradient(
    lx + panel.w * 0.5,
    ly + panel.h * 0.12,
    20,
    lx + panel.w * 0.5,
    ly + panel.h * 0.12,
    panel.w * 0.58,
  );
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(lx, ly, panel.w, panel.h);

  const topHighlight = ctx.createLinearGradient(lx, ly, lx, ly + 4);
  topHighlight.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  topHighlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topHighlight;
  ctx.fillRect(lx, ly, panel.w, 4);
  ctx.restore();

  // Crisp hairline glass border
  ctx.save();
  drawRoundedRectPath(ctx, lx, ly, panel.w, panel.h, panel.r);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  return {
    dataUrl: c.toDataURL('image/png'),
    x: panel.x - shadowPad,
    y: panel.y - shadowPad,
    w: outW,
    h: outH,
  };
}

/**
 * Render an independent rounded card PNG (either crisp grayscale preview or full-color portrait photo)
 * with transparent outer corners and soft drop shadow so every card in Slide 8 moves freely.
 */
function renderStandaloneCardPng(
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  cardW: number,
  cardH: number,
  radius: number,
  options: {grayscale?: boolean; blurFactor?: number; veilAlpha?: number; opacity?: number; shadowBlur?: number},
): {dataUrl: string; pad: number; outW: number; outH: number} {
  const scale = 1.5;
  const pad = 34;
  const outW = Math.round(cardW + pad * 2);
  const outH = Math.round(cardH + pad * 2);
  const c = document.createElement('canvas');
  c.width = Math.round(outW * scale);
  c.height = Math.round(outH * scale);
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('No 2d context');
  ctx.scale(scale, scale);

  // Soft elevation shadow
  ctx.save();
  ctx.globalAlpha = options.opacity ?? 1;
  drawRoundedRectPath(ctx, pad, pad, cardW, cardH, radius);
  ctx.shadowColor = 'rgba(58, 35, 20, 0.28)';
  ctx.shadowBlur = options.shadowBlur ?? 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clipped media image
  ctx.save();
  ctx.globalAlpha = options.opacity ?? 1;
  drawRoundedRectPath(ctx, pad, pad, cardW, cardH, radius);
  ctx.clip();
  if (options.grayscale) {
    const gray = renderGrayscaleCard(img, imgW, imgH, Math.round(cardW * scale), Math.round(cardH * scale), options.blurFactor ?? 2);
    ctx.drawImage(gray, pad, pad, cardW, cardH);
  } else {
    drawImageCover(ctx, img, imgW, imgH, pad, pad, cardW, cardH);
  }
  if (options.veilAlpha && options.veilAlpha > 0) {
    ctx.fillStyle = `rgba(248, 244, 236, ${options.veilAlpha})`;
    ctx.fillRect(pad, pad, cardW, cardH);
  }
  ctx.restore();

  // Specular border ring
  ctx.save();
  ctx.globalAlpha = options.opacity ?? 1;
  drawRoundedRectPath(ctx, pad, pad, cardW, cardH, radius);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = options.grayscale ? 1.8 : 2.5;
  ctx.stroke();
  ctx.restore();

  return {dataUrl: c.toDataURL('image/png'), pad, outW, outH};
}

/**
 * Render crisp full-bleed impasto painting canvas at 1920x1080 JPEG 0.96
 */
function renderBgPaintingDataUrl(bgImg: HTMLImageElement): string {
  const c = document.createElement('canvas');
  c.width = STAGE_W;
  c.height = STAGE_H;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('No 2d context');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawImageCover(ctx, bgImg, bgImg.naturalWidth, bgImg.naturalHeight, 0, 0, STAGE_W, STAGE_H);
  return c.toDataURL('image/jpeg', 0.96);
}

/**
 * Render logo as a crisp transparent PNG with preserved aspect ratio.
 */
function renderLogoDataUrl(logoImg: HTMLImageElement): string {
  const c = document.createElement('canvas');
  c.width = logoImg.naturalWidth;
  c.height = logoImg.naturalHeight;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('No 2d context');
  ctx.drawImage(logoImg, 0, 0);
  return c.toDataURL('image/png');
}

interface VideoPosterInfo {
  dataUrl: string;
  width: number;
  height: number;
  ratio: number;
}

function captureVideoPoster(src: string, fallbackW: number, fallbackH: number): Promise<VideoPosterInfo> {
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
        const vw = video.videoWidth || fallbackW;
        const vh = video.videoHeight || fallbackH;
        const c = document.createElement('canvas');
        c.width = vw;
        c.height = vh;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('No 2d context');
        ctx.drawImage(video, 0, 0, vw, vh);
        const dataUrl = c.toDataURL('image/png');
        settled = true;
        window.clearTimeout(timer);
        cleanup();
        resolve({dataUrl, width: vw, height: vh, ratio: vw / Math.max(1, vh)});
      } catch (e) {
        window.clearTimeout(timer);
        fail(e instanceof Error ? e : new Error('Frame capture failed'));
      }
    };

    video.onloadeddata = () => {
      if (video.duration && video.duration > 0.25) {
        video.currentTime = 0.2;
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

/**
 * Valid ECMA-376 OOXML <p:timing> block that auto-starts an embedded muted video
 * immediately on slide entry with ZERO click required (and optionally loops forever).
 */
function buildAutoPlayVideoTimingXml(videoSpid: string, loop = false): string {
  const repeatAttr = loop ? ' repeatCount="indefinite"' : '';
  return (
    `<p:timing>` +
      `<p:tnLst>` +
        `<p:par>` +
          `<p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot">` +
            `<p:childTnLst>` +
              `<p:seq concurrent="1" nextAc="seek">` +
                `<p:cTn id="2" dur="indefinite" nodeType="mainSeq">` +
                  `<p:childTnLst>` +
                    `<p:par>` +
                      `<p:cTn id="3" fill="hold">` +
                        `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
                        `<p:childTnLst>` +
                          `<p:par>` +
                            `<p:cTn id="4" fill="hold">` +
                              `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
                              `<p:childTnLst>` +
                                `<p:par>` +
                                  `<p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" grpId="0" nodeType="afterEffect">` +
                                    `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
                                    `<p:childTnLst>` +
                                      `<p:cmd type="call" cmd="playFrom(0.0)">` +
                                        `<p:cBhvr>` +
                                          `<p:cTn id="6" dur="1" fill="hold"/>` +
                                          `<p:tgtEl><p:spTgt spid="${videoSpid}"/></p:tgtEl>` +
                                        `</p:cBhvr>` +
                                      `</p:cmd>` +
                                    `</p:childTnLst>` +
                                  `</p:cTn>` +
                                `</p:par>` +
                              `</p:childTnLst>` +
                            `</p:cTn>` +
                          `</p:par>` +
                        `</p:childTnLst>` +
                      `</p:cTn>` +
                    `</p:par>` +
                  `</p:childTnLst>` +
                `</p:cTn>` +
                `<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>` +
                `<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>` +
              `</p:seq>` +
              `<p:video>` +
                `<p:cMediaNode vol="0" mute="1">` +
                  `<p:cTn id="7"${repeatAttr} fill="hold" display="0">` +
                    `<p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>` +
                  `</p:cTn>` +
                  `<p:tgtEl><p:spTgt spid="${videoSpid}"/></p:tgtEl>` +
                `</p:cMediaNode>` +
              `</p:video>` +
            `</p:childTnLst>` +
          `</p:cTn>` +
        `</p:par>` +
      `</p:tnLst>` +
    `</p:timing>`
  );
}

/**
 * Post-process the generated .pptx ZIP to:
 * 1. Set Arabic locale (lang="ar-SA") on Arabic text runs
 * 2. Wire exact zero-click OOXML auto-play (+ loop on Slide 8) muted video timing nodes
 * 3. Inject smooth crossfade transitions (advClick="1" on all slides so nothing skips while speaking)
 */
async function postProcessPptx(
  pptxBlob: Blob,
  slideMeta: SlideTransitionMeta[],
): Promise<Blob> {
  const zip = await JSZip.loadAsync(pptxBlob);

  for (let i = 0; i < slideMeta.length; i++) {
    const fileName = `ppt/slides/slide${i + 1}.xml`;
    const file = zip.file(fileName);
    if (!file) continue;

    let xml = await file.async('string');
    const meta = slideMeta[i] || {};

    // Ensure Arabic runs use Arabic locale so PowerPoint won't underline Arabic words as English typos
    xml = xml.replace(/lang="en-US"/g, 'lang="ar-SA"');

    // Auto-play video trigger matching the EXACT <p:pic> containing <a:videoFile
    if (meta.autoPlayVideo) {
      const picBlocks = xml.match(/<p:pic\b(?:(?!<\/p:pic>)[\s\S])*?<\/p:pic>/g) || [];
      const videoPic = picBlocks.find((block) => block.includes('<a:videoFile'));
      const videoSpid = videoPic?.match(/<p:cNvPr\b[^>]*\bid="(\d+)"/)?.[1];
      if (videoSpid) {
        const autoTimingXml = buildAutoPlayVideoTimingXml(videoSpid, Boolean(meta.loopVideo));
        if (/<p:timing\b[\s\S]*?<\/p:timing>/.test(xml)) {
          xml = xml.replace(/<p:timing\b[\s\S]*?<\/p:timing>/, autoTimingXml);
        } else if (/<p:extLst\b/.test(xml)) {
          xml = xml.replace(/<p:extLst\b/, `${autoTimingXml}<p:extLst`);
        } else if (xml.includes('</p:clrMapOvr>')) {
          xml = xml.replace('</p:clrMapOvr>', `</p:clrMapOvr>${autoTimingXml}`);
        } else if (xml.includes('</p:sld>')) {
          xml = xml.replace('</p:sld>', `${autoTimingXml}</p:sld>`);
        }
      }
    }

    // Smooth crossfade transition (thruBlk="0" avoids any black flash). All 9 slides advance manually on click.
    if (!xml.includes('<p:transition')) {
      const transitionXml = '<p:transition spd="med" advClick="1"><p:fade thruBlk="0"/></p:transition>';
      if (/<p:timing\b/.test(xml)) {
        xml = xml.replace(/<p:timing\b/, `${transitionXml}<p:timing`);
      } else if (/<p:extLst\b/.test(xml)) {
        xml = xml.replace(/<p:extLst\b/, `${transitionXml}<p:extLst`);
      } else if (xml.includes('</p:clrMapOvr>')) {
        xml = xml.replace('</p:clrMapOvr>', `</p:clrMapOvr>${transitionXml}`);
      } else if (xml.includes('</p:sld>')) {
        xml = xml.replace('</p:sld>', `${transitionXml}</p:sld>`);
      }
    }

    zip.file(fileName, xml);
  }

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}

/* ============================================================================
   MODE 1: 100% FULLY EDITABLE & UNGROUPABLE PPTX (DEFAULT)
   Every painting, glass panel, logo, title, subtitle, hairline, diamond,
   progress pill, B&W card, photo, and MP4 video is an independent native object!
   ============================================================================ */
async function buildEditableDeck(
  pptx: PptxGenJS,
  slideMeta: SlideTransitionMeta[],
  bgMap: Map<string, HTMLImageElement>,
  bgDataUrlMap: Map<string, string>,
  mirathLogo: HTMLImageElement,
  mirathLogoDataUrl: string,
  ananLogo: HTMLImageElement,
  ananLogoDataUrl: string,
  customEmblemImg: HTMLImageElement | null,
  customEmblemDataUrl: string | null,
  mediaImages: Array<{src: CanvasImageSource; w: number; h: number; ratio: number}>,
  customizations: PresenterCustomizations,
  includeVideos: boolean,
  onProgress?: (percent: number, label: string) => void,
) {
  const glassCache = new Map<string, {dataUrl: string; x: number; y: number; w: number; h: number}>();

  const createEditableShell = (
    slideId: number,
    panelFracW: number,
    panelFracH: number,
    arabicNumber: string,
    showCornerMirathLogo: boolean,
  ) => {
    const slide = pptx.addSlide();
    const bgSrc = SLIDE_BG[slideId] || SLIDE_BG[1];
    const bgImg = bgMap.get(bgSrc)!;

    // 1. Full-bleed background impasto painting (movable/replaceable)
    slide.addImage({
      data: bgDataUrlMap.get(bgSrc)!,
      x: 0,
      y: 0,
      w: SLIDE_W,
      h: SLIDE_H,
      objectName: 'خلفية اللوحة',
    });

    // 2. Standalone frosted glass rounded panel (movable/resizable/deletable)
    const pw = Math.round(STAGE_W * panelFracW);
    const ph = Math.round(STAGE_H * panelFracH);
    const px = Math.round((STAGE_W - pw) / 2);
    const py = Math.round((STAGE_H - ph) / 2);
    const panel = {x: px, y: py, w: pw, h: ph, r: 46};

    const cacheKey = `${slideId}-${pw}-${ph}`;
    let glass = glassCache.get(cacheKey);
    if (!glass) {
      glass = renderStandaloneGlassPanelPng(bgImg, panel);
      glassCache.set(cacheKey, glass);
    }
    slide.addImage({
      data: glass.dataUrl,
      x: toInX(glass.x),
      y: toInY(glass.y),
      w: toInX(glass.w),
      h: toInY(glass.h),
      objectName: 'اللوح الزجاجي الضبابي',
    });

    // 3. Optional custom emblem top-left
    if (customEmblemImg && customEmblemDataUrl && customEmblemImg.naturalHeight > 0) {
      const ch = 60;
      const cw = (customEmblemImg.naturalWidth / customEmblemImg.naturalHeight) * ch;
      slide.addImage({
        data: customEmblemDataUrl,
        x: toInX(42),
        y: toInY(36),
        w: toInX(cw),
        h: toInY(ch),
        objectName: 'شعار مخصص',
      });
    }

    // 4. Separate editable Arabic slide numeral bottom-left
    slide.addText(arabicNumber, {
      x: toInX(36),
      y: toInY(STAGE_H - 64),
      w: toInX(80),
      h: toInY(38),
      fontFace: FONT_UI_NAME,
      fontSize: pxToPt(20),
      color: INK_ROSE_HEX,
      transparency: 24,
      align: 'left',
      valign: 'bottom',
      rtlMode: true,
      margin: 0,
      objectName: 'رقم الشريحة',
    });

    // 5. Standalone borderless Mirath logo top-right inside panel (Slides 2–9)
    if (showCornerMirathLogo && mirathLogo.naturalHeight > 0) {
      const lh = 64;
      const lw = (mirathLogo.naturalWidth / mirathLogo.naturalHeight) * lh;
      slide.addImage({
        data: mirathLogoDataUrl,
        x: toInX(panel.x + panel.w - lw - 42),
        y: toInY(panel.y + 36),
        w: toInX(lw),
        h: toInY(lh),
        objectName: 'شعار برنامج ميراث',
      });
    }

    return {slide, panel};
  };

  // ---------------- SLIDE 1 ----------------
  onProgress?.(26, 'جاري بناء الشريحة ١ بعناصر مستقلة…');
  {
    const {slide, panel} = createEditableShell(1, 0.82, 0.78, '١', false);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    const logoH = 192;
    const logoW = (mirathLogo.naturalWidth / mirathLogo.naturalHeight) * logoH;
    slide.addImage({
      data: mirathLogoDataUrl,
      x: toInX(cx - logoW / 2),
      y: toInY(cy - 275),
      w: toInX(logoW),
      h: toInY(logoH),
      objectName: 'شعار برنامج ميراث',
    });

    slide.addText('برنامج ميراث لحفظ السنة النبوية والمتون العلمية', {
      x: toInX(panel.x + 120),
      y: toInY(cy - 52),
      w: toInX(panel.w - 240),
      h: toInY(220),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(72),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      lineSpacingMultiple: 1.28,
      rtlMode: true,
      margin: 0,
      objectName: 'العنوان الرئيسي',
    });

    slide.addShape('rect', {
      x: toInX(cx - 84),
      y: toInY(cy + 196),
      w: toInX(168),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل أفقي',
    });

    slide.addText('- الفصل الأول لعام ١٤٤٨ هـ', {
      x: toInX(panel.x + 160),
      y: toInY(cy + 224),
      w: toInX(panel.w - 320),
      h: toInY(74),
      fontFace: FONT_EDITORIAL_NAME,
      fontSize: pxToPt(42),
      color: INK_ROSE_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'العنوان الفرعي',
    });

    slide.addNotes('برنامج ميراث لحفظ السنة النبوية والمتون العلمية — الفصل الأول لعام ١٤٤٨ هـ');
    slideMeta.push({});
  }

  // ---------------- SLIDE 2 ----------------
  onProgress?.(34, 'جاري بناء الشريحة ٢ بعناصر مستقلة…');
  {
    const {slide, panel} = createEditableShell(2, 0.78, 0.7, '٢', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    slide.addShape('diamond', {
      x: toInX(cx - 10),
      y: toInY(cy - 122),
      w: toInX(20),
      h: toInY(20),
      fill: {color: 'FFFFFF', transparency: 100},
      line: {color: INK_ROSE_HEX, width: 1.5, transparency: 32},
      objectName: 'معين زخرفي',
    });

    slide.addText('( نور على نور)', {
      x: toInX(panel.x + 80),
      y: toInY(cy - 76),
      w: toInX(panel.w - 160),
      h: toInY(160),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(104),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان الشريحة',
    });

    slide.addShape('rect', {
      x: toInX(cx - 96),
      y: toInY(cy + 100),
      w: toInX(192),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل أفقي',
    });

    slide.addNotes('( نور على نور)');
    slideMeta.push({});
  }

  // ---------------- SLIDE 3 ----------------
  onProgress?.(42, 'جاري بناء الشريحة ٣ بعناصر مستقلة…');
  {
    const {slide, panel} = createEditableShell(3, 0.82, 0.74, '٣', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    const hasCustom = Boolean(customizations.visionText || customizations.missionText);

    slide.addText('رؤية ورسالة', {
      x: toInX(panel.x + 100),
      y: toInY(hasCustom ? cy - 230 : cy - 90),
      w: toInX(panel.w - 200),
      h: toInY(145),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(96),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان الشريحة',
    });

    slide.addShape('rect', {
      x: toInX(cx - 96),
      y: toInY(hasCustom ? cy - 72 : cy + 76),
      w: toInX(192),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل أفقي',
    });

    if (hasCustom) {
      const gap = 36;
      const cardW = (panel.w - 220 - gap) / 2;
      const cardH = 260;
      const topY = cy - 22;

      const addCard = (x: number, heading: string, body: string, cardName: string) => {
        slide.addShape('roundRect', {
          x: toInX(x),
          y: toInY(topY),
          w: toInX(cardW),
          h: toInY(cardH),
          rectRadius: 0.14,
          fill: {color: 'FFFFFF', transparency: 64},
          line: {color: 'FFFFFF', width: 1, transparency: 40},
          objectName: `بطاقة ${cardName}`,
        });
        slide.addText(heading, {
          x: toInX(x + 28),
          y: toInY(topY + 26),
          w: toInX(cardW - 56),
          h: toInY(58),
          fontFace: FONT_DISPLAY_NAME,
          fontSize: pxToPt(36),
          bold: true,
          color: INK_ROSE_HEX,
          align: 'center',
          valign: 'middle',
          rtlMode: true,
          margin: 0,
          objectName: `عنوان ${cardName}`,
        });
        slide.addText(body || '—', {
          x: toInX(x + 32),
          y: toInY(topY + 94),
          w: toInX(cardW - 64),
          h: toInY(cardH - 118),
          fontFace: FONT_EDITORIAL_NAME,
          fontSize: pxToPt(28),
          color: INK_BODY_HEX,
          align: 'center',
          valign: 'top',
          lineSpacingMultiple: 1.4,
          rtlMode: true,
          margin: 0,
          objectName: `نص ${cardName}`,
        });
      };

      addCard(panel.x + 110 + cardW + gap, 'الرؤية', customizations.visionText, 'الرؤية');
      addCard(panel.x + 110, 'الرسالة', customizations.missionText, 'الرسالة');
    }

    slide.addNotes('رؤية ورسالة');
    slideMeta.push({});
  }

  // ---------------- SLIDE 4 (Fully editable video frame + real hyperlink or local video) ----------------
  onProgress?.(50, 'جاري بناء الشريحة ٤ بعناصر مستقلة…');
  {
    const savedVideo = await loadSlideVideo().catch(() => null);
    const activeUrl = savedVideo?.url || DEFAULT_VIDEO_URL;
    const {slide, panel} = createEditableShell(4, 0.86, 0.84, '٤', true);
    const cx = panel.x + panel.w / 2;

    slide.addText('عرض فيديو إحصائية البرنامج', {
      x: toInX(panel.x + 100),
      y: toInY(panel.y + 52),
      w: toInX(panel.w - 200),
      h: toInY(86),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(56),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان الشريحة',
    });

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

    if (canEmbedLocalBlob && savedVideo?.blob) {
      const localUrl = URL.createObjectURL(savedVideo.blob);
      const poster = await captureVideoPoster(localUrl, 1280, 720).catch(() => null);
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
        objectName: 'فيديو إحصائية البرنامج',
      });
    } else {
      // Independent native editable shapes for the video launcher card
      slide.addShape('roundRect', {
        x: toInX(boxX),
        y: toInY(boxY),
        w: toInX(boxW),
        h: toInY(boxH),
        rectRadius: 0.06,
        fill: {color: INK_PRIMARY_HEX},
        line: {color: 'FFFFFF', width: 1.5, transparency: 72},
        shadow: {type: 'outer', blur: 20, offset: 8, angle: 90, color: '241710', opacity: 0.28},
        hyperlink: {url: activeUrl, tooltip: 'فتح عرض فيديو إحصائية البرنامج'},
        objectName: 'إطار الفيديو',
      });

      const playR = 64;
      slide.addShape('ellipse', {
        x: toInX(cx - playR),
        y: toInY(boxY + boxH / 2 - 26 - playR),
        w: toInX(playR * 2),
        h: toInY(playR * 2),
        fill: {color: 'FCF8F2', transparency: 82},
        line: {color: 'FFFFFF', width: 2, transparency: 45},
        hyperlink: {url: activeUrl, tooltip: 'تشغيل الفيديو'},
        objectName: 'دائرة زر التشغيل',
      });

      slide.addShape('triangle', {
        x: toInX(cx - 22),
        y: toInY(boxY + boxH / 2 - 26 - 24),
        w: toInX(52),
        h: toInY(48),
        rotate: 90,
        fill: {color: 'FAF6EF'},
        line: {color: 'FAF6EF', transparency: 100},
        hyperlink: {url: activeUrl, tooltip: 'تشغيل الفيديو'},
        objectName: 'رمز التشغيل',
      });

      slide.addText('اضغط لتشغيل عرض فيديو إحصائية البرنامج', {
        x: toInX(boxX + 60),
        y: toInY(boxY + boxH / 2 + 64),
        w: toInX(boxW - 120),
        h: toInY(50),
        fontFace: FONT_UI_NAME,
        fontSize: pxToPt(30),
        bold: true,
        color: 'FAF6EF',
        align: 'center',
        valign: 'middle',
        rtlMode: true,
        hyperlink: {url: activeUrl},
        margin: 0,
        objectName: 'عنوان رابط الفيديو',
      });

      slide.addText(activeUrl, {
        x: toInX(boxX + 60),
        y: toInY(boxY + boxH / 2 + 114),
        w: toInX(boxW - 120),
        h: toInY(40),
        fontFace: FONT_UI_NAME,
        fontSize: pxToPt(20),
        color: 'F4DBE0',
        align: 'center',
        valign: 'middle',
        hyperlink: {url: activeUrl},
        margin: 0,
        objectName: 'رابط الفيديو المباشر',
      });
    }

    slide.addNotes(`عرض فيديو إحصائية البرنامج\nالرابط المباشر: ${activeUrl}`);
    slideMeta.push({autoPlayVideo: Boolean(canEmbedLocalBlob)});
  }

  // ---------------- SLIDE 5 ----------------
  onProgress?.(58, 'جاري بناء الشريحة ٥ بعناصر مستقلة…');
  {
    const {slide, panel} = createEditableShell(5, 0.78, 0.7, '٥', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    slide.addShape('rect', {
      x: toInX(cx - 38),
      y: toInY(cy - 102),
      w: toInX(76),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل علوي',
    });

    slide.addText('رحيق المتون', {
      x: toInX(panel.x + 80),
      y: toInY(cy - 76),
      w: toInX(panel.w - 160),
      h: toInY(160),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(106),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان الشريحة',
    });

    slide.addShape('rect', {
      x: toInX(cx - 96),
      y: toInY(cy + 102),
      w: toInX(192),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل سفلي',
    });

    slide.addNotes('رحيق المتون');
    slideMeta.push({});
  }

  // ---------------- SLIDE 6 ----------------
  onProgress?.(64, 'جاري بناء الشريحة ٦ بعناصر مستقلة…');
  {
    const {slide, panel} = createEditableShell(6, 0.8, 0.72, '٦', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;

    slide.addText('رسالة غرس', {
      x: toInX(panel.x + 80),
      y: toInY(cy - 134),
      w: toInX(panel.w - 160),
      h: toInY(138),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(94),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان الشريحة',
    });

    slide.addShape('rect', {
      x: toInX(cx - 84),
      y: toInY(cy + 18),
      w: toInX(168),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل أفقي',
    });

    slide.addText('" صدى التجارب"', {
      x: toInX(panel.x + 120),
      y: toInY(cy + 44),
      w: toInX(panel.w - 240),
      h: toInY(96),
      fontFace: FONT_EDITORIAL_NAME,
      fontSize: pxToPt(62),
      color: INK_ROSE_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'الاقتباس',
    });

    slide.addNotes('رسالة غرس — " صدى التجارب"');
    slideMeta.push({});
  }

  // ---------------- SLIDE 7 (Every honoring row, diamond, hairline & word is independent!) ----------------
  onProgress?.(71, 'جاري بناء شريحة حصاد الغراس بعناصر مستقلة…');
  {
    const {slide, panel} = createEditableShell(7, 0.9, 0.82, '٧', true);
    const padX = 82;
    const innerW = panel.w - padX * 2;
    const cy = panel.y + panel.h / 2;

    // Right column (RTL): Title + hairline + تكريم
    const titleColW = innerW * 0.24;
    const titleRightX = panel.x + panel.w - padX;
    const titleLeftX = titleRightX - titleColW;

    slide.addText('حصاد الغراس', {
      x: toInX(titleLeftX - 10),
      y: toInY(cy - 150),
      w: toInX(titleColW + 10),
      h: toInY(190),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(70),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'right',
      valign: 'middle',
      lineSpacingMultiple: 1.2,
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان حصاد الغراس',
    });

    slide.addShape('rect', {
      x: toInX(titleRightX - 118),
      y: toInY(cy + 58),
      w: toInX(118),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل العنوان',
    });

    slide.addText('تكريم', {
      x: toInX(titleLeftX),
      y: toInY(cy + 74),
      w: toInX(titleColW),
      h: toInY(68),
      fontFace: FONT_EDITORIAL_NAME,
      fontSize: pxToPt(44),
      color: INK_ROSE_HEX,
      align: 'right',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان تكريم',
    });

    // Center vertical hairline divider
    const dividerX = titleLeftX - 44;
    const dividerH = panel.h * 0.68;
    slide.addShape('rect', {
      x: toInX(dividerX),
      y: toInY(cy - dividerH / 2),
      w: toInX(2.2),
      h: toInY(dividerH),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'الفاصل العمودي',
    });

    // Left column (RTL): 6 completely separate editable rows!
    const listRightX = dividerX - 54;
    const listLeftX = panel.x + padX;
    const listW = listRightX - listLeftX;
    const rowCount = HONORING_ITEMS.length;
    const rowStep = Math.min(108, (panel.h - 170) / rowCount);
    const listStartY = cy - ((rowCount - 1) * rowStep) / 2;

    HONORING_ITEMS.forEach((item, idx) => {
      const rowY = listStartY + idx * rowStep;

      // Separate hollow rose diamond shape
      slide.addShape('diamond', {
        x: toInX(listRightX - 18),
        y: toInY(rowY - 9),
        w: toInX(18),
        h: toInY(18),
        fill: {color: 'FFFFFF', transparency: 100},
        line: {color: INK_ROSE_HEX, width: 1.5},
        objectName: `معين ${idx + 1}`,
      });

      // Separate editable rich-run text box (bold espresso title + rose dash + rose-coral description all inline on one crisp flow!)
      const runs: PptxGenJS.TextProps[] = [
        {
          text: item.title,
          options: {
            fontFace: FONT_DISPLAY_NAME,
            fontSize: pxToPt(31),
            bold: true,
            color: INK_PRIMARY_HEX,
          },
        },
      ];
      if (item.subtitle) {
        runs.push(
          {
            text: '  —  ',
            options: {
              fontFace: FONT_EDITORIAL_NAME,
              fontSize: pxToPt(25),
              color: INK_ROSE_HEX,
              transparency: 42,
            },
          },
          {
            text: item.subtitle,
            options: {
              fontFace: FONT_EDITORIAL_NAME,
              fontSize: pxToPt(25),
              bold: false,
              color: INK_ROSE_HEX,
            },
          },
        );
      }

      slide.addText(runs, {
        x: toInX(listLeftX),
        y: toInY(rowY - rowStep * 0.44),
        w: toInX(listW - 36),
        h: toInY(rowStep * 0.88),
        align: 'right',
        valign: 'middle',
        lineSpacingMultiple: 1.18,
        rtlMode: true,
        margin: 0,
        objectName: `فقرة تكريم ${idx + 1}`,
      });

      if (idx < rowCount - 1) {
        slide.addShape('rect', {
          x: toInX(listLeftX),
          y: toInY(rowY + rowStep / 2),
          w: toInX(listW),
          h: toInY(1.6),
          fill: {color: INK_ROSE_HEX, transparency: 72},
          line: {color: INK_ROSE_HEX, transparency: 100},
          objectName: `فاصل فقرة ${idx + 1}`,
        });
      }
    });

    const notes = [
      'حصاد الغراس — تكريم',
      ...HONORING_ITEMS.map((it) => (it.subtitle ? `- ${it.title} — ${it.subtitle}` : `- ${it.title}`)),
    ].join('\n');
    slide.addNotes(notes);
    slideMeta.push({});
  }

  // ---------------- SLIDE 8 (Single seamless looping Coverflow motion video + fully editable title/logo/glass!) ----------------
  onProgress?.(82, 'جاري تضمين عرض الأجواء المتحرك التلقائي…');
  {
    const {slide, panel} = createEditableShell(8, 0.9, 0.86, '٨', true);
    const padX = 84;
    const padY = 48;
    const titleColW = Math.round(panel.w * 0.29);
    const titleRightX = panel.x + panel.w - padX;
    const centerY = panel.y + panel.h / 2;

    // Separate editable title text box
    slide.addText('لقطات من\nأجواء البرنامج', {
      x: toInX(titleRightX - titleColW),
      y: toInY(centerY - 110),
      w: toInX(titleColW),
      h: toInY(190),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(66),
      bold: true,
      color: INK_PRIMARY_HEX,
      align: 'right',
      valign: 'middle',
      lineSpacingMultiple: 1.24,
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان لقطات الأجواء',
    });

    // Separate movable hairline rule
    const ruleY = centerY + 100;
    slide.addShape('rect', {
      x: toInX(titleRightX - 144),
      y: toInY(ruleY),
      w: toInX(144),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل الأجواء',
    });

    if (includeVideos) {
      // Single seamless 30.27s looping H.264 MP4 containing all 5 moments, B&W-to-color Coverflow cards & synced RTL ribbon!
      const [reelDataUrl, reelPoster] = await Promise.all([
        fetchAsDataUrl(REEL_MOTION_SRC, 'video/mp4'),
        captureVideoPoster(REEL_MOTION_SRC, REEL_MOTION_RECT.w, REEL_MOTION_RECT.h).catch(() => null),
      ]);
      slide.addMedia({
        type: 'video',
        data: reelDataUrl,
        extn: 'mp4',
        cover: reelPoster?.dataUrl,
        x: toInX(REEL_MOTION_RECT.x),
        y: toInY(REEL_MOTION_RECT.y),
        w: toInX(REEL_MOTION_RECT.w),
        h: toInY(REEL_MOTION_RECT.h),
        objectName: 'شريط لقطات الأجواء المتحرك',
      });
    } else {
      // Static editable Coverflow showcase (when videos are excluded)
      const activeIndex = 4;
      const ribbonY = ruleY + 34;
      let cursorRight = titleRightX;
      const pillH = 12;
      const pillGap = 14;
      for (let i = 0; i < REEL_ITEMS.length; i++) {
        const isPast = i < activeIndex;
        const isCurrent = i === activeIndex;
        const pillW = isCurrent ? 88 : 16;
        const px = cursorRight - pillW;
        slide.addShape(isCurrent ? 'roundRect' : 'ellipse', {
          x: toInX(px),
          y: toInY(ribbonY),
          w: toInX(pillW),
          h: toInY(pillH),
          ...(isCurrent ? {rectRadius: 0.5} : {}),
          fill: {
            color: isCurrent ? INK_PRIMARY_HEX : isPast ? INK_ROSE_HEX : INK_PRIMARY_HEX,
            transparency: isCurrent ? 0 : isPast ? 32 : 76,
          },
          line: {color: INK_ROSE_HEX, transparency: 100},
          objectName: `مؤشر اللقطة ${i + 1}`,
        });
        cursorRight = px - pillGap;
      }

      const galleryLeft = panel.x + padX;
      const galleryW = panel.w - padX * 2 - titleColW - 44;
      const galleryCenterX = galleryLeft + galleryW / 2;
      const galleryH = panel.h - padY * 2;
      const baseCardH = galleryH * 0.82;
      const order = REEL_ITEMS.map((_, idx) => ({
        idx,
        offset: getCircularOffset(idx, activeIndex, REEL_ITEMS.length),
      })).sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));

      for (const {idx, offset} of order) {
        const media = mediaImages[idx];
        const absOffset = Math.abs(offset);
        const isCurrent = offset === 0;
        const scale = isCurrent ? 1 : absOffset === 1 ? 0.78 : 0.6;
        const cardH = baseCardH * scale;
        const cardW = Math.min(cardH * media.ratio, galleryW * 0.56 * scale);
        const actualCardH = cardW / media.ratio;
        const shiftFrac =
          offset === 0 ? 0 : offset === 1 ? -0.64 : offset === -1 ? 0.64 : offset === 2 ? -1.08 : 1.08;
        const cx = galleryCenterX + shiftFrac * cardW * (1 / scale) * 0.88;
        const x = cx - cardW / 2;
        const y = centerY - actualCardH / 2;
        const radius = Math.round(30 * scale);
        const cardPng = renderStandaloneCardPng(media.src, media.w, media.h, cardW, actualCardH, radius, {
          grayscale: !isCurrent,
          blurFactor: isCurrent ? 1 : absOffset === 1 ? 2.0 : 3.8,
          veilAlpha: isCurrent ? 0 : absOffset === 1 ? 0.14 : 0.24,
          opacity: isCurrent ? 1 : absOffset === 1 ? 0.82 : 0.46,
          shadowBlur: isCurrent ? 42 : 24,
        });
        slide.addImage({
          data: cardPng.dataUrl,
          x: toInX(x - cardPng.pad),
          y: toInY(y - cardPng.pad),
          w: toInX(cardPng.outW),
          h: toInY(cardPng.outH),
          objectName: isCurrent ? 'صورة الأجواء' : `معاينة جانبية ${idx + 1}`,
        });
      }
    }

    slide.addNotes(
      includeVideos
        ? 'لقطات من أجواء البرنامج — عرض متحرك تلقائي ومتكرر بدون صوت يضم جميع المقاطع والصور بسلاسة.'
        : 'لقطات من أجواء البرنامج',
    );
    slideMeta.push(includeVideos ? {autoPlayVideo: true, loopVideo: true} : {});
  }

  // ---------------- SLIDE 9 ----------------
  onProgress?.(94, 'جاري بناء شريحة الشكر الختامي بعناصر مستقلة…');
  {
    const {slide, panel} = createEditableShell(9, 0.84, 0.82, '٩', true);
    const cx = panel.x + panel.w / 2;

    slide.addText('شكر خاص', {
      x: toInX(panel.x + 120),
      y: toInY(panel.y + 66),
      w: toInX(panel.w - 240),
      h: toInY(84),
      fontFace: FONT_DISPLAY_NAME,
      fontSize: pxToPt(66),
      bold: true,
      color: INK_ROSE_HEX,
      align: 'center',
      valign: 'middle',
      rtlMode: true,
      margin: 0,
      objectName: 'عنوان شكر خاص',
    });

    const ananH = 66;
    const ananW = (ananLogo.naturalWidth / ananLogo.naturalHeight) * ananH;
    slide.addImage({
      data: ananLogoDataUrl,
      x: toInX(cx - ananW / 2),
      y: toInY(panel.y + 162),
      w: toInX(ananW),
      h: toInY(ananH),
      objectName: 'شعار جمعية عنان',
    });

    slide.addShape('rect', {
      x: toInX(cx - 84),
      y: toInY(panel.y + 260),
      w: toInX(168),
      h: toInY(2.2),
      fill: {color: INK_ROSE_HEX, transparency: 64},
      line: {color: INK_ROSE_HEX, transparency: 100},
      objectName: 'فاصل أفقي',
    });

    const textW = Math.min(1200, panel.w - 220);
    const textX = cx - textW / 2;

    slide.addText(GRATITUDE_P1, {
      x: toInX(textX),
      y: toInY(panel.y + 324),
      w: toInX(textW),
      h: toInY(215),
      fontFace: FONT_EDITORIAL_NAME,
      fontSize: pxToPt(31),
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      lineSpacingMultiple: 1.55,
      rtlMode: true,
      margin: 0,
      objectName: 'فقرة الشكر الأولى',
    });

    slide.addText(GRATITUDE_P2, {
      x: toInX(textX),
      y: toInY(panel.y + 558),
      w: toInX(textW),
      h: toInY(245),
      fontFace: FONT_EDITORIAL_NAME,
      fontSize: pxToPt(31),
      color: INK_PRIMARY_HEX,
      align: 'center',
      valign: 'middle',
      lineSpacingMultiple: 1.55,
      rtlMode: true,
      margin: 0,
      objectName: 'فقرة الشكر الثانية',
    });

    slide.addNotes(`شكر خاص لجمعية عنان\n\n${GRATITUDE_P1}\n\n${GRATITUDE_P2}`);
    slideMeta.push({});
  }
}

/* ============================================================================
   MODE 2: PIXEL-LOCKED RETINA 2x VISUAL MODE
   Dual-layer JPEG glass bg + 2880x1620 lossless transparent PNG text/logo layer
   (looks 100% identical on devices without Thmanyah fonts installed!)
   ============================================================================ */
async function buildVisualDeck(
  pptx: PptxGenJS,
  slideMeta: SlideTransitionMeta[],
  bgMap: Map<string, HTMLImageElement>,
  mirathLogo: HTMLImageElement,
  ananLogo: HTMLImageElement,
  customEmblemImg: HTMLImageElement | null,
  mediaImages: Array<{src: CanvasImageSource; w: number; h: number; ratio: number}>,
  customizations: PresenterCustomizations,
  includeVideos: boolean,
  onProgress?: (percent: number, label: string) => void,
) {
  try {
    await Promise.all([
      document.fonts.load(`700 64px "${FONT_DISPLAY_NAME}"`),
      document.fonts.load(`500 40px "${FONT_EDITORIAL_NAME}"`),
      document.fonts.load(`500 24px "${FONT_UI_NAME}"`),
    ]);
    await document.fonts.ready;
  } catch {
    // Continue gracefully
  }

  const createLayered = (
    slideId: number,
    panelFracW: number,
    panelFracH: number,
    arabicNumber: string,
    showCornerMirathLogo: boolean,
  ) => {
    const bgImg = bgMap.get(SLIDE_BG[slideId] || SLIDE_BG[1])!;
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = STAGE_W;
    bgCanvas.height = STAGE_H;
    const bgCtx = bgCanvas.getContext('2d')!;
    drawImageCover(bgCtx, bgImg, bgImg.naturalWidth, bgImg.naturalHeight, 0, 0, STAGE_W, STAGE_H);

    const pw = Math.round(STAGE_W * panelFracW);
    const ph = Math.round(STAGE_H * panelFracH);
    const px = Math.round((STAGE_W - pw) / 2);
    const py = Math.round((STAGE_H - ph) / 2);
    const panel = {x: px, y: py, w: pw, h: ph, r: 46};

    bgCtx.save();
    drawRoundedRectPath(bgCtx, px, py, pw, ph, panel.r);
    bgCtx.shadowColor = 'rgba(24, 30, 26, 0.18)';
    bgCtx.shadowBlur = 72;
    bgCtx.shadowOffsetY = 26;
    bgCtx.fillStyle = 'rgba(255,255,255,0.01)';
    bgCtx.fill();
    bgCtx.restore();

    bgCtx.save();
    drawRoundedRectPath(bgCtx, px, py, pw, ph, panel.r);
    bgCtx.clip();
    bgCtx.drawImage(renderBlurredBackground(bgImg, bgImg.naturalWidth, bgImg.naturalHeight, STAGE_W, STAGE_H, 4), 0, 0);
    const grad = bgCtx.createLinearGradient(px, py, px + pw * 0.85, py + ph);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.55, 'rgba(252, 250, 246, 0.58)');
    grad.addColorStop(1, 'rgba(248, 245, 238, 0.64)');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(px, py, pw, ph);
    bgCtx.restore();

    const fgCanvas = document.createElement('canvas');
    fgCanvas.width = Math.round(STAGE_W * FG_SCALE);
    fgCanvas.height = Math.round(STAGE_H * FG_SCALE);
    const fgCtx = fgCanvas.getContext('2d')!;
    fgCtx.scale(FG_SCALE, FG_SCALE);

    fgCtx.save();
    drawRoundedRectPath(fgCtx, px, py, pw, ph, panel.r);
    fgCtx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    fgCtx.lineWidth = 2;
    fgCtx.stroke();
    fgCtx.restore();

    if (customEmblemImg && customEmblemImg.naturalHeight > 0) {
      const ch = 60;
      const cw = (customEmblemImg.naturalWidth / customEmblemImg.naturalHeight) * ch;
      fgCtx.drawImage(customEmblemImg, 42, 36, cw, ch);
    }

    fgCtx.save();
    fgCtx.direction = 'rtl';
    fgCtx.font = `500 20px ${FONT_UI}`;
    fgCtx.fillStyle = 'rgba(164, 71, 86, 0.78)';
    fgCtx.textAlign = 'left';
    fgCtx.textBaseline = 'bottom';
    fgCtx.fillText(arabicNumber, 44, STAGE_H - 30);
    fgCtx.restore();

    if (showCornerMirathLogo && mirathLogo.naturalHeight > 0) {
      const lh = 64;
      const lw = (mirathLogo.naturalWidth / mirathLogo.naturalHeight) * lh;
      fgCtx.save();
      fgCtx.globalAlpha = 0.94;
      fgCtx.drawImage(mirathLogo, px + pw - lw - 42, py + 36, lw, lh);
      fgCtx.restore();
    }

    return {bgCanvas, fgCanvas, bgCtx, fgCtx, panel};
  };

  const addLayeredSlide = (
    bgCanvas: HTMLCanvasElement,
    fgCanvas: HTMLCanvasElement,
    meta: SlideTransitionMeta = {},
    notes?: string,
  ) => {
    const slide = pptx.addSlide();
    slide.addImage({data: bgCanvas.toDataURL('image/jpeg', 0.96), x: 0, y: 0, w: SLIDE_W, h: SLIDE_H});
    slide.addImage({data: fgCanvas.toDataURL('image/png'), x: 0, y: 0, w: SLIDE_W, h: SLIDE_H});
    if (notes) slide.addNotes(notes);
    slideMeta.push(meta);
    return slide;
  };

  // Slide 1
  onProgress?.(28, 'جاري تصدير الشريحة ١ بدقة Retina…');
  {
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(1, 0.82, 0.78, '١', false);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    const logoH = 192;
    const logoW = (mirathLogo.naturalWidth / mirathLogo.naturalHeight) * logoH;
    fgCtx.drawImage(mirathLogo, cx - logoW / 2, cy - 265, logoW, logoH);
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'center';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 72px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    const lines = wrapTextLines(fgCtx, 'برنامج ميراث لحفظ السنة النبوية والمتون العلمية', panel.w - 220);
    lines.forEach((line, idx) => fgCtx.fillText(line, cx, cy + 28 + idx * 102));
    const ruleY = cy + 28 + (lines.length - 1) * 102 + 82;
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(cx - 84, ruleY, 168, 2);
    fgCtx.font = `500 42px ${FONT_EDITORIAL}`;
    fgCtx.fillStyle = INK_ROSE;
    fgCtx.fillText('- الفصل الأول لعام ١٤٤٨ هـ', cx, ruleY + 62);
    addLayeredSlide(bgCanvas, fgCanvas);
  }

  // Slide 2
  onProgress?.(36, 'جاري تصدير الشريحة ٢…');
  {
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(2, 0.78, 0.7, '٢', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    drawDiamond(fgCtx, cx, cy - 110, 14, 'rgba(164, 71, 86, 0.68)', undefined, 2);
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'center';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 104px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    fgCtx.fillText('( نور على نور)', cx, cy + 4);
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(cx - 96, cy + 98, 192, 2);
    addLayeredSlide(bgCanvas, fgCanvas);
  }

  // Slide 3
  onProgress?.(44, 'جاري تصدير الشريحة ٣…');
  {
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(3, 0.82, 0.74, '٣', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    const hasCustom = Boolean(customizations.visionText || customizations.missionText);
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'center';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 96px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    fgCtx.fillText('رؤية ورسالة', cx, hasCustom ? cy - 155 : cy - 16);
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(cx - 96, hasCustom ? cy - 72 : cy + 72, 192, 2);
    if (hasCustom) {
      const cardGap = 36;
      const cardW = (panel.w - 220 - cardGap) / 2;
      const cardH = 260;
      const topY = cy - 22;
      const drawCard = (x: number, heading: string, body: string) => {
        fgCtx.save();
        drawRoundedRectPath(fgCtx, x, topY, cardW, cardH, 26);
        fgCtx.fillStyle = 'rgba(255,255,255,0.36)';
        fgCtx.fill();
        fgCtx.strokeStyle = 'rgba(255,255,255,0.62)';
        fgCtx.stroke();
        fgCtx.font = `700 36px ${FONT_DISPLAY}`;
        fgCtx.fillStyle = INK_ROSE;
        fgCtx.fillText(heading, x + cardW / 2, topY + 60);
        fgCtx.font = `400 28px ${FONT_EDITORIAL}`;
        fgCtx.fillStyle = INK_BODY;
        wrapTextLines(fgCtx, body || '—', cardW - 60)
          .slice(0, 4)
          .forEach((ln, idx) => fgCtx.fillText(ln, x + cardW / 2, topY + 124 + idx * 42));
        fgCtx.restore();
      };
      drawCard(panel.x + 110 + cardW + cardGap, 'الرؤية', customizations.visionText);
      drawCard(panel.x + 110, 'الرسالة', customizations.missionText);
    }
    addLayeredSlide(bgCanvas, fgCanvas);
  }

  // Slide 4
  onProgress?.(52, 'جاري تصدير الشريحة ٤…');
  {
    const savedVideo = await loadSlideVideo().catch(() => null);
    const activeUrl = savedVideo?.url || DEFAULT_VIDEO_URL;
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(4, 0.86, 0.84, '٤', true);
    const cx = panel.x + panel.w / 2;
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'center';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 56px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    fgCtx.fillText('عرض فيديو إحصائية البرنامج', cx, panel.y + 94);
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
    fgCtx.save();
    drawRoundedRectPath(fgCtx, boxX, boxY, boxW, boxH, 34);
    fgCtx.fillStyle = INK_PRIMARY;
    fgCtx.fill();
    fgCtx.restore();
    fgCtx.save();
    fgCtx.beginPath();
    fgCtx.arc(cx, boxY + boxH / 2 - 22, 64, 0, Math.PI * 2);
    fgCtx.fillStyle = 'rgba(252,248,242,0.18)';
    fgCtx.fill();
    fgCtx.strokeStyle = 'rgba(255,255,255,0.55)';
    fgCtx.lineWidth = 2.5;
    fgCtx.stroke();
    fgCtx.beginPath();
    fgCtx.moveTo(cx - 16, boxY + boxH / 2 - 48);
    fgCtx.lineTo(cx - 16, boxY + boxH / 2 + 4);
    fgCtx.lineTo(cx + 28, boxY + boxH / 2 - 22);
    fgCtx.closePath();
    fgCtx.fillStyle = '#FAF6EF';
    fgCtx.fill();
    fgCtx.font = `600 30px ${FONT_UI}`;
    fgCtx.fillStyle = 'rgba(250,246,239,0.95)';
    fgCtx.fillText('اضغط لتشغيل عرض فيديو إحصائية البرنامج', cx, boxY + boxH / 2 + 86);
    fgCtx.direction = 'ltr';
    fgCtx.font = `400 20px ${FONT_UI}`;
    fgCtx.fillStyle = 'rgba(244,219,224,0.85)';
    fgCtx.fillText(activeUrl, cx, boxY + boxH / 2 + 126);
    fgCtx.restore();

    const slide = addLayeredSlide(bgCanvas, fgCanvas, {}, `الرابط المباشر: ${activeUrl}`);
    slide.addShape('rect', {
      x: toInX(boxX),
      y: toInY(boxY),
      w: toInX(boxW),
      h: toInY(boxH),
      fill: {color: 'FFFFFF', transparency: 100},
      line: {color: 'FFFFFF', transparency: 100},
      hyperlink: {url: activeUrl, tooltip: 'فتح عرض فيديو إحصائية البرنامج'},
    });
  }

  // Slide 5
  onProgress?.(59, 'جاري تصدير الشريحة ٥…');
  {
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(5, 0.78, 0.7, '٥', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(cx - 38, cy - 102, 76, 2);
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'center';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 106px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    fgCtx.fillText('رحيق المتون', cx, cy + 4);
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(cx - 96, cy + 102, 192, 2);
    addLayeredSlide(bgCanvas, fgCanvas);
  }

  // Slide 6
  onProgress?.(65, 'جاري تصدير الشريحة ٦…');
  {
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(6, 0.8, 0.72, '٦', true);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'center';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 94px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    fgCtx.fillText('رسالة غرس', cx, cy - 64);
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(cx - 84, cy + 16, 168, 2);
    fgCtx.font = `500 62px ${FONT_EDITORIAL}`;
    fgCtx.fillStyle = INK_ROSE;
    fgCtx.fillText('" صدى التجارب"', cx, cy + 88);
    addLayeredSlide(bgCanvas, fgCanvas);
  }

  // Slide 7
  onProgress?.(72, 'جاري تصدير شريحة حصاد الغراس…');
  {
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(7, 0.9, 0.82, '٧', true);
    const padX = 82;
    const innerW = panel.w - padX * 2;
    const cy = panel.y + panel.h / 2;
    const titleColW = innerW * 0.24;
    const titleRightX = panel.x + panel.w - padX;
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'right';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 72px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    const hLines = wrapTextLines(fgCtx, 'حصاد الغراس', titleColW + 10);
    const hStartY = cy - (hLines.length * 86) / 2 - 20;
    hLines.forEach((ln, idx) => fgCtx.fillText(ln, titleRightX, hStartY + idx * 86));
    const ruleY = hStartY + hLines.length * 86 + 2;
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(titleRightX - 118, ruleY, 118, 2);
    fgCtx.font = `500 44px ${FONT_EDITORIAL}`;
    fgCtx.fillStyle = INK_ROSE;
    fgCtx.fillText('تكريم', titleRightX, ruleY + 52);
    const dividerX = titleRightX - titleColW - 44;
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(dividerX, cy - (panel.h * 0.68) / 2, 2, panel.h * 0.68);
    const listRightX = dividerX - 54;
    const listLeftX = panel.x + padX;
    const listW = listRightX - listLeftX;
    const rowStep = Math.min(104, (panel.h - 190) / HONORING_ITEMS.length);
    const listStartY = cy - ((HONORING_ITEMS.length - 1) * rowStep) / 2;
    HONORING_ITEMS.forEach((item, idx) => {
      const rowY = listStartY + idx * rowStep;
      drawDiamond(fgCtx, listRightX - 10, rowY, 15, INK_ROSE, undefined, 2.2);
      const textStartX = listRightX - 40;
      fgCtx.font = `700 32px ${FONT_DISPLAY}`;
      fgCtx.fillStyle = INK_PRIMARY;
      fgCtx.fillText(item.title, textStartX, rowY);
      const titleW = fgCtx.measureText(item.title).width;
      if (item.subtitle) {
        const dashX = textStartX - titleW - 14;
        fgCtx.font = `400 26px ${FONT_EDITORIAL}`;
        fgCtx.fillStyle = RULE_ROSE;
        fgCtx.fillText('—', dashX, rowY);
        const subX = dashX - fgCtx.measureText('—').width - 14;
        fgCtx.font = `500 26px ${FONT_EDITORIAL}`;
        fgCtx.fillStyle = INK_ROSE;
        const subLines = wrapTextLines(fgCtx, item.subtitle, Math.max(120, subX - listLeftX));
        if (subLines.length === 1) {
          fgCtx.fillText(subLines[0], subX, rowY);
        } else {
          subLines.slice(0, 2).forEach((ln, li) => fgCtx.fillText(ln, subX, rowY + (li === 0 ? -15 : 19)));
        }
      }
      if (idx < HONORING_ITEMS.length - 1) {
        const lineY = rowY + rowStep / 2;
        const hGrad = fgCtx.createLinearGradient(listRightX, lineY, listLeftX, lineY);
        hGrad.addColorStop(0, RULE_ROSE);
        hGrad.addColorStop(1, 'rgba(164, 71, 86, 0.05)');
        fgCtx.fillStyle = hGrad;
        fgCtx.fillRect(listLeftX, lineY, listW, 1.5);
      }
    });
    addLayeredSlide(bgCanvas, fgCanvas);
  }

  // Slide 8 (Single seamless looping Coverflow motion video)
  onProgress?.(82, 'جاري تضمين عرض الأجواء المتحرك التلقائي…');
  {
    const {bgCanvas, fgCanvas, bgCtx, fgCtx, panel} = createLayered(8, 0.9, 0.86, '٨', true);
    const padX = 84;
    const titleColW = Math.round(panel.w * 0.29);
    const titleRightX = panel.x + panel.w - padX;
    const centerY = panel.y + panel.h / 2;
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'right';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 66px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_PRIMARY;
    fgCtx.fillText('لقطات من', titleRightX, centerY - 52);
    fgCtx.fillText('أجواء البرنامج', titleRightX, centerY + 36);
    const ruleY = centerY + 90;
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(titleRightX - 144, ruleY, 144, 2);

    if (includeVideos) {
      const [reelDataUrl, reelPoster] = await Promise.all([
        fetchAsDataUrl(REEL_MOTION_SRC, 'video/mp4'),
        captureVideoPoster(REEL_MOTION_SRC, REEL_MOTION_RECT.w, REEL_MOTION_RECT.h).catch(() => null),
      ]);
      const slide = addLayeredSlide(
        bgCanvas,
        fgCanvas,
        {autoPlayVideo: true, loopVideo: true},
        'لقطات من أجواء البرنامج — عرض متحرك تلقائي ومتكرر بدون صوت.',
      );
      slide.addMedia({
        type: 'video',
        data: reelDataUrl,
        extn: 'mp4',
        cover: reelPoster?.dataUrl,
        x: toInX(REEL_MOTION_RECT.x),
        y: toInY(REEL_MOTION_RECT.y),
        w: toInX(REEL_MOTION_RECT.w),
        h: toInY(REEL_MOTION_RECT.h),
      });
    } else {
      const activeIndex = 4;
      let cursorRight = titleRightX;
      for (let i = 0; i < REEL_ITEMS.length; i++) {
        const pillW = i === activeIndex ? 88 : 16;
        const px = cursorRight - pillW;
        fgCtx.save();
        drawRoundedRectPath(fgCtx, px, ruleY + 34, pillW, 12, 6);
        if (i === activeIndex) {
          const g = fgCtx.createLinearGradient(px + pillW, 0, px, 0);
          g.addColorStop(0, INK_PRIMARY);
          g.addColorStop(1, INK_ROSE);
          fgCtx.fillStyle = g;
        } else {
          fgCtx.fillStyle = i < activeIndex ? INK_ROSE : 'rgba(58,35,20,0.22)';
          fgCtx.globalAlpha = i < activeIndex ? 0.68 : 0.6;
        }
        fgCtx.fill();
        fgCtx.restore();
        cursorRight = px - 14;
      }

      const galleryLeft = panel.x + padX;
      const galleryW = panel.w - padX * 2 - titleColW - 44;
      const galleryCenterX = galleryLeft + galleryW / 2;
      const baseCardH = (panel.h - 96) * 0.82;
      const order = REEL_ITEMS.map((_, idx) => ({
        idx,
        offset: getCircularOffset(idx, activeIndex, REEL_ITEMS.length),
      })).sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));

      for (const {idx, offset} of order) {
        const media = mediaImages[idx];
        const absOffset = Math.abs(offset);
        const isCurrent = offset === 0;
        const scale = isCurrent ? 1 : absOffset === 1 ? 0.78 : 0.6;
        const cardH = baseCardH * scale;
        const cardW = Math.min(cardH * media.ratio, galleryW * 0.56 * scale);
        const actualCardH = cardW / media.ratio;
        const shiftFrac = offset === 0 ? 0 : offset === 1 ? -0.64 : offset === -1 ? 0.64 : offset === 2 ? -1.08 : 1.08;
        const cx = galleryCenterX + shiftFrac * cardW * (1 / scale) * 0.88;
        const x = cx - cardW / 2;
        const y = centerY - actualCardH / 2;
        const radius = Math.round(30 * scale);
        if (!isCurrent) {
          const gray = renderGrayscaleCard(media.src, media.w, media.h, cardW, actualCardH, absOffset === 1 ? 2.0 : 3.8);
          bgCtx.save();
          bgCtx.globalAlpha = absOffset === 1 ? 0.8 : 0.44;
          drawRoundedRectPath(bgCtx, x, y, cardW, actualCardH, radius);
          bgCtx.clip();
          bgCtx.drawImage(gray, x, y, cardW, actualCardH);
          bgCtx.restore();
        } else {
          fgCtx.save();
          drawRoundedRectPath(fgCtx, x, y, cardW, actualCardH, radius);
          fgCtx.clip();
          drawImageCover(fgCtx, media.src, media.w, media.h, x, y, cardW, actualCardH);
          fgCtx.restore();
        }
      }
      addLayeredSlide(bgCanvas, fgCanvas);
    }
  }

  // Slide 9
  onProgress?.(94, 'جاري تصدير شريحة الشكر الختامي…');
  {
    const {bgCanvas, fgCanvas, fgCtx, panel} = createLayered(9, 0.84, 0.82, '٩', true);
    const cx = panel.x + panel.w / 2;
    fgCtx.direction = 'rtl';
    fgCtx.textAlign = 'center';
    fgCtx.textBaseline = 'middle';
    fgCtx.font = `700 66px ${FONT_DISPLAY}`;
    fgCtx.fillStyle = INK_ROSE;
    fgCtx.fillText('شكر خاص', cx, panel.y + 108);
    const ananH = 66;
    const ananW = (ananLogo.naturalWidth / ananLogo.naturalHeight) * ananH;
    fgCtx.drawImage(ananLogo, cx - ananW / 2, panel.y + 162, ananW, ananH);
    fgCtx.fillStyle = RULE_ROSE;
    fgCtx.fillRect(cx - 84, panel.y + 264, 168, 2);
    const textMaxW = Math.min(1180, panel.w - 220);
    fgCtx.font = `500 31px ${FONT_EDITORIAL}`;
    fgCtx.fillStyle = INK_PRIMARY;
    const p1Lines = wrapTextLines(fgCtx, GRATITUDE_P1, textMaxW);
    const p2Lines = wrapTextLines(fgCtx, GRATITUDE_P2, textMaxW);
    const lineH = 60;
    const paraGap = 38;
    const totalTextH = p1Lines.length * lineH + paraGap + p2Lines.length * lineH;
    let yCursor = panel.y + 292 + (panel.y + panel.h - 70 - (panel.y + 292)) / 2 - totalTextH / 2 + lineH / 2;
    p1Lines.forEach((ln) => {
      fgCtx.fillText(ln, cx, yCursor);
      yCursor += lineH;
    });
    yCursor += paraGap;
    p2Lines.forEach((ln) => {
      fgCtx.fillText(ln, cx, yCursor);
      yCursor += lineH;
    });
    addLayeredSlide(bgCanvas, fgCanvas);
  }
}

export async function exportPresentationToPptx({
  customizations,
  includeVideos,
  mode = 'editable',
  onProgress,
}: ExportPptxOptions): Promise<{fileName: string; slideCount: number}> {
  onProgress?.(4, 'جاري تجهيز الخلفيات والشعارات…');

  const uniqueBgs = Array.from(new Set(Object.values(SLIDE_BG)));
  const bgMap = new Map<string, HTMLImageElement>();
  const bgDataUrlMap = new Map<string, string>();
  const [mirathLogo, ananLogo, customEmblemImg, ...loadedBgs] = await Promise.all([
    loadImage(MIRATH_LOGO_SRC),
    loadImage(ANAN_LOGO_SRC),
    customizations.customEmblemUrl ? loadImage(customizations.customEmblemUrl).catch(() => null) : Promise.resolve(null),
    ...uniqueBgs.map((src) => loadImage(src)),
  ]);
  uniqueBgs.forEach((src, i) => {
    bgMap.set(src, loadedBgs[i]);
    bgDataUrlMap.set(src, renderBgPaintingDataUrl(loadedBgs[i]));
  });

  const mirathLogoDataUrl = renderLogoDataUrl(mirathLogo);
  const ananLogoDataUrl = renderLogoDataUrl(ananLogo);
  const customEmblemDataUrl = customEmblemImg ? renderLogoDataUrl(customEmblemImg) : null;

  const mediaImages: Array<{src: CanvasImageSource; w: number; h: number; ratio: number}> = [];
  if (!includeVideos) {
    onProgress?.(16, 'جاري تجهيز صور معاينة الأجواء…');
    const photoImg = await loadImage(REEL_ITEMS[4].src);
    const videoPosters: Array<VideoPosterInfo | null> = [];
    for (let i = 0; i < 4; i++) {
      try {
        videoPosters.push(await captureVideoPoster(REEL_ITEMS[i].src, REEL_ITEMS[i].width, REEL_ITEMS[i].height));
      } catch {
        videoPosters.push(null);
      }
    }

    for (let idx = 0; idx < REEL_ITEMS.length; idx++) {
      const item = REEL_ITEMS[idx];
      if (item.type === 'image') {
        mediaImages.push({
          src: photoImg as CanvasImageSource,
          w: photoImg.naturalWidth,
          h: photoImg.naturalHeight,
          ratio: photoImg.naturalWidth / Math.max(1, photoImg.naturalHeight),
        });
      } else {
        const poster = videoPosters[idx];
        if (poster) {
          const img = new Image();
          img.src = poster.dataUrl;
          mediaImages.push({src: img as CanvasImageSource, w: poster.width, h: poster.height, ratio: item.width / item.height});
        } else {
          mediaImages.push({src: photoImg as CanvasImageSource, w: photoImg.naturalWidth, h: photoImg.naturalHeight, ratio: item.width / item.height});
        }
      }
    }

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
  }

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.rtlMode = true;
  pptx.title = 'برنامج ميراث لحفظ السنة النبوية والمتون العلمية — ١٤٤٨ هـ';
  pptx.author = 'برنامج ميراث';
  pptx.subject = 'العرض التقديمي الختامي — الفصل الأول لعام ١٤٤٨ هـ';

  const slideMeta: SlideTransitionMeta[] = [];

  if (mode === 'editable') {
    await buildEditableDeck(
      pptx,
      slideMeta,
      bgMap,
      bgDataUrlMap,
      mirathLogo,
      mirathLogoDataUrl,
      ananLogo,
      ananLogoDataUrl,
      customEmblemImg,
      customEmblemDataUrl,
      mediaImages,
      customizations,
      includeVideos,
      onProgress,
    );
  } else {
    await buildVisualDeck(
      pptx,
      slideMeta,
      bgMap,
      mirathLogo,
      ananLogo,
      customEmblemImg,
      mediaImages,
      customizations,
      includeVideos,
      onProgress,
    );
  }

  onProgress?.(97, 'جاري تفعيل التشغيل التلقائي والانتقالات الناعمة…');
  const rawBlob = (await pptx.write({outputType: 'blob'})) as Blob;
  const finalBlob = await postProcessPptx(rawBlob, slideMeta);

  const fileName = mode === 'editable' ? 'برنامج-ميراث-١٤٤٨-قابل-للتعديل.pptx' : 'برنامج-ميراث-١٤٤٨-دقة-عالية.pptx';
  const url = URL.createObjectURL(finalBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  onProgress?.(100, 'تم حفظ العرض التقديمي بنجاح!');
  return {fileName, slideCount: SLIDES.length};
}
