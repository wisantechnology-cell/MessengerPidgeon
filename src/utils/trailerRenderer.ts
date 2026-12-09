import { TrailerSfxType } from './trailerAudioEngine';

export const TRAILER_WIDTH = 1280;
export const TRAILER_HEIGHT = 720;
export const TRAILER_DURATION = 90; // Exact 1:30

export interface TrailerChapter {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
}

export const TRAILER_CHAPTERS: TrailerChapter[] = [
  { id: 'chats', label: 'Chats y amigos', startSec: 0, endSec: 9 },
  { id: 'messages', label: 'Mensajes y cápsula', startSec: 9, endSec: 21 },
  { id: 'stickers', label: 'Stickers con audio', startSec: 21, endSec: 33 },
  { id: 'groups', label: 'Grupos y miembros', startSec: 33, endSec: 44 },
  { id: 'calls', label: 'Llamadas y PiP', startSec: 44, endSec: 56 },
  { id: 'games', label: 'Juegos grupales', startSec: 56, endSec: 67 },
  { id: 'market', label: 'Tienda', startSec: 67, endSec: 75.5 },
  { id: 'news_dark', label: 'Noticias y modo oscuro', startSec: 75.5, endSec: 82.5 },
  { id: 'settings', label: 'Sonidos y ajustes', startSec: 82.5, endSec: 90 },
];

export interface TrailerSfxCue {
  time: number;
  sfx: TrailerSfxType;
}

// Deterministic sound effect cue sheet aligned millisecond-for-millisecond with cursor clicks & UI events
function buildSfxCues(): TrailerSfxCue[] {
  const cues: TrailerSfxCue[] = [];

  // Scene 1: Add friend + open Sofía chat
  cues.push({ time: 1.8, sfx: 'mouseClick' }); // Click "Agregar amigo"
  cues.push({ time: 2.6, sfx: 'mouseClick' }); // Focus phone input
  // Typing "16 554 209 881" from 2.8 to 4.1
  for (let i = 0; i < 12; i++) {
    cues.push({ time: 2.8 + i * 0.11, sfx: 'keyTick' });
  }
  cues.push({ time: 4.55, sfx: 'mouseClick' }); // Click "Enviar solicitud"
  cues.push({ time: 4.65, sfx: 'successChime' });
  cues.push({ time: 5.7, sfx: 'mouseClick' }); // Close modal
  cues.push({ time: 7.4, sfx: 'mouseClick' }); // Click Sofía chat row

  // Scene 2: Chat message + reply + Time Capsule
  cues.push({ time: 9.8, sfx: 'mouseClick' }); // Focus chat input
  // Typing "Hola Sofía! Ya viste lo nuevo?" (30 chars, subtle ticks)
  for (let i = 0; i < 18; i++) {
    cues.push({ time: 10.1 + i * 0.155, sfx: 'keyTick' });
  }
  cues.push({ time: 13.7, sfx: 'mouseClick' }); // Click send
  cues.push({ time: 13.78, sfx: 'msgSend' });
  cues.push({ time: 15.1, sfx: 'msgReceive' }); // Sofía replies
  cues.push({ time: 16.8, sfx: 'mouseClick' }); // Click Time Capsule button
  cues.push({ time: 18.2, sfx: 'mouseClick' }); // Select "7 días"
  cues.push({ time: 19.6, sfx: 'mouseClick' }); // Confirm capsule
  cues.push({ time: 19.7, sfx: 'successChime' });

  // Scene 3: Audio GIF Stickers
  cues.push({ time: 22.0, sfx: 'mouseClick' }); // Open sticker tray
  cues.push({ time: 23.6, sfx: 'mouseClick' }); // Click "Crear con audio" tab
  cues.push({ time: 25.3, sfx: 'mouseClick' }); // Send animated GIF sticker
  cues.push({ time: 25.38, sfx: 'msgSend' });
  cues.push({ time: 27.9, sfx: 'mouseClick' }); // Tap silent sticker to play audio
  cues.push({ time: 28.0, sfx: 'stickerClip' });
  cues.push({ time: 30.6, sfx: 'mouseClick' }); // Tap sticker again to pause
  cues.push({ time: 32.3, sfx: 'mouseClick' }); // Click Back to chats

  // Scene 4: Group chat + Add people
  cues.push({ time: 34.4, sfx: 'mouseClick' }); // Open group chat
  cues.push({ time: 36.7, sfx: 'mouseClick' }); // Click "Agregar personas" icon
  cues.push({ time: 38.3, sfx: 'mouseClick' }); // Check Mateo
  cues.push({ time: 39.6, sfx: 'mouseClick' }); // Check Valentina
  cues.push({ time: 41.2, sfx: 'mouseClick' }); // Confirm add
  cues.push({ time: 41.3, sfx: 'successChime' });

  // Scene 5: Call + Ringtone/Vibrate + Video + Floating PiP
  cues.push({ time: 45.2, sfx: 'mouseClick' }); // Click Video Call button
  cues.push({ time: 45.6, sfx: 'callRing' }); // Ringtone + vibration burst 1
  cues.push({ time: 46.9, sfx: 'callRing' }); // Ringtone + vibration burst 2
  cues.push({ time: 48.2, sfx: 'mouseClick' }); // Answer call
  cues.push({ time: 48.28, sfx: 'callPickup' });
  cues.push({ time: 51.0, sfx: 'mouseClick' }); // Minimize to floating PiP
  cues.push({ time: 54.6, sfx: 'mouseClick' }); // Hang up from PiP
  cues.push({ time: 54.68, sfx: 'callHangup' });

  // Scene 6: Group Games (Tic-Tac-Toe)
  cues.push({ time: 57.0, sfx: 'navTab' }); // Click Juegos tab
  cues.push({ time: 58.6, sfx: 'mouseClick' }); // Click Tic-Tac-Toe
  cues.push({ time: 60.1, sfx: 'mouseClick' }); // Move 1 (X)
  cues.push({ time: 60.15, sfx: 'gameMove' });
  cues.push({ time: 61.2, sfx: 'gameMove' }); // Opponent O
  cues.push({ time: 62.3, sfx: 'mouseClick' }); // Move 2 (X)
  cues.push({ time: 62.35, sfx: 'gameMove' });
  cues.push({ time: 63.4, sfx: 'gameMove' }); // Opponent O
  cues.push({ time: 64.5, sfx: 'mouseClick' }); // Winning Move 3 (X)
  cues.push({ time: 64.58, sfx: 'gameWin' });

  // Scene 7: Marketplace
  cues.push({ time: 68.0, sfx: 'navTab' }); // Click Tienda tab
  cues.push({ time: 69.7, sfx: 'mouseClick' }); // Click Tecnología filter
  cues.push({ time: 71.5, sfx: 'mouseClick' }); // Open product details
  cues.push({ time: 74.1, sfx: 'mouseClick' }); // Close product details

  // Scene 8: News + Night Mode
  cues.push({ time: 76.4, sfx: 'navTab' }); // Click Noticias tab
  cues.push({ time: 77.7, sfx: 'scrollTick' });
  cues.push({ time: 78.3, sfx: 'scrollTick' });
  cues.push({ time: 79.8, sfx: 'navTab' }); // Back to Chats
  cues.push({ time: 81.2, sfx: 'toggleSwitch' }); // Click Moon -> Night Mode

  // Scene 9: Settings + Notifications & Ringtone
  cues.push({ time: 83.4, sfx: 'navTab' }); // Click Ajustes tab
  cues.push({ time: 84.8, sfx: 'mouseClick' }); // Click Sonidos tab
  cues.push({ time: 86.2, sfx: 'toggleSwitch' }); // Toggle phone ringtone/vibration
  cues.push({ time: 86.5, sfx: 'msgReceive' }); // Preview notification ding
  cues.push({ time: 87.9, sfx: 'mouseClick' }); // Click Cuenta tab

  return cues.sort((a, b) => a.time - b.time);
}

export const TRAILER_SFX_CUES: TrailerSfxCue[] = buildSfxCues();

export function getTriggeredSfxCues(prevSec: number, currSec: number): TrailerSfxType[] {
  if (currSec <= prevSec) return [];
  const fired: TrailerSfxType[] = [];
  for (const cue of TRAILER_SFX_CUES) {
    if (cue.time > prevSec && cue.time <= currSec) {
      fired.push(cue.sfx);
    }
  }
  return fired;
}

// ---------------------------------------------------------------------------
// Realistic human mouse cursor keyframes
// ---------------------------------------------------------------------------
interface CursorKeyframe {
  t: number;
  x: number;
  y: number;
  click?: boolean;
  pointer?: boolean;
}

const CURSOR_PATH: CursorKeyframe[] = [
  { t: 0.0, x: 560, y: 310, pointer: false },
  { t: 0.9, x: 585, y: 270, pointer: false },
  { t: 1.65, x: 675, y: 132, pointer: true }, // Hover "Agregar amigo"
  { t: 1.8, x: 675, y: 132, click: true, pointer: true },
  { t: 2.45, x: 585, y: 325, pointer: false }, // Phone input
  { t: 2.6, x: 585, y: 325, click: true, pointer: false },
  { t: 4.1, x: 615, y: 332, pointer: false }, // Slight drift while typing
  { t: 4.4, x: 725, y: 432, pointer: true }, // "Enviar solicitud"
  { t: 4.55, x: 725, y: 432, click: true, pointer: true },
  { t: 5.55, x: 845, y: 222, pointer: true }, // Close modal X
  { t: 5.7, x: 845, y: 222, click: true, pointer: true },
  { t: 7.2, x: 530, y: 207, pointer: true }, // Sofía row
  { t: 7.4, x: 530, y: 207, click: true, pointer: true },

  // Scene 2: Chat + Time Capsule
  { t: 9.6, x: 520, y: 683, pointer: false }, // Text input
  { t: 9.8, x: 520, y: 683, click: true, pointer: false },
  { t: 13.0, x: 550, y: 680, pointer: false },
  { t: 13.55, x: 970, y: 683, pointer: true }, // Send button
  { t: 13.7, x: 970, y: 683, click: true, pointer: true },
  { t: 15.2, x: 820, y: 520, pointer: false }, // Resting while reading reply
  { t: 16.65, x: 332, y: 683, pointer: true }, // Time Capsule icon
  { t: 16.8, x: 332, y: 683, click: true, pointer: true },
  { t: 18.05, x: 565, y: 360, pointer: true }, // 7 días option
  { t: 18.2, x: 565, y: 360, click: true, pointer: true },
  { t: 19.45, x: 735, y: 465, pointer: true }, // Programar cápsula
  { t: 19.6, x: 735, y: 465, click: true, pointer: true },

  // Scene 3: Stickers con audio
  { t: 21.85, x: 292, y: 683, pointer: true }, // Sticker icon
  { t: 22.0, x: 292, y: 683, click: true, pointer: true },
  { t: 23.45, x: 585, y: 414, pointer: true }, // "Crear con audio" tab
  { t: 23.6, x: 585, y: 414, click: true, pointer: true },
  { t: 25.15, x: 430, y: 520, pointer: true }, // GIF sticker tile
  { t: 25.3, x: 430, y: 520, click: true, pointer: true },
  { t: 27.7, x: 850, y: 530, pointer: true }, // Sent silent sticker in chat
  { t: 27.9, x: 850, y: 530, click: true, pointer: true }, // Play audio (1/3)
  { t: 30.45, x: 850, y: 530, pointer: true },
  { t: 30.6, x: 850, y: 530, click: true, pointer: true }, // Pause
  { t: 32.15, x: 286, y: 70, pointer: true }, // Back arrow
  { t: 32.3, x: 286, y: 70, click: true, pointer: true },

  // Scene 4: Group chat + Add people
  { t: 34.25, x: 520, y: 285, pointer: true }, // Grupo row
  { t: 34.4, x: 520, y: 285, click: true, pointer: true },
  { t: 36.55, x: 852, y: 70, pointer: true }, // Add people icon
  { t: 36.7, x: 852, y: 70, click: true, pointer: true },
  { t: 38.15, x: 485, y: 325, pointer: true }, // Mateo checkbox
  { t: 38.3, x: 485, y: 325, click: true, pointer: true },
  { t: 39.45, x: 485, y: 385, pointer: true }, // Valentina checkbox
  { t: 39.6, x: 485, y: 385, click: true, pointer: true },
  { t: 41.05, x: 735, y: 480, pointer: true }, // Confirm button
  { t: 41.2, x: 735, y: 480, click: true, pointer: true },

  // Scene 5: Calls & Floating PiP
  { t: 45.05, x: 936, y: 70, pointer: true }, // Video Call button
  { t: 45.2, x: 936, y: 70, click: true, pointer: true },
  { t: 47.95, x: 715, y: 585, pointer: true }, // Green Answer button
  { t: 48.2, x: 715, y: 585, click: true, pointer: true },
  { t: 50.85, x: 560, y: 618, pointer: true }, // Minimize PiP button
  { t: 51.0, x: 560, y: 618, click: true, pointer: true },
  { t: 52.8, x: 640, y: 360, pointer: false }, // Browsing while PiP stays live
  { t: 54.45, x: 966, y: 254, pointer: true }, // Hangup on PiP window
  { t: 54.6, x: 966, y: 254, click: true, pointer: true },

  // Scene 6: Group Games
  { t: 56.85, x: 640, y: 688, pointer: true }, // Juegos tab
  { t: 57.0, x: 640, y: 688, click: true, pointer: true },
  { t: 58.45, x: 445, y: 258, pointer: true }, // Gato / Tres en Raya card
  { t: 58.6, x: 445, y: 258, click: true, pointer: true },
  { t: 59.95, x: 640, y: 375, pointer: true }, // Center cell
  { t: 60.1, x: 640, y: 375, click: true, pointer: true },
  { t: 62.15, x: 730, y: 285, pointer: true }, // Top-right cell
  { t: 62.3, x: 730, y: 285, click: true, pointer: true },
  { t: 64.35, x: 550, y: 465, pointer: true }, // Bottom-left winning cell
  { t: 64.5, x: 550, y: 465, click: true, pointer: true },

  // Scene 7: Marketplace
  { t: 67.85, x: 488, y: 688, pointer: true }, // Tienda tab
  { t: 68.0, x: 488, y: 688, click: true, pointer: true },
  { t: 69.55, x: 432, y: 165, pointer: true }, // Tecnología filter
  { t: 69.7, x: 432, y: 165, click: true, pointer: true },
  { t: 71.35, x: 445, y: 335, pointer: true }, // Product card
  { t: 71.5, x: 445, y: 335, click: true, pointer: true },
  { t: 73.95, x: 845, y: 196, pointer: true }, // Close product modal
  { t: 74.1, x: 845, y: 196, click: true, pointer: true },

  // Scene 8: News + Night Mode
  { t: 76.25, x: 792, y: 688, pointer: true }, // Noticias tab
  { t: 76.4, x: 792, y: 688, click: true, pointer: true },
  { t: 77.6, x: 640, y: 380, pointer: false }, // Scroll middle
  { t: 78.8, x: 640, y: 410, pointer: false },
  { t: 79.65, x: 336, y: 688, pointer: true }, // Chats tab
  { t: 79.8, x: 336, y: 688, click: true, pointer: true },
  { t: 81.05, x: 854, y: 70, pointer: true }, // Moon button (Night Mode)
  { t: 81.2, x: 854, y: 70, click: true, pointer: true },

  // Scene 9: Settings + Notifications
  { t: 83.25, x: 944, y: 688, pointer: true }, // Ajustes tab
  { t: 83.4, x: 944, y: 688, click: true, pointer: true },
  { t: 84.65, x: 690, y: 142, pointer: true }, // Sonidos tab
  { t: 84.8, x: 690, y: 142, click: true, pointer: true },
  { t: 86.05, x: 932, y: 290, pointer: true }, // Toggle phone ringtone
  { t: 86.2, x: 932, y: 290, click: true, pointer: true },
  { t: 87.75, x: 855, y: 142, pointer: true }, // Cuenta tab
  { t: 87.9, x: 855, y: 142, click: true, pointer: true },
  { t: 90.0, x: 710, y: 315, pointer: false },
];

function easeInOutCubic(u: number): number {
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function getCursorState(t: number): {
  x: number;
  y: number;
  isClicking: boolean;
  clickRipple: number; // 0..1 when active, -1 otherwise
  pointer: boolean;
} {
  let prev = CURSOR_PATH[0];
  let next = CURSOR_PATH[CURSOR_PATH.length - 1];
  for (let i = 0; i < CURSOR_PATH.length - 1; i++) {
    if (t >= CURSOR_PATH[i].t && t <= CURSOR_PATH[i + 1].t) {
      prev = CURSOR_PATH[i];
      next = CURSOR_PATH[i + 1];
      break;
    }
  }

  const span = Math.max(0.001, next.t - prev.t);
  const rawU = Math.max(0, Math.min(1, (t - prev.t) / span));
  const u = easeInOutCubic(rawU);

  // Subtle natural human arc when moving larger distances
  const dist = Math.hypot(next.x - prev.x, next.y - prev.y);
  const arcOffset = dist > 90 ? Math.sin(rawU * Math.PI) * Math.min(22, dist * 0.045) : 0;

  const x = prev.x + (next.x - prev.x) * u;
  const y = prev.y + (next.y - prev.y) * u - arcOffset;

  let isClicking = false;
  let clickRipple = -1;
  for (const kf of CURSOR_PATH) {
    if (kf.click) {
      const dt = t - kf.t;
      if (dt >= -0.04 && dt <= 0.12) {
        isClicking = true;
      }
      if (dt >= 0 && dt <= 0.34) {
        clickRipple = dt / 0.34;
      }
    }
  }

  const pointer = rawU > 0.72 ? Boolean(next.pointer) : Boolean(prev.pointer);
  return { x, y, isClicking, clickRipple, pointer };
}

// ---------------------------------------------------------------------------
// Canvas Geometry & Typography Helpers
// ---------------------------------------------------------------------------
const APP_X = 260;
const APP_Y = 42;
const APP_W = 760;
const APP_H = TRAILER_HEIGHT - APP_Y;

const FONT_STACK = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 1
) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  bg: string,
  initials: string,
  online = false
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(radius * 0.85)}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, cx, cy + 1);

  if (online) {
    ctx.beginPath();
    ctx.arc(cx + radius * 0.7, cy + radius * 0.7, Math.max(4, radius * 0.24), 0, Math.PI * 2);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBirdIcon(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  fillRoundedRect(ctx, x, y, size, size, size * 0.28, '#0284c7');
  ctx.translate(x + size * 0.5, y + size * 0.52);
  ctx.fillStyle = '#ffffff';
  // Clean geometric pigeon silhouette matching PidgeX
  ctx.beginPath();
  ctx.arc(-size * 0.04, -size * 0.04, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.14, -size * 0.1);
  ctx.lineTo(size * 0.3, -size * 0.04);
  ctx.lineTo(size * 0.14, size * 0.04);
  ctx.closePath();
  ctx.fill();
  // Wing curve
  ctx.beginPath();
  ctx.moveTo(-size * 0.25, size * 0.06);
  ctx.quadraticCurveTo(-size * 0.04, -size * 0.22, size * 0.14, size * 0.12);
  ctx.quadraticCurveTo(-size * 0.06, size * 0.22, -size * 0.25, size * 0.06);
  ctx.fill();
  // Eye
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(size * 0.05, -size * 0.07, size * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface ThemeColors {
  dark: boolean;
  outerBg: string;
  appBg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
}

function getTheme(dark: boolean): ThemeColors {
  if (dark) {
    return {
      dark: true,
      outerBg: '#080c14',
      appBg: '#0d121c',
      surface: '#141a26',
      surfaceAlt: '#1b2333',
      border: 'rgba(255,255,255,0.09)',
      text: '#eef2f8',
      muted: '#94a3b8',
      accent: '#0284c7',
      accentSoft: 'rgba(2,132,199,0.2)',
    };
  }
  return {
    dark: false,
    outerBg: '#e8eef5',
    appBg: '#f4f7fb',
    surface: '#ffffff',
    surfaceAlt: '#f1f5f9',
    border: '#e2e8f0',
    text: '#0f172a',
    muted: '#64748b',
    accent: '#0284c7',
    accentSoft: '#e0f2fe',
  };
}

// ---------------------------------------------------------------------------
// Realistic Desktop Browser Frame
// ---------------------------------------------------------------------------
function drawBrowserChrome(ctx: CanvasRenderingContext2D, theme: ThemeColors) {
  ctx.fillStyle = theme.dark ? '#111622' : '#dee5ee';
  ctx.fillRect(0, 0, TRAILER_WIDTH, APP_Y);

  // Subtle bottom hairline
  ctx.fillStyle = theme.dark ? 'rgba(255,255,255,0.08)' : '#cbd5e1';
  ctx.fillRect(0, APP_Y - 1, TRAILER_WIDTH, 1);

  // Window dots (standard macOS/browser chrome)
  const dots = ['#ef4444', '#f59e0b', '#22c55e'];
  dots.forEach((c, idx) => {
    ctx.beginPath();
    ctx.arc(22 + idx * 18, 21, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });

  // Active browser tab
  fillRoundedRect(
    ctx,
    88,
    7,
    185,
    35,
    10,
    theme.dark ? '#1b2232' : '#ffffff'
  );
  drawBirdIcon(ctx, 100, 15, 16);
  ctx.fillStyle = theme.text;
  ctx.font = `600 12px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PidgeX — Mensajería', 124, 24);

  // Address bar
  fillRoundedRect(
    ctx,
    340,
    8,
    600,
    26,
    13,
    theme.dark ? '#182030' : '#ffffff',
    theme.dark ? 'rgba(255,255,255,0.08)' : '#cbd5e1',
    1
  );
  ctx.fillStyle = theme.muted;
  ctx.font = `500 12px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText('https://pidgex.app', 640, 21);
}

// ---------------------------------------------------------------------------
// Shared App Header & Bottom Navigation
// ---------------------------------------------------------------------------
function drawMainHeader(ctx: CanvasRenderingContext2D, theme: ThemeColors, cursorX: number, cursorY: number) {
  ctx.fillStyle = theme.surface;
  ctx.fillRect(APP_X, APP_Y, APP_W, 56);
  ctx.fillStyle = theme.border;
  ctx.fillRect(APP_X, APP_Y + 55, APP_W, 1);

  drawBirdIcon(ctx, APP_X + 18, APP_Y + 11, 34);
  ctx.fillStyle = theme.text;
  ctx.font = `700 19px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PidgeX', APP_X + 62, APP_Y + 29);

  // Header right icons: Moon, Bell, Install Phone, Profile Avatar
  const buttons = [
    { x: 854, label: theme.dark ? '☀' : '☾' },
    { x: 896, label: '🔔' },
    { x: 938, label: '📱' },
  ];
  for (const btn of buttons) {
    const hovered = Math.hypot(cursorX - btn.x, cursorY - (APP_Y + 28)) < 20;
    ctx.beginPath();
    ctx.arc(btn.x, APP_Y + 28, 17, 0, Math.PI * 2);
    ctx.fillStyle = hovered ? theme.accentSoft : theme.surfaceAlt;
    ctx.fill();
    ctx.fillStyle = theme.text;
    ctx.font = `600 14px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btn.label, btn.x, APP_Y + 29);
  }
  drawAvatar(ctx, 982, APP_Y + 28, 17, '#0284c7', 'TU', false);
}

function drawBottomNav(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  activeTab: 'chats' | 'market' | 'games' | 'news' | 'settings',
  cursorX: number,
  cursorY: number
) {
  const navY = TRAILER_HEIGHT - 64;
  ctx.fillStyle = theme.surface;
  ctx.fillRect(APP_X, navY, APP_W, 64);
  ctx.fillStyle = theme.border;
  ctx.fillRect(APP_X, navY, APP_W, 1);

  const tabs: { id: typeof activeTab; label: string; icon: string; cx: number }[] = [
    { id: 'chats', label: 'Chats', icon: '💬', cx: 336 },
    { id: 'market', label: 'Tienda', icon: '🛍', cx: 488 },
    { id: 'games', label: 'Juegos', icon: '🎮', cx: 640 },
    { id: 'news', label: 'Noticias', icon: '📰', cx: 792 },
    { id: 'settings', label: 'Ajustes', icon: '⚙', cx: 944 },
  ];

  for (const tab of tabs) {
    const isActive = tab.id === activeTab;
    const isHovered = Math.abs(cursorX - tab.cx) < 62 && cursorY > navY;
    if (isActive || isHovered) {
      fillRoundedRect(
        ctx,
        tab.cx - 48,
        navY + 8,
        96,
        48,
        12,
        isActive ? theme.accentSoft : theme.surfaceAlt
      );
    }
    ctx.font = `600 18px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isActive ? theme.accent : theme.muted;
    ctx.fillText(tab.icon, tab.cx, navY + 24);
    ctx.font = `${isActive ? '700' : '500'} 11px ${FONT_STACK}`;
    ctx.fillText(tab.label, tab.cx, navY + 46);
  }
}

// ---------------------------------------------------------------------------
// Scene Renderers
// ---------------------------------------------------------------------------
function drawChatsListScene(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  t: number,
  cursorX: number,
  cursorY: number,
  showPipCall: boolean
) {
  drawMainHeader(ctx, theme, cursorX, cursorY);

  // Quick action buttons row
  const actions = [
    { x: 280, w: 148, label: '+ Nuevo chat' },
    { x: 438, w: 148, label: '+ Nuevo grupo' },
    { x: 596, w: 158, label: '+ Agregar amigo' },
    { x: 764, w: 142, label: 'Radar local' },
  ];
  for (const act of actions) {
    const hovered =
      cursorX >= act.x && cursorX <= act.x + act.w && cursorY >= 114 && cursorY <= 150;
    fillRoundedRect(
      ctx,
      act.x,
      114,
      act.w,
      36,
      10,
      hovered ? theme.accentSoft : theme.surface,
      hovered ? theme.accent : theme.border,
      1
    );
    ctx.fillStyle = hovered ? theme.accent : theme.text;
    ctx.font = `600 12.5px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(act.label, act.x + act.w / 2, 132);
  }

  const chatRows = [
    {
      name: 'Sofía Morales',
      initials: 'SM',
      color: '#0284c7',
      msg: t > 26 ? 'Sticker con audio · 🔊' : '¿Listo para probar PidgeX?',
      time: '19:04',
      unread: t < 7.4 ? 2 : 0,
      online: true,
    },
    {
      name: 'Grupo: Compas del Barrio',
      initials: 'CB',
      color: '#059669',
      msg: t > 41.2 ? 'Agregaste a Mateo y Valentina' : 'Carlos: ¿Jugamos una partida hoy?',
      time: '18:52',
      unread: t < 34.4 ? 4 : 0,
      online: false,
    },
    {
      name: 'Carlos Méndez',
      initials: 'CM',
      color: '#6366f1',
      msg: 'Te mandé la foto del evento',
      time: '17:30',
      unread: 0,
      online: true,
    },
    {
      name: 'Ana Lucía',
      initials: 'AL',
      color: '#e11d48',
      msg: 'Nos vemos a las 8 en la videollamada',
      time: '16:15',
      unread: 0,
      online: false,
    },
    {
      name: 'Mateo Rivera',
      initials: 'MR',
      color: '#d97706',
      msg: '¡Qué buena onda la tienda!',
      time: 'Ayer',
      unread: 0,
      online: true,
    },
  ];

  chatRows.forEach((row, idx) => {
    const ry = 166 + idx * 78;
    const hovered =
      cursorX >= APP_X + 16 &&
      cursorX <= APP_X + APP_W - 16 &&
      cursorY >= ry &&
      cursorY <= ry + 70;
    fillRoundedRect(
      ctx,
      APP_X + 16,
      ry,
      APP_W - 32,
      70,
      14,
      hovered ? theme.surfaceAlt : theme.surface,
      theme.border,
      1
    );
    drawAvatar(ctx, APP_X + 54, ry + 35, 22, row.color, row.initials, row.online);

    ctx.fillStyle = theme.text;
    ctx.font = `700 14.5px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.name, APP_X + 90, ry + 24);

    ctx.fillStyle = theme.muted;
    ctx.font = `400 13px ${FONT_STACK}`;
    ctx.fillText(row.msg, APP_X + 90, ry + 47);

    ctx.fillStyle = theme.muted;
    ctx.font = `500 11.5px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(row.time, APP_X + APP_W - 32, ry + 24);

    if (row.unread > 0) {
      ctx.beginPath();
      ctx.arc(APP_X + APP_W - 40, ry + 47, 10, 0, Math.PI * 2);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 11px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(row.unread), APP_X + APP_W - 40, ry + 47.5);
    }
  });

  // Add Friend Modal (1.8s – 5.7s)
  if (t >= 1.8 && t < 5.7) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(APP_X, APP_Y, APP_W, APP_H);

    fillRoundedRect(ctx, 410, 195, 460, 290, 20, theme.surface, theme.border, 1);
    ctx.fillStyle = theme.text;
    ctx.font = `700 17px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Agregar amigo por número', 438, 232);

    // Close button
    ctx.fillStyle = theme.muted;
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('×', 845, 224);

    ctx.fillStyle = theme.muted;
    ctx.font = `500 12.5px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Número PidgeX del contacto', 438, 282);

    // Phone input box
    const focused = t >= 2.6;
    fillRoundedRect(
      ctx,
      438,
      300,
      404,
      46,
      12,
      theme.surfaceAlt,
      focused ? theme.accent : theme.border,
      focused ? 2 : 1
    );
    const fullPhone = '16 554 209 881';
    const typedChars = t < 2.8 ? 0 : Math.min(fullPhone.length, Math.floor((t - 2.8) / 0.095));
    const shownPhone = fullPhone.slice(0, typedChars);
    ctx.fillStyle = shownPhone ? theme.text : theme.muted;
    ctx.font = `600 15px ${FONT_STACK}`;
    ctx.fillText(shownPhone || '16 ...', 454, 323);
    if (focused && Math.floor(t * 2.5) % 2 === 0 && typedChars < fullPhone.length) {
      const tw = ctx.measureText(shownPhone).width;
      ctx.fillStyle = theme.accent;
      ctx.fillRect(456 + tw, 312, 2, 22);
    }

    if (t >= 4.55) {
      fillRoundedRect(ctx, 438, 360, 404, 42, 10, '#ecfdf5', '#10b981', 1);
      ctx.fillStyle = '#047857';
      ctx.font = `600 13px ${FONT_STACK}`;
      ctx.fillText('✓ Solicitud enviada a Lucas Herrera', 456, 381);
    }

    fillRoundedRect(ctx, 625, 412, 217, 42, 12, theme.accent);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13.5px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(t >= 4.55 ? 'Enviada' : 'Enviar solicitud', 733, 433);
  }

  // Floating Picture-in-Picture active call window (51.0s – 54.6s)
  if (showPipCall) {
    const px = 776;
    const py = 114;
    const pw = 226;
    const ph = 162;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 18;
    fillRoundedRect(ctx, px, py, pw, ph, 16, '#111827', 'rgba(255,255,255,0.2)', 1.5);
    ctx.restore();

    // Mini video feed gradient (clean dark camera frame + avatar)
    fillRoundedRect(ctx, px + 6, py + 6, pw - 12, ph - 48, 12, '#1e293b');
    drawAvatar(ctx, px + pw / 2, py + 58, 28, '#0284c7', 'CB', false);

    // Live ticking call timer showing call never freezes!
    const callSec = Math.max(3, Math.floor(t - 48.2));
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    fillRoundedRect(ctx, px + 14, py + 14, 72, 22, 6, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = '#4ade80';
    ctx.font = `700 11px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(`00:0${callSec} · PiP`, px + 50, py + 25);

    ctx.fillStyle = '#ffffff';
    ctx.font = `600 12px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Compas del Barrio', px + 14, py + 141);

    // Red hangup button on PiP
    ctx.beginPath();
    ctx.arc(px + pw - 36, py + 140, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 11px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('✕', px + pw - 36, py + 141);
  }

  drawBottomNav(ctx, theme, 'chats', cursorX, cursorY);
}

function drawSofiaChatScene(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  t: number,
  cursorX: number,
  cursorY: number
) {
  // Chat Header
  ctx.fillStyle = theme.surface;
  ctx.fillRect(APP_X, APP_Y, APP_W, 56);
  ctx.fillStyle = theme.border;
  ctx.fillRect(APP_X, APP_Y + 55, APP_W, 1);

  ctx.fillStyle = theme.text;
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('←', 286, 70);

  drawAvatar(ctx, 326, 70, 18, '#0284c7', 'SM', true);
  ctx.fillStyle = theme.text;
  ctx.font = `700 14.5px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText('Sofía Morales', 354, 63);
  ctx.fillStyle = '#10b981';
  ctx.font = `500 11.5px ${FONT_STACK}`;
  ctx.fillText('En línea', 354, 80);

  // Call & Video buttons
  const headerIcons = [
    { x: 894, icon: '📞' },
    { x: 936, icon: '📹' },
    { x: 978, icon: '⋮' },
  ];
  for (const h of headerIcons) {
    ctx.beginPath();
    ctx.arc(h.x, 70, 16, 0, Math.PI * 2);
    ctx.fillStyle = theme.surfaceAlt;
    ctx.fill();
    ctx.fillStyle = theme.text;
    ctx.font = `600 14px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(h.icon, h.x, 71);
  }

  // Messages area
  const drawBubble = (
    text: string,
    mine: boolean,
    y: number,
    timeLabel: string,
    wOverride?: number
  ) => {
    ctx.font = `400 13.5px ${FONT_STACK}`;
    const tw = wOverride || Math.min(420, ctx.measureText(text).width + 36);
    const bx = mine ? APP_X + APP_W - 24 - tw : APP_X + 24;
    fillRoundedRect(
      ctx,
      bx,
      y,
      tw,
      46,
      14,
      mine ? theme.accent : theme.surface,
      mine ? undefined : theme.border,
      1
    );
    ctx.fillStyle = mine ? '#ffffff' : theme.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 16, y + 19);

    ctx.fillStyle = mine ? 'rgba(255,255,255,0.75)' : theme.muted;
    ctx.font = `500 10px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(mine ? `${timeLabel} ✓✓` : timeLabel, bx + tw - 12, y + 36);
  };

  drawBubble('¡Hola! ¿Ya probaste la nueva actualización de PidgeX?', false, 118, '19:03', 390);

  if (t >= 13.7) {
    drawBubble('Hola Sofía! Ya viste lo nuevo?', true, 178, '19:04', 250);
  }
  if (t >= 15.1) {
    drawBubble('Sí! Mándame un sticker con audio', false, 238, '19:04', 275);
  }
  if (t >= 19.6) {
    // Time capsule bubble
    const bx = APP_X + APP_W - 24 - 285;
    fillRoundedRect(ctx, bx, 298, 285, 64, 14, '#0f172a', '#38bdf8', 1.5);
    ctx.fillStyle = '#38bdf8';
    ctx.font = `700 11.5px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('⏳ Cápsula del Tiempo sellada', bx + 16, 320);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `500 12px ${FONT_STACK}`;
    ctx.fillText('Se desbloquea automáticamente en 7 días', bx + 16, 343);
  }

  // Sent Animated GIF Sticker with Audio (25.3s onward)
  if (t >= 25.3) {
    const sx = APP_X + APP_W - 24 - 168;
    const sy = 382;
    const sw = 168;
    const sh = 168;
    const isPlaying = t >= 27.9 && t < 30.6;

    // Animated GIF canvas frame (smooth bouncing party cat/bird GIF animation)
    fillRoundedRect(ctx, sx, sy, sw, sh, 18, '#fef3c7', theme.border, 1.5);
    const bounce = Math.abs(Math.sin(t * 7.5)) * 14;
    const tilt = Math.sin(t * 7.5) * 0.14;
    ctx.save();
    ctx.translate(sx + sw / 2, sy + sh / 2 + 6 - bounce);
    ctx.rotate(tilt);
    // Fun animated cartoon character inside GIF frame
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#fb923c';
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(-30, -24);
    ctx.lineTo(-18, -46);
    ctx.lineTo(-6, -30);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(30, -24);
    ctx.lineTo(18, -46);
    ctx.lineTo(6, -30);
    ctx.fill();
    // Eyes + smile
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-13, -6, 4.5, 0, Math.PI * 2);
    ctx.arc(13, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 4, 11, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Small GIF label top-left
    fillRoundedRect(ctx, sx + 10, sy + 10, 36, 20, 6, 'rgba(15,23,42,0.72)');
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 10px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('GIF', sx + 28, sy + 20);

    // Corner speaker icon (silent until clicked, shows 1/3 + waves when playing!)
    fillRoundedRect(
      ctx,
      sx + sw - (isPlaying ? 68 : 38),
      sy + sh - 36,
      isPlaying ? 58 : 28,
      26,
      13,
      isPlaying ? '#0284c7' : 'rgba(15,23,42,0.72)'
    );
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 11.5px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(isPlaying ? '🔊 1/3' : '🔇', sx + sw - (isPlaying ? 39 : 24), sy + sh - 23);
  }

  // Composer Bar
  const cy = TRAILER_HEIGHT - 64;
  ctx.fillStyle = theme.surface;
  ctx.fillRect(APP_X, cy, APP_W, 64);
  ctx.fillStyle = theme.border;
  ctx.fillRect(APP_X, cy, APP_W, 1);

  // Sticker & Capsule icons
  fillRoundedRect(ctx, 276, cy + 14, 34, 36, 10, theme.surfaceAlt);
  ctx.font = `600 16px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText('😀', 293, cy + 33);

  fillRoundedRect(ctx, 316, cy + 14, 34, 36, 10, theme.surfaceAlt);
  ctx.fillText('⏳', 333, cy + 33);

  // Text input
  fillRoundedRect(ctx, 358, cy + 12, 578, 40, 20, theme.surfaceAlt, theme.border, 1);
  const fullMsg = 'Hola Sofía! Ya viste lo nuevo?';
  let typedMsg = '';
  if (t >= 10.1 && t < 13.7) {
    const count = Math.min(fullMsg.length, Math.floor((t - 10.1) / 0.1));
    typedMsg = fullMsg.slice(0, count);
  }
  ctx.fillStyle = typedMsg ? theme.text : theme.muted;
  ctx.font = `400 13.5px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText(typedMsg || 'Escribe un mensaje...', 376, cy + 33);
  if (t >= 9.8 && t < 13.7 && Math.floor(t * 2.5) % 2 === 0) {
    const tw = ctx.measureText(typedMsg).width;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(378 + tw, cy + 23, 2, 20);
  }

  // Send button
  ctx.beginPath();
  ctx.arc(970, cy + 32, 20, 0, Math.PI * 2);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 15px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText('➤', 971, cy + 33);

  // Time Capsule Modal (16.8s – 19.6s)
  if (t >= 16.8 && t < 19.6) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(APP_X, APP_Y, APP_W, APP_H);
    fillRoundedRect(ctx, 415, 210, 450, 295, 20, theme.surface, theme.border, 1);
    ctx.fillStyle = theme.text;
    ctx.font = `700 17px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Cápsula del Tiempo', 442, 246);
    ctx.fillStyle = theme.muted;
    ctx.font = `400 12.5px ${FONT_STACK}`;
    ctx.fillText('El mensaje permanecerá cerrado hasta la fecha elegida', 442, 272);

    const presets = [
      { label: 'En 1 día', x: 442, selected: false },
      { label: 'En 7 días', x: 545, selected: t >= 18.2 },
      { label: 'En 1 mes', x: 655, selected: false },
    ];
    for (const p of presets) {
      fillRoundedRect(
        ctx,
        p.x,
        340,
        96,
        38,
        10,
        p.selected ? theme.accentSoft : theme.surfaceAlt,
        p.selected ? theme.accent : theme.border,
        p.selected ? 2 : 1
      );
      ctx.fillStyle = p.selected ? theme.accent : theme.text;
      ctx.font = `600 12.5px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x + 48, 359);
    }

    fillRoundedRect(ctx, 625, 444, 212, 42, 12, theme.accent);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.fillText('Programar cápsula', 731, 465);
  }

  // Audio GIF Sticker Tray (22.0s – 25.3s)
  if (t >= 22.0 && t < 25.3) {
    fillRoundedRect(ctx, APP_X + 16, 386, APP_W - 32, 260, 18, theme.surface, theme.border, 1.5);
    // Tabs
    const isCreator = t >= 23.6;
    fillRoundedRect(ctx, 294, 398, 175, 32, 10, !isCreator ? theme.accentSoft : theme.surfaceAlt);
    ctx.fillStyle = !isCreator ? theme.accent : theme.muted;
    ctx.font = `700 12px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('Mis Stickers', 381, 414);

    fillRoundedRect(ctx, 480, 398, 210, 32, 10, isCreator ? theme.accentSoft : theme.surfaceAlt);
    ctx.fillStyle = isCreator ? theme.accent : theme.muted;
    ctx.fillText('Crear con GIF + Audio (5s)', 585, 414);

    // Search bar for Google GIFs
    fillRoundedRect(ctx, 294, 440, 690, 34, 10, theme.surfaceAlt, theme.border, 1);
    ctx.fillStyle = theme.muted;
    ctx.font = `500 12px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('🔍 Buscar GIFs en Google...  ·  🎙 Audio adjunto: 3.2s listo', 308, 457);

    // 4 animated GIF tiles
    const tiles = [
      { x: 350, bg: '#fef3c7', label: 'Fiesta · 🔊' },
      { x: 510, bg: '#dbeafe', label: 'Aplauso · 🔊' },
      { x: 670, bg: '#fce7f3', label: 'Risa · 🔊' },
      { x: 830, bg: '#dcfce7', label: 'Saludo · 🔊' },
    ];
    tiles.forEach((tile, idx) => {
      const hovered =
        cursorX >= tile.x && cursorX <= tile.x + 140 && cursorY >= 486 && cursorY <= 610;
      fillRoundedRect(
        ctx,
        tile.x,
        486,
        140,
        124,
        14,
        tile.bg,
        hovered ? theme.accent : theme.border,
        hovered ? 2.5 : 1
      );
      const bob = Math.sin(t * 6 + idx * 1.4) * 6;
      ctx.beginPath();
      ctx.arc(tile.x + 70, 538 + bob, 24, 0, Math.PI * 2);
      ctx.fillStyle = ['#fb923c', '#3b82f6', '#ec4899', '#22c55e'][idx];
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 11.5px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(tile.label, tile.x + 70, 592);
    });
  }
}

function drawGroupChatScene(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  t: number,
  cursorX: number,
  cursorY: number
) {
  const added = t >= 41.2;

  ctx.fillStyle = theme.surface;
  ctx.fillRect(APP_X, APP_Y, APP_W, 56);
  ctx.fillStyle = theme.border;
  ctx.fillRect(APP_X, APP_Y + 55, APP_W, 1);

  ctx.fillStyle = theme.text;
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('←', 286, 70);

  drawAvatar(ctx, 326, 70, 18, '#059669', 'CB', false);
  ctx.fillStyle = theme.text;
  ctx.font = `700 14.5px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText('Grupo: Compas del Barrio', 354, 63);
  ctx.fillStyle = theme.muted;
  ctx.font = `500 11.5px ${FONT_STACK}`;
  ctx.fillText(added ? '6 miembros · En línea' : '4 miembros · En línea', 354, 80);

  // Add People button highlighted cleanly on hover
  const btns = [
    { x: 852, icon: '👤+' },
    { x: 894, icon: '📞' },
    { x: 936, icon: '📹' },
    { x: 978, icon: '⋮' },
  ];
  for (const b of btns) {
    const hovered = Math.hypot(cursorX - b.x, cursorY - 70) < 20;
    ctx.beginPath();
    ctx.arc(b.x, 70, 17, 0, Math.PI * 2);
    ctx.fillStyle = hovered ? theme.accentSoft : theme.surfaceAlt;
    ctx.fill();
    ctx.fillStyle = hovered ? theme.accent : theme.text;
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.icon, b.x, 71);
  }

  // Group chat messages
  const groupMsgs = [
    { sender: 'Carlos', text: '¿Quieren agregar a Mateo y Valentina al grupo?', y: 120, color: '#6366f1' },
    { sender: 'Sofía', text: 'Sí! Usa el botón de agregar personas arriba', y: 192, color: '#0284c7' },
  ];
  for (const m of groupMsgs) {
    fillRoundedRect(ctx, APP_X + 24, m.y, 410, 56, 14, theme.surface, theme.border, 1);
    ctx.fillStyle = m.color;
    ctx.font = `700 11.5px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(m.sender, APP_X + 40, m.y + 18);
    ctx.fillStyle = theme.text;
    ctx.font = `400 13.5px ${FONT_STACK}`;
    ctx.fillText(m.text, APP_X + 40, m.y + 39);
  }

  if (added) {
    fillRoundedRect(ctx, 470, 272, 340, 32, 10, theme.surfaceAlt, theme.border, 1);
    ctx.fillStyle = theme.muted;
    ctx.font = `600 12px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('Agregaste a Mateo Rivera y Valentina Cruz al grupo', 640, 288);
  }

  // Bottom composer bar
  const cy = TRAILER_HEIGHT - 64;
  ctx.fillStyle = theme.surface;
  ctx.fillRect(APP_X, cy, APP_W, 64);
  ctx.fillStyle = theme.border;
  ctx.fillRect(APP_X, cy, APP_W, 1);
  fillRoundedRect(ctx, 290, cy + 12, 640, 40, 20, theme.surfaceAlt, theme.border, 1);
  ctx.fillStyle = theme.muted;
  ctx.font = `400 13.5px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText('Escribir al grupo...', 310, cy + 33);

  // Add Group Members Modal (36.7s – 41.2s)
  if (t >= 36.7 && t < 41.2) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(APP_X, APP_Y, APP_W, APP_H);
    fillRoundedRect(ctx, 415, 205, 450, 310, 20, theme.surface, theme.border, 1);
    ctx.fillStyle = theme.text;
    ctx.font = `700 16.5px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Agregar personas al grupo', 442, 242);

    const contacts = [
      { name: 'Mateo Rivera', phone: '16 551 093 204', y: 300, checked: t >= 38.3, color: '#d97706', init: 'MR' },
      { name: 'Valentina Cruz', phone: '16 558 412 990', y: 360, checked: t >= 39.6, color: '#ec4899', init: 'VC' },
    ];
    for (const c of contacts) {
      fillRoundedRect(
        ctx,
        442,
        c.y,
        396,
        50,
        12,
        c.checked ? theme.accentSoft : theme.surfaceAlt,
        c.checked ? theme.accent : theme.border,
        1
      );
      // Checkbox
      fillRoundedRect(
        ctx,
        458,
        c.y + 15,
        20,
        20,
        5,
        c.checked ? theme.accent : theme.surface,
        c.checked ? theme.accent : theme.muted,
        1.5
      );
      if (c.checked) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 13px ${FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.fillText('✓', 468, c.y + 26);
      }
      drawAvatar(ctx, 505, c.y + 25, 16, c.color, c.init, false);
      ctx.fillStyle = theme.text;
      ctx.font = `600 13.5px ${FONT_STACK}`;
      ctx.textAlign = 'left';
      ctx.fillText(c.name, 532, c.y + 19);
      ctx.fillStyle = theme.muted;
      ctx.font = `400 11.5px ${FONT_STACK}`;
      ctx.fillText(c.phone, 532, c.y + 36);
    }

    const selCount = (t >= 38.3 ? 1 : 0) + (t >= 39.6 ? 1 : 0);
    fillRoundedRect(ctx, 635, 458, 203, 42, 12, selCount > 0 ? theme.accent : theme.muted);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Agregar al grupo (${selCount})`, 736, 479);
  }
}

function drawCallScene(ctx: CanvasRenderingContext2D, t: number) {
  const isConnected = t >= 48.2;

  // Full dark call screen inside app area
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(APP_X, APP_Y, APP_W, APP_H);

  if (!isConnected) {
    // Incoming / Ringing screen with subtle phone vibration shake
    const vibratePhase = (t - 45.2) % 1.3;
    const isVibrating = vibratePhase < 0.45;
    const shakeX = isVibrating ? Math.sin(t * 75) * 4 : 0;

    ctx.save();
    ctx.translate(shakeX, 0);
    // Expanding ring wave
    const pulse = (t * 1.4) % 1;
    ctx.beginPath();
    ctx.arc(640, 275, 58 + pulse * 52, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - pulse) * 0.5})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    drawAvatar(ctx, 640, 275, 56, '#059669', 'CB', false);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('Grupo: Compas del Barrio', 640, 366);
    ctx.fillStyle = '#38bdf8';
    ctx.font = `500 14px ${FONT_STACK}`;
    ctx.fillText(isVibrating ? 'Videollamada entrante · Vibrando...' : 'Videollamada entrante...', 640, 396);
    ctx.restore();

    // Decline / Answer circular buttons
    ctx.beginPath();
    ctx.arc(565, 585, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 20px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('✕', 565, 587);

    ctx.beginPath();
    ctx.arc(715, 585, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.fillText('📹', 715, 587);
  } else {
    // Active Connected Video Call Grid
    const elapsed = Math.floor(t - 48.2);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Videollamada activa · 00:0${elapsed}`, 640, 74);

    // 2x2 participant video tiles
    const tiles = [
      { x: 292, y: 102, name: 'Sofía Morales', init: 'SM', bg: '#1e293b', av: '#0284c7' },
      { x: 648, y: 102, name: 'Carlos Méndez', init: 'CM', bg: '#172554', av: '#6366f1' },
      { x: 292, y: 334, name: 'Mateo Rivera', init: 'MR', bg: '#1c1917', av: '#d97706' },
      { x: 648, y: 334, name: 'Tú', init: 'TU', bg: '#0f172a', av: '#059669' },
    ];
    for (const tile of tiles) {
      fillRoundedRect(ctx, tile.x, tile.y, 340, 216, 16, tile.bg, 'rgba(255,255,255,0.1)', 1);
      drawAvatar(ctx, tile.x + 170, tile.y + 96, 38, tile.av, tile.init, false);
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 13px ${FONT_STACK}`;
      ctx.textAlign = 'left';
      ctx.fillText(tile.name, tile.x + 16, tile.y + 194);
    }

    // Bottom Call Control Bar (including Minimize/PiP button at x=560, y=618)
    fillRoundedRect(ctx, 450, 586, 380, 64, 32, 'rgba(30,41,59,0.92)', 'rgba(255,255,255,0.12)', 1);
    const controls = [
      { x: 498, label: '🎙', bg: '#334155' },
      { x: 560, label: '⧉', bg: '#0284c7' }, // Floating PiP button
      { x: 622, label: '📹', bg: '#334155' },
      { x: 684, label: '🔊', bg: '#334155' },
      { x: 760, label: '✕', bg: '#ef4444' },
    ];
    for (const ctrl of controls) {
      ctx.beginPath();
      ctx.arc(ctrl.x, 618, 22, 0, Math.PI * 2);
      ctx.fillStyle = ctrl.bg;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 15px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(ctrl.label, ctrl.x, 620);
    }
  }
}

function drawGamesScene(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  t: number,
  cursorX: number,
  cursorY: number
) {
  drawMainHeader(ctx, theme, cursorX, cursorY);

  const inTicTacToe = t >= 58.6;

  if (!inTicTacToe) {
    ctx.fillStyle = theme.text;
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Sala de Juegos Grupales', APP_X + 24, 132);
    ctx.fillStyle = theme.muted;
    ctx.font = `400 13px ${FONT_STACK}`;
    ctx.fillText('Juega en tiempo real con tus amigos y grupos', APP_X + 24, 155);

    const games = [
      { x: 284, y: 185, title: 'Gato / Tres en Raya', desc: 'Partida rápida 1 vs 1 o en grupo', icon: '❌⭕' },
      { x: 648, y: 185, title: 'Trivia Grupal', desc: 'Preguntas rápidas con marcador', icon: '🧠' },
      { x: 284, y: 345, title: 'Adivina el Dibujo', desc: 'Dibuja y adivina en vivo', icon: '🎨' },
      { x: 648, y: 345, title: 'Piedra, Papel o Tijera', desc: 'Rondas eliminatorias', icon: '✊✋' },
    ];
    for (const g of games) {
      const hovered =
        cursorX >= g.x && cursorX <= g.x + 344 && cursorY >= g.y && cursorY <= g.y + 140;
      fillRoundedRect(
        ctx,
        g.x,
        g.y,
        344,
        140,
        16,
        hovered ? theme.accentSoft : theme.surface,
        hovered ? theme.accent : theme.border,
        hovered ? 2 : 1
      );
      ctx.font = `700 26px ${FONT_STACK}`;
      ctx.textAlign = 'left';
      ctx.fillText(g.icon, g.x + 22, g.y + 44);
      ctx.fillStyle = theme.text;
      ctx.font = `700 15.5px ${FONT_STACK}`;
      ctx.fillText(g.title, g.x + 22, g.y + 84);
      ctx.fillStyle = theme.muted;
      ctx.font = `400 12.5px ${FONT_STACK}`;
      ctx.fillText(g.desc, g.x + 22, g.y + 108);
    }
  } else {
    // Active Tic-Tac-Toe Board
    ctx.fillStyle = theme.text;
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('Gato / Tres en Raya · Tú (X) vs Sofía (O)', 640, 144);

    const board: ('' | 'X' | 'O')[] = ['', '', '', '', '', '', '', '', ''];
    if (t >= 60.1) board[4] = 'X';
    if (t >= 61.2) board[0] = 'O';
    if (t >= 62.3) board[2] = 'X';
    if (t >= 63.4) board[3] = 'O';
    if (t >= 64.5) board[6] = 'X';

    const startX = 505;
    const startY = 240;
    const cell = 90;
    const won = t >= 64.5;

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const idx = r * 3 + c;
        const cx = startX + c * cell;
        const cy = startY + r * cell;
        const isWinCell = won && (idx === 2 || idx === 4 || idx === 6);
        fillRoundedRect(
          ctx,
          cx + 4,
          cy + 4,
          cell - 8,
          cell - 8,
          14,
          isWinCell ? '#dcfce7' : theme.surface,
          isWinCell ? '#16a34a' : theme.border,
          isWinCell ? 2.5 : 1.5
        );
        if (board[idx]) {
          ctx.fillStyle = board[idx] === 'X' ? '#0284c7' : '#e11d48';
          ctx.font = `800 38px ${FONT_STACK}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(board[idx], cx + cell / 2, cy + cell / 2 + 2);
        }
      }
    }

    if (won) {
      fillRoundedRect(ctx, 495, 536, 290, 44, 12, '#ecfdf5', '#10b981', 1.5);
      ctx.fillStyle = '#047857';
      ctx.font = `700 14px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText('¡Ganaste la partida! +50 puntos', 640, 558);
    }
  }

  drawBottomNav(ctx, theme, 'games', cursorX, cursorY);
}

function drawMarketplaceScene(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  t: number,
  cursorX: number,
  cursorY: number
) {
  drawMainHeader(ctx, theme, cursorX, cursorY);

  const techFilter = t >= 69.7;
  const filters = [
    { label: 'Todos', x: 284, w: 86, active: !techFilter },
    { label: 'Tecnología', x: 380, w: 106, active: techFilter },
    { label: 'Videojuegos', x: 496, w: 112, active: false },
    { label: 'Hogar', x: 618, w: 82, active: false },
  ];
  for (const f of filters) {
    fillRoundedRect(
      ctx,
      f.x,
      148,
      f.w,
      34,
      10,
      f.active ? theme.accent : theme.surface,
      f.active ? theme.accent : theme.border,
      1
    );
    ctx.fillStyle = f.active ? '#ffffff' : theme.text;
    ctx.font = `600 12.5px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.label, f.x + f.w / 2, 165);
  }

  const allItems = [
    { title: 'Audífonos Bluetooth', price: '$45', seller: 'Carlos M.', bg: '#dbeafe', icon: '🎧', tech: true },
    { title: 'Teclado Mecánico', price: '$65', seller: 'Sofía M.', bg: '#e0e7ff', icon: '⌨', tech: true },
    { title: 'Bicicleta Urbana', price: '$180', seller: 'Mateo R.', bg: '#dcfce7', icon: '🚲', tech: false },
    { title: 'Mochila Escolar', price: '$32', seller: 'Ana L.', bg: '#fef3c7', icon: '🎒', tech: false },
  ];
  const visible = techFilter ? allItems.filter((i) => i.tech) : allItems;

  visible.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = 284 + col * 364;
    const iy = 204 + row * 214;
    fillRoundedRect(ctx, ix, iy, 348, 198, 16, theme.surface, theme.border, 1);
    fillRoundedRect(ctx, ix + 10, iy + 10, 328, 108, 12, item.bg);
    ctx.font = `700 40px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(item.icon, ix + 174, iy + 68);

    ctx.fillStyle = theme.text;
    ctx.font = `700 14.5px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(item.title, ix + 16, iy + 142);

    ctx.fillStyle = theme.accent;
    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(item.price, ix + 332, iy + 142);

    ctx.fillStyle = theme.muted;
    ctx.font = `400 12px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Vendedor: ${item.seller}`, ix + 16, iy + 168);
  });

  // Product detail modal (71.5s – 74.1s)
  if (t >= 71.5 && t < 74.1) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(APP_X, APP_Y, APP_W, APP_H);
    fillRoundedRect(ctx, 415, 175, 450, 360, 20, theme.surface, theme.border, 1);
    fillRoundedRect(ctx, 435, 224, 410, 145, 14, '#dbeafe');
    ctx.font = `700 54px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('🎧', 640, 302);

    ctx.fillStyle = theme.muted;
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText('×', 845, 198);

    ctx.fillStyle = theme.text;
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Audífonos Bluetooth · $45', 435, 398);
    ctx.fillStyle = theme.muted;
    ctx.font = `400 13px ${FONT_STACK}`;
    ctx.fillText('Excelente estado, incluye estuche de carga rápida.', 435, 426);

    fillRoundedRect(ctx, 435, 466, 410, 46, 12, theme.accent);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 14px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('Chatear con el vendedor', 640, 489);
  }

  drawBottomNav(ctx, theme, 'market', cursorX, cursorY);
}

function drawNewsScene(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  t: number,
  cursorX: number,
  cursorY: number
) {
  drawMainHeader(ctx, theme, cursorX, cursorY);

  const scrollOffset = t > 77.2 ? Math.min(130, (t - 77.2) * 65) : 0;

  ctx.save();
  ctx.beginPath();
  ctx.rect(APP_X, APP_Y + 56, APP_W, APP_H - 120);
  ctx.clip();

  const articles = [
    {
      cat: 'Tecnología · Hoy',
      title: 'Nuevas herramientas de comunicación rápida en celulares',
      desc: 'Las aplicaciones web progresivas permiten videollamadas continuas y alertas instantáneas.',
    },
    {
      cat: 'Ciencia · Hace 2h',
      title: 'Avances en baterías de larga duración para dispositivos portátiles',
      desc: 'Nuevos materiales permiten cargas más rápidas y menor calentamiento diario.',
    },
    {
      cat: 'Comunidad · Hace 4h',
      title: 'Los juegos grupales en chat crecen como forma de reunión diaria',
      desc: 'Partidas cortas desde la misma conversación mantienen a los grupos activos.',
    },
  ];

  articles.forEach((art, idx) => {
    const ay = 118 + idx * 172 - scrollOffset;
    fillRoundedRect(ctx, APP_X + 20, ay, APP_W - 40, 152, 16, theme.surface, theme.border, 1);
    ctx.fillStyle = theme.accent;
    ctx.font = `600 12px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(art.cat, APP_X + 40, ay + 28);

    ctx.fillStyle = theme.text;
    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.fillText(art.title, APP_X + 40, ay + 58);

    ctx.fillStyle = theme.muted;
    ctx.font = `400 13px ${FONT_STACK}`;
    ctx.fillText(art.desc, APP_X + 40, ay + 88);

    fillRoundedRect(ctx, APP_X + 40, ay + 110, 156, 28, 8, theme.surfaceAlt);
    ctx.fillStyle = theme.text;
    ctx.font = `600 11.5px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('Compartir en chat', APP_X + 118, ay + 124);
  });

  ctx.restore();
  drawBottomNav(ctx, theme, 'news', cursorX, cursorY);
}

function drawSettingsScene(
  ctx: CanvasRenderingContext2D,
  theme: ThemeColors,
  t: number,
  cursorX: number,
  cursorY: number
) {
  drawMainHeader(ctx, theme, cursorX, cursorY);

  const subTab: 'profile' | 'sounds' | 'account' =
    t >= 87.9 ? 'account' : t >= 84.8 ? 'sounds' : 'profile';

  const tabs = [
    { id: 'profile', label: 'Perfil', x: 284, w: 156 },
    { id: 'device', label: 'Dispositivo', x: 448, w: 156 },
    { id: 'sounds', label: 'Sonidos', x: 612, w: 156 },
    { id: 'account', label: 'Cuenta', x: 776, w: 156 },
  ];

  for (const tab of tabs) {
    const active = tab.id === subTab;
    fillRoundedRect(
      ctx,
      tab.x,
      124,
      tab.w,
      36,
      10,
      active ? theme.accent : theme.surface,
      active ? theme.accent : theme.border,
      1
    );
    ctx.fillStyle = active ? '#ffffff' : theme.muted;
    ctx.font = `600 12.5px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tab.label, tab.x + tab.w / 2, 142);
  }

  if (subTab === 'profile') {
    fillRoundedRect(ctx, 284, 182, 712, 165, 16, theme.surface, theme.border, 1);
    drawAvatar(ctx, 344, 246, 36, '#0284c7', 'TU', true);
    ctx.fillStyle = theme.text;
    ctx.font = `700 17px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText('Tu Perfil en PidgeX', 400, 232);
    ctx.fillStyle = theme.muted;
    ctx.font = `400 13px ${FONT_STACK}`;
    ctx.fillText('Fondos personalizados · Modo nocturno · Temas mensuales', 400, 258);
  } else if (subTab === 'sounds') {
    const toggleOn = t >= 86.2;
    const rows = [
      {
        title: 'Sonido y vibración de mensajes',
        sub: 'Usa el tono configurado en tu celular y vibra al recibir mensajes',
        y: 192,
        on: true,
      },
      {
        title: 'Llamadas estilo WhatsApp (pantalla activa)',
        sub: 'Prende la pantalla y vibra repetidamente al recibir llamadas',
        y: 266,
        on: toggleOn,
      },
      {
        title: 'Notificaciones en segundo plano (Push)',
        sub: 'Recibe avisos incluso con la app cerrada',
        y: 340,
        on: true,
      },
    ];
    for (const row of rows) {
      fillRoundedRect(ctx, 284, row.y, 712, 62, 14, theme.surface, theme.border, 1);
      ctx.fillStyle = theme.text;
      ctx.font = `700 14px ${FONT_STACK}`;
      ctx.textAlign = 'left';
      ctx.fillText(row.title, 306, row.y + 22);
      ctx.fillStyle = theme.muted;
      ctx.font = `400 12px ${FONT_STACK}`;
      ctx.fillText(row.sub, 306, row.y + 44);

      // Clean toggle switch
      fillRoundedRect(ctx, 906, row.y + 18, 52, 26, 13, row.on ? '#0284c7' : '#475569');
      ctx.beginPath();
      ctx.arc(row.on ? 945 : 919, row.y + 31, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  } else {
    // Account tab showing clean install & tools buttons
    const items = [
      { label: 'Instalar PidgeX en celular o tablet', primary: true, y: 196 },
      { label: 'Recorrido por las funciones', primary: false, y: 254 },
      { label: 'Fondos de pantalla personalizados', primary: false, y: 312 },
    ];
    for (const item of items) {
      fillRoundedRect(
        ctx,
        284,
        item.y,
        712,
        46,
        12,
        item.primary ? theme.accent : theme.surface,
        item.primary ? theme.accent : theme.border,
        1
      );
      ctx.fillStyle = item.primary ? '#ffffff' : theme.text;
      ctx.font = `600 13.5px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(item.label, 640, item.y + 23);
    }
  }

  drawBottomNav(ctx, theme, 'settings', cursorX, cursorY);
}

// ---------------------------------------------------------------------------
// Realistic Standard OS Mouse Cursor
// ---------------------------------------------------------------------------
function drawMouseCursor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isClicking: boolean,
  clickRipple: number,
  pointer: boolean
) {
  ctx.save();

  // Subtle normal click feedback ring (not neon/AI — just a faint standard screen-recorder click ring)
  if (clickRipple >= 0 && clickRipple <= 1) {
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 6 + clickRipple * 18, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(2, 132, 199, ${(1 - clickRipple) * 0.55})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.translate(x, y);
  if (isClicking) {
    ctx.scale(0.9, 0.9);
  }

  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;

  if (pointer) {
    // Clean OS pointing hand cursor
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-4, 11);
    ctx.lineTo(-6, 13);
    ctx.lineTo(0, 21);
    ctx.lineTo(10, 21);
    ctx.lineTo(13, 15);
    ctx.lineTo(13, 9);
    ctx.lineTo(10, 8);
    ctx.lineTo(10, 7);
    ctx.lineTo(7, 6);
    ctx.lineTo(7, 5);
    ctx.lineTo(4, 5);
    ctx.lineTo(4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic crisp OS arrow cursor
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 20);
    ctx.lineTo(5, 15.5);
    ctx.lineTo(9, 23);
    ctx.lineTo(12, 21.5);
    ctx.lineTo(8, 14);
    ctx.lineTo(14.5, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Main Deterministic Frame Renderer (1280 x 720, 0.0s .. 90.0s)
// ---------------------------------------------------------------------------
export function renderTrailerFrame(ctx: CanvasRenderingContext2D, rawTimeSec: number): void {
  const t = Math.max(0, Math.min(TRAILER_DURATION, rawTimeSec));
  const isNight = t >= 81.2;
  const theme = getTheme(isNight);
  const cursor = getCursorState(t);

  // Outer clean desktop browser background
  ctx.fillStyle = theme.outerBg;
  ctx.fillRect(0, 0, TRAILER_WIDTH, TRAILER_HEIGHT);

  // App column container
  ctx.fillStyle = theme.appBg;
  ctx.fillRect(APP_X, APP_Y, APP_W, APP_H);
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(APP_X, APP_Y, APP_W, APP_H);

  // Route to exact screen based on mouse clicks in timeline
  if (t < 7.4) {
    drawChatsListScene(ctx, theme, t, cursor.x, cursor.y, false);
  } else if (t < 32.3) {
    drawSofiaChatScene(ctx, theme, t, cursor.x, cursor.y);
  } else if (t < 34.4) {
    drawChatsListScene(ctx, theme, t, cursor.x, cursor.y, false);
  } else if (t < 45.2) {
    drawGroupChatScene(ctx, theme, t, cursor.x, cursor.y);
  } else if (t < 51.0) {
    drawCallScene(ctx, t);
  } else if (t < 57.0) {
    drawChatsListScene(ctx, theme, t, cursor.x, cursor.y, t < 54.6);
  } else if (t < 68.0) {
    drawGamesScene(ctx, theme, t, cursor.x, cursor.y);
  } else if (t < 76.4) {
    drawMarketplaceScene(ctx, theme, t, cursor.x, cursor.y);
  } else if (t < 79.8) {
    drawNewsScene(ctx, theme, t, cursor.x, cursor.y);
  } else if (t < 83.4) {
    drawChatsListScene(ctx, theme, t, cursor.x, cursor.y, false);
  } else {
    drawSettingsScene(ctx, theme, t, cursor.x, cursor.y);
  }

  // Draw browser chrome on top so nothing clips over it
  drawBrowserChrome(ctx, theme);

  // Draw realistic OS mouse cursor on top of everything
  drawMouseCursor(ctx, cursor.x, cursor.y, cursor.isClicking, cursor.clickRipple, cursor.pointer);
}
