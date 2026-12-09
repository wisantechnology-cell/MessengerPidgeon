import React, { useEffect, useRef, useState, useCallback } from 'react';
import { domToCanvas } from 'modern-screenshot';
import {
  X,
  Volume2,
  VolumeX,
  Download,
  CheckCircle2,
  Loader2,
  Share2,
} from 'lucide-react';
import { TrailerAudioEngine, TrailerSfxType } from '../utils/trailerAudioEngine';

export const TRAILER_DURATION = 90; // Exact 1:30

interface AppTrailerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isNightMode?: boolean;
  onResetAppForTrailer: () => void;
  onCloseTransientModals: () => void;
  onRestoreAfterTrailer: () => void;
}

interface TrailerStep {
  atSec: number;
  label: string;
  targetId?: string;
  action: 'click' | 'scroll' | 'closeModals' | 'resetChats' | 'sfxOnly';
  scrollY?: number;
  sfx?: TrailerSfxType;
}

// 100% REAL PidgeX walkthrough — operates the actual live app buttons, real games, real news, real store, real settings
const TRAILER_SCRIPT: TrailerStep[] = [
  // 0:00 – 0:11: Real ChatsListView & Nuevo Grupo
  { atSec: 0.1, label: 'Inicio y Chats', action: 'resetChats' },
  { atSec: 2.0, label: 'Crear grupo', targetId: 'chats-new-group-btn', action: 'click', sfx: 'mouseClick' },
  { atSec: 6.2, label: 'Chats', action: 'closeModals', sfx: 'mouseClick' },
  { atSec: 8.2, label: 'Conversación real', targetId: 'chat-row-0', action: 'click', sfx: 'mouseClick' },

  // 0:11 – 0:25: Real ChatView + Attach Sheet + Stickers con Audio
  { atSec: 11.4, label: 'Menú de adjuntos', targetId: 'chat-attach-btn', action: 'click', sfx: 'mouseClick' },
  { atSec: 15.0, label: 'Stickers con GIF y Audio', targetId: 'chat-audio-stickers-btn', action: 'click', sfx: 'mouseClick' },
  { atSec: 21.0, label: 'Volver al chat', action: 'closeModals', sfx: 'mouseClick' },
  { atSec: 23.0, label: 'Volver a Chats', targetId: 'chat-back-btn', action: 'click', sfx: 'mouseClick' },

  // 0:25 – 0:51: Real WaitingRoomView (Juegos Grupales + Mini Juegos Arcade)
  { atSec: 25.4, label: 'Sala de Juegos', targetId: 'nav-games', action: 'click', sfx: 'navTab' },
  { atSec: 28.4, label: 'Juegos Grupales y Arcade', action: 'scroll', scrollY: 360, sfx: 'scrollTick' },
  { atSec: 31.8, label: 'Tres en Raya (Eugenio vs IA)', targetId: 'game-card-tictactoe', action: 'click', sfx: 'mouseClick' },
  { atSec: 34.0, label: 'Jugando Tres en Raya', targetId: 'ttt-cell-4', action: 'click', sfx: 'gameMove' },
  { atSec: 36.2, label: 'Jugando Tres en Raya', targetId: 'ttt-cell-2', action: 'click', sfx: 'gameMove' },
  { atSec: 38.4, label: 'Jugando Tres en Raya', targetId: 'ttt-cell-6', action: 'click', sfx: 'gameMove' },
  { atSec: 40.4, label: 'Sala de Juegos', targetId: 'ttt-back-btn', action: 'click', sfx: 'mouseClick' },
  { atSec: 42.4, label: 'Memoria Mensajera', targetId: 'game-card-memory', action: 'click', sfx: 'mouseClick' },
  { atSec: 44.3, label: 'Jugando Memoria', targetId: 'mem-card-0', action: 'click', sfx: 'gameMove' },
  { atSec: 45.8, label: 'Jugando Memoria', targetId: 'mem-card-5', action: 'click', sfx: 'gameMove' },
  { atSec: 47.4, label: 'Jugando Memoria', targetId: 'mem-card-2', action: 'click', sfx: 'gameMove' },
  { atSec: 49.2, label: 'Sala de Juegos', targetId: 'mem-back-btn', action: 'click', sfx: 'mouseClick' },

  // 0:51 – 1:04: Real MarketplaceView
  { atSec: 51.2, label: 'Tienda PidgeX', targetId: 'nav-marketplace', action: 'click', sfx: 'navTab' },
  { atSec: 54.0, label: 'Tienda · Tecnología', targetId: 'market-cat-tech', action: 'click', sfx: 'mouseClick' },
  { atSec: 56.5, label: 'Tienda · Videojuegos', targetId: 'market-cat-gaming', action: 'click', sfx: 'mouseClick' },
  { atSec: 58.8, label: 'Tienda · Todos', targetId: 'market-cat-all', action: 'click', sfx: 'mouseClick' },
  { atSec: 61.2, label: 'Productos publicados', action: 'scroll', scrollY: 220, sfx: 'scrollTick' },

  // 1:04 – 1:17: Real NewsView (NP · Noticias PidgeX)
  { atSec: 64.2, label: 'Noticias PidgeX (NP)', targetId: 'nav-news', action: 'click', sfx: 'navTab' },
  { atSec: 67.2, label: 'Titulares reales', action: 'scroll', scrollY: 420, sfx: 'scrollTick' },
  { atSec: 70.0, label: 'Noticias · Ciencia', targetId: 'news-cat-ciencia', action: 'click', sfx: 'mouseClick' },
  { atSec: 72.5, label: 'Noticias · Tecnología', targetId: 'news-cat-tecnologia', action: 'click', sfx: 'mouseClick' },
  { atSec: 74.8, label: 'Noticias · Todas', targetId: 'news-cat-all', action: 'click', sfx: 'mouseClick' },

  // 1:17 – 1:30: Real Night Mode + Real SettingsProfileView
  { atSec: 77.2, label: 'Chats', targetId: 'nav-chats', action: 'click', sfx: 'navTab' },
  { atSec: 79.2, label: 'Modo Nocturno', targetId: 'header-night-btn', action: 'click', sfx: 'toggleSwitch' },
  { atSec: 81.2, label: 'Ajustes · Perfil', targetId: 'nav-settings', action: 'click', sfx: 'navTab' },
  { atSec: 83.2, label: 'Ajustes · Dispositivo', targetId: 'settings-tab-device', action: 'click', sfx: 'mouseClick' },
  { atSec: 85.2, label: 'Notificaciones y Sonidos', targetId: 'settings-tab-sounds', action: 'click', sfx: 'mouseClick' },
  { atSec: 86.2, label: 'Notificaciones y Sonidos', action: 'sfxOnly', sfx: 'msgReceive' },
  { atSec: 87.8, label: 'Ajustes · Cuenta', targetId: 'settings-tab-account', action: 'click', sfx: 'mouseClick' },
];

const TRANSPARENT_PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.min(TRAILER_DURATION, Math.floor(sec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function pickSupportedRecorderMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'mp4' };
  }
  // Prefer MP4 first so mobile devices (iOS/Android) save cleanly into Photos Gallery & Files
  const candidates: { mimeType: string; ext: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const item of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(item.mimeType)) {
        return item;
      }
    } catch {
      // continue
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function findScrollableContainer(): HTMLElement | null {
  const mains = Array.from(document.querySelectorAll('main')) as HTMLElement[];
  for (const el of mains) {
    if (el.scrollHeight > el.clientHeight + 20 && el.offsetParent !== null) {
      return el;
    }
  }
  return null;
}

function drawOsCursorOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isClicking: boolean,
  clickRipple: number
) {
  ctx.save();

  if (clickRipple >= 0 && clickRipple <= 1) {
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 6 + clickRipple * 18, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(2, 132, 199, ${(1 - clickRipple) * 0.65})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.translate(x, y);
  if (isClicking) ctx.scale(0.88, 0.88);

  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(5.5, 17);
  ctx.lineTo(10, 25);
  ctx.lineTo(13, 23.5);
  ctx.lineTo(8.8, 15.5);
  ctx.lineTo(16, 15.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export const AppTrailerModal: React.FC<AppTrailerModalProps> = ({
  isOpen,
  onClose,
  isNightMode = false,
  onResetAppForTrailer,
  onCloseTransientModals,
  onRestoreAfterTrailer,
}) => {
  const audioEngineRef = useRef<TrailerAudioEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const bgTickRef = useRef<number | null>(null);
  const lastWallMsRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const executedStepsRef = useRef<Set<number>>(new Set());

  // Live smooth mouse cursor coordinates (viewport pixels)
  const cursorPosRef = useRef<{ x: number; y: number }>({ x: 320, y: 240 });
  const cursorStartRef = useRef<{ x: number; y: number; t: number }>({ x: 320, y: 240, t: 0 });
  const cursorTargetRef = useRef<{ x: number; y: number; arriveAt: number }>({
    x: 320,
    y: 240,
    arriveAt: 0,
  });
  const lastClickAtRef = useRef<number>(-10);

  // Automatic real-DOM background video recording (captures automatically from 0:00 while playing!)
  const recordCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const latestDomFrameRef = useRef<HTMLCanvasElement | null>(null);
  const isCapturingDomRef = useRef<boolean>(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const isRecordingRef = useRef<boolean>(false);
  const recordingCancelledRef = useRef<boolean>(false);
  const autoSaveOnFinishRef = useRef<boolean>(false);
  const readyBlobRef = useRef<Blob | null>(null);

  const [currentTime, setCurrentTime] = useState<number>(0);
  const [currentLabel, setCurrentLabel] = useState<string>('Inicio y Chats');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [autoSaveQueued, setAutoSaveQueued] = useState<boolean>(false);
  const [downloadReadyUrl, setDownloadReadyUrl] = useState<string | null>(null);
  const [downloadExt, setDownloadExt] = useState<'mp4' | 'webm'>('mp4');
  const [downloadMime, setDownloadMime] = useState<string>('video/mp4');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [canNativeShareFile, setCanNativeShareFile] = useState<boolean>(false);
  const [cursorUi, setCursorUi] = useState<{ x: number; y: number; clicking: boolean; ripple: number }>({
    x: 320,
    y: 240,
    clicking: false,
    ripple: -1,
  });

  const getAudioEngine = useCallback(() => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new TrailerAudioEngine();
    }
    return audioEngineRef.current;
  }, []);

  const saveVideoToDevice = useCallback(
    async (
      blob: Blob,
      url: string,
      ext: 'mp4' | 'webm',
      mime: string,
      preferGalleryShare: boolean
    ) => {
      const filename = `PidgeX-Trailer-1m30s.${ext}`;
      const file = new File([blob], filename, { type: mime || blob.type || 'video/mp4' });

      // On iOS (or when user explicitly taps Gallery Share), use the native OS Share/Save-to-Photos sheet
      const shouldUseShare =
        (preferGalleryShare || isIosDevice()) &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] });

      if (shouldUseShare) {
        try {
          await navigator.share({
            files: [file],
            title: 'Tráiler PidgeX (1:30)',
            text: 'Guarda el video en tu galería o archivos',
          });
          setSaveFeedback('Guardado en tu galería / archivos');
          return;
        } catch (err: any) {
          if (err?.name === 'AbortError') return;
          // Fall through to standard file download
        }
      }

      // Direct save to device Files / Downloads / Gallery
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setSaveFeedback(`Descargado en tus archivos (${filename})`);
    },
    []
  );

  const stopRecordingInternal = useCallback((cancel: boolean) => {
    recordingCancelledRef.current = cancel;
    isRecordingRef.current = false;
    setIsRecording(false);
    if (bgTickRef.current) {
      window.clearInterval(bgTickRef.current);
      bgTickRef.current = null;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
  }, []);

  const getElementCenter = (targetId: string): { el: HTMLElement; x: number; y: number } | null => {
    const el = document.querySelector(`[data-trailer-id="${targetId}"]`) as HTMLElement | null;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;
    return {
      el,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  // Capture real DOM pixels of PidgeX (automatically excluding our floating controls)
  const captureRealDomFrame = useCallback(async () => {
    if (!isRecordingRef.current || isCapturingDomRef.current) return;
    const stageEl = document.getElementById('pidgex-app-stage') || document.body;
    if (!stageEl) return;

    isCapturingDomRef.current = true;
    try {
      const vw = Math.max(360, window.innerWidth);
      const vh = Math.max(480, window.innerHeight);
      const scale = Math.min(1, 1280 / vw);
      const snapshot = await Promise.race([
        domToCanvas(stageEl, {
          width: vw,
          height: vh,
          scale,
          fetch: {
            requestInit: { mode: 'cors' },
            placeholderImage: TRANSPARENT_PIXEL,
          },
          filter: (node) => {
            if (node instanceof HTMLElement && node.dataset?.trailerIgnore === 'true') {
              return false;
            }
            return true;
          },
        }),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1600)),
      ]);

      if (snapshot && isRecordingRef.current) {
        latestDomFrameRef.current = snapshot;
      }
    } catch {
      // Keep last real DOM frame seamlessly
    } finally {
      isCapturingDomRef.current = false;
    }
  }, []);

  const compositeRecordingFrame = useCallback(
    (nowSec: number) => {
      const recCanvas = recordCanvasRef.current;
      if (!recCanvas) return;
      const ctx = recCanvas.getContext('2d');
      if (!ctx) return;

      const rw = recCanvas.width;
      const rh = recCanvas.height;
      ctx.fillStyle = isNightMode ? '#0b0f17' : '#f4f7fb';
      ctx.fillRect(0, 0, rw, rh);

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);

      const frame = latestDomFrameRef.current;
      let drawX = 0;
      let drawY = 0;
      let drawW = rw;
      let drawH = rh;

      if (frame && frame.width > 0 && frame.height > 0) {
        const scale = Math.min(rw / frame.width, rh / frame.height);
        drawW = frame.width * scale;
        drawH = frame.height * scale;
        drawX = (rw - drawW) / 2;
        drawY = (rh - drawH) / 2;
        ctx.drawImage(frame, drawX, drawY, drawW, drawH);
      }

      const cx = drawX + (cursorPosRef.current.x / vw) * drawW;
      const cy = drawY + (cursorPosRef.current.y / vh) * drawH;
      const dtClick = nowSec - lastClickAtRef.current;
      const isClicking = dtClick >= -0.04 && dtClick <= 0.14;
      const clickRipple = dtClick >= 0 && dtClick <= 0.38 ? dtClick / 0.38 : -1;

      drawOsCursorOnCanvas(ctx, cx, cy, isClicking, clickRipple);
    },
    [isNightMode]
  );

  const executeStep = useCallback(
    (step: TrailerStep, nowSec: number) => {
      setCurrentLabel(step.label);

      if (step.sfx) {
        getAudioEngine().play(step.sfx);
      }

      if (step.action === 'resetChats') {
        onResetAppForTrailer();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (step.action === 'closeModals') {
        onCloseTransientModals();
        const closeBtn = document.querySelector(
          'button[aria-label="Cerrar"], button[aria-label="Cerrar modal"]'
        ) as HTMLElement | null;
        if (closeBtn && closeBtn.dataset?.trailerIgnore !== 'true') {
          closeBtn.click();
        }
        lastClickAtRef.current = nowSec;
        return;
      }

      if (step.action === 'scroll') {
        const scroller = findScrollableContainer();
        if (scroller) {
          scroller.scrollTo({ top: step.scrollY ?? 300, behavior: 'smooth' });
        } else {
          window.scrollTo({ top: step.scrollY ?? 300, behavior: 'smooth' });
        }
        return;
      }

      if (step.action === 'click' && step.targetId) {
        const hit = getElementCenter(step.targetId);
        if (hit) {
          hit.el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          cursorPosRef.current = { x: hit.x, y: hit.y };
          lastClickAtRef.current = nowSec;
          hit.el.click();
        }
      }
    },
    [getAudioEngine, onResetAppForTrailer, onCloseTransientModals]
  );

  const updateCursorGlide = useCallback((nowSec: number) => {
    const nextStep = TRAILER_SCRIPT.find(
      (s, idx) => !executedStepsRef.current.has(idx) && s.targetId && s.atSec > nowSec
    );

    if (nextStep && nextStep.targetId && nextStep.atSec - nowSec <= 1.6) {
      const hit = getElementCenter(nextStep.targetId);
      if (hit) {
        const isNewTarget = Math.abs(cursorTargetRef.current.arriveAt - nextStep.atSec) > 0.05;
        if (isNewTarget) {
          cursorStartRef.current = {
            x: cursorPosRef.current.x,
            y: cursorPosRef.current.y,
            t: nowSec,
          };
          cursorTargetRef.current = {
            x: hit.x,
            y: hit.y,
            arriveAt: nextStep.atSec,
          };
        } else {
          cursorTargetRef.current.x = hit.x;
          cursorTargetRef.current.y = hit.y;
        }
      }
    }

    const start = cursorStartRef.current;
    const target = cursorTargetRef.current;
    if (target.arriveAt > start.t) {
      const span = Math.max(0.15, target.arriveAt - start.t);
      const rawU = Math.max(0, Math.min(1, (nowSec - start.t) / span));
      const u = rawU < 0.5 ? 4 * rawU * rawU * rawU : 1 - Math.pow(-2 * rawU + 2, 3) / 2;
      const dist = Math.hypot(target.x - start.x, target.y - start.y);
      const arc = dist > 80 ? Math.sin(rawU * Math.PI) * Math.min(20, dist * 0.04) : 0;
      cursorPosRef.current = {
        x: start.x + (target.x - start.x) * u,
        y: start.y + (target.y - start.y) * u - arc,
      };
    }

    const dtClick = nowSec - lastClickAtRef.current;
    setCursorUi({
      x: cursorPosRef.current.x,
      y: cursorPosRef.current.y,
      clicking: dtClick >= -0.04 && dtClick <= 0.14,
      ripple: dtClick >= 0 && dtClick <= 0.36 ? dtClick / 0.36 : -1,
    });
  }, []);

  const stepClock = useCallback(() => {
    if (!isPlayingRef.current) return;
    const now = performance.now();
    const dt = Math.min(0.12, Math.max(0, (now - lastWallMsRef.current) / 1000));
    lastWallMsRef.current = now;

    const nextSec = Math.min(TRAILER_DURATION, currentTimeRef.current + dt);
    currentTimeRef.current = nextSec;

    TRAILER_SCRIPT.forEach((step, idx) => {
      if (!executedStepsRef.current.has(idx) && nextSec >= step.atSec) {
        executedStepsRef.current.add(idx);
        executeStep(step, nextSec);
      }
    });

    updateCursorGlide(nextSec);
    setCurrentTime(nextSec);

    if (isRecordingRef.current) {
      compositeRecordingFrame(nextSec);
      void captureRealDomFrame();
    }

    if (nextSec >= TRAILER_DURATION) {
      // Finish the automatic background recording on first full pass, then seamlessly loop the video!
      if (isRecordingRef.current) {
        stopRecordingInternal(false);
      }
      executedStepsRef.current = new Set();
      currentTimeRef.current = 0;
      setCurrentTime(0);
      setCurrentLabel('Inicio y Chats');
      lastClickAtRef.current = -10;
      onResetAppForTrailer();
      lastWallMsRef.current = performance.now();
    }
  }, [
    executeStep,
    updateCursorGlide,
    compositeRecordingFrame,
    captureRealDomFrame,
    stopRecordingInternal,
    onResetAppForTrailer,
  ]);

  // Begin silent background real-DOM recording immediately on open so the 1:30 file is ready without re-watching!
  const startAutoBackgroundRecording = useCallback(async () => {
    if (readyBlobRef.current || isRecordingRef.current || typeof MediaRecorder === 'undefined') {
      return;
    }
    try {
      const engine = getAudioEngine();
      engine.ensureInitialized();

      const recCanvas = document.createElement('canvas');
      recCanvas.width = 1280;
      recCanvas.height = 720;
      recordCanvasRef.current = recCanvas;
      latestDomFrameRef.current = null;

      await new Promise((r) => window.setTimeout(r, 120));
      if (!isPlayingRef.current) return;

      isRecordingRef.current = true;
      await captureRealDomFrame();
      compositeRecordingFrame(currentTimeRef.current);

      const videoStream = recCanvas.captureStream(30);
      const audioStream = engine.getRecordingStream();
      const tracks: MediaStreamTrack[] = [
        ...videoStream.getVideoTracks(),
        ...(audioStream ? audioStream.getAudioTracks() : []),
      ];
      const combinedStream = new MediaStream(tracks);

      const { mimeType, ext } = pickSupportedRecorderMime();
      const finalMime = mimeType || (ext === 'mp4' ? 'video/mp4' : 'video/webm');
      setDownloadExt(ext);
      setDownloadMime(finalMime);

      const options: MediaRecorderOptions = {
        videoBitsPerSecond: 3_500_000,
        audioBitsPerSecond: 128_000,
      };
      if (mimeType) options.mimeType = mimeType;

      const recorder = new MediaRecorder(combinedStream, options);
      recordedChunksRef.current = [];
      recordingCancelledRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        videoStream.getTracks().forEach((tr) => tr.stop());
        if (recordingCancelledRef.current || recordedChunksRef.current.length === 0) {
          recordedChunksRef.current = [];
          return;
        }
        const blob = new Blob(recordedChunksRef.current, { type: finalMime });
        readyBlobRef.current = blob;
        const url = URL.createObjectURL(blob);
        setDownloadReadyUrl(url);

        try {
          const testFile = new File([blob], `PidgeX-Trailer-1m30s.${ext}`, { type: finalMime });
          setCanNativeShareFile(
            typeof navigator.share === 'function' &&
              typeof navigator.canShare === 'function' &&
              navigator.canShare({ files: [testFile] })
          );
        } catch {
          setCanNativeShareFile(false);
        }

        if (autoSaveOnFinishRef.current) {
          autoSaveOnFinishRef.current = false;
          setAutoSaveQueued(false);
          void saveVideoToDevice(blob, url, ext, finalMime, false);
        }
      };

      recorder.onerror = () => {
        stopRecordingInternal(true);
      };

      recorderRef.current = recorder;
      setIsRecording(true);
      recorder.start(250);

      if (bgTickRef.current) window.clearInterval(bgTickRef.current);
      bgTickRef.current = window.setInterval(() => {
        if (document.hidden && isPlayingRef.current) {
          stepClock();
        }
      }, 33);
    } catch {
      stopRecordingInternal(true);
    }
  }, [
    getAudioEngine,
    captureRealDomFrame,
    compositeRecordingFrame,
    saveVideoToDevice,
    stopRecordingInternal,
    stepClock,
  ]);

  // Auto-play + auto-capture immediately when opened (completely hands-free & locked!)
  useEffect(() => {
    if (!isOpen) return;

    executedStepsRef.current = new Set();
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setCurrentLabel('Inicio y Chats');
    setSaveFeedback(null);
    autoSaveOnFinishRef.current = false;
    setAutoSaveQueued(false);
    cursorPosRef.current = {
      x: Math.round(window.innerWidth * 0.5),
      y: Math.round(window.innerHeight * 0.45),
    };
    cursorStartRef.current = { ...cursorPosRef.current, t: 0 };
    cursorTargetRef.current = { ...cursorPosRef.current, arriveAt: 0 };
    lastClickAtRef.current = -10;
    onResetAppForTrailer();

    const engine = getAudioEngine();
    engine.ensureInitialized();
    lastWallMsRef.current = performance.now();
    isPlayingRef.current = true;

    void startAutoBackgroundRecording();

    // Prevent keyboard shortcuts from interfering while the locked video is playing
    const blockKeys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', blockKeys, true);

    const loop = () => {
      if (isPlayingRef.current) {
        stepClock();
      }
      rafRef.current = window.requestAnimationFrame(loop);
    };
    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', blockKeys, true);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isOpen, getAudioEngine, onResetAppForTrailer, startAutoBackgroundRecording, stepClock]);

  useEffect(() => {
    if (!isOpen) {
      isPlayingRef.current = false;
      if (isRecordingRef.current) {
        stopRecordingInternal(true);
      }
    }
  }, [isOpen, stopRecordingInternal]);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (bgTickRef.current) window.clearInterval(bgTickRef.current);
      audioEngineRef.current?.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (downloadReadyUrl) URL.revokeObjectURL(downloadReadyUrl);
    };
  }, [downloadReadyUrl]);

  const handleToggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    getAudioEngine().setMuted(next);
  }, [isMuted, getAudioEngine]);

  const handleDownloadClick = useCallback(
    (preferGalleryShare = false) => {
      setSaveFeedback(null);
      if (readyBlobRef.current && downloadReadyUrl) {
        void saveVideoToDevice(
          readyBlobRef.current,
          downloadReadyUrl,
          downloadExt,
          downloadMime,
          preferGalleryShare
        );
        return;
      }
      // Video is currently recording in background from 0:00 — automatically save the instant 1:30 completes!
      autoSaveOnFinishRef.current = true;
      setAutoSaveQueued(true);
    },
    [downloadReadyUrl, downloadExt, downloadMime, saveVideoToDevice]
  );

  const handleCloseAll = useCallback(() => {
    if (isRecordingRef.current) {
      stopRecordingInternal(true);
    }
    isPlayingRef.current = false;
    onRestoreAfterTrailer();
    onClose();
  }, [stopRecordingInternal, onRestoreAfterTrailer, onClose]);

  if (!isOpen) return null;

  const progressPct = Math.min(100, (currentTime / TRAILER_DURATION) * 100);
  const remainingSec = Math.max(0, Math.ceil(TRAILER_DURATION - currentTime));

  return (
    <>
      {/* Full-Screen Interaction Lock Shield: User CANNOT click, scroll, drag, or interfere with the playing video */}
      <div
        data-trailer-ignore="true"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onTouchStart={(e) => {
          e.stopPropagation();
        }}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className="fixed inset-0 z-[200] bg-transparent touch-none select-none cursor-default"
        aria-hidden="true"
      />

      {/* Live Real OS Mouse Cursor gliding over the ACTUAL PidgeX App */}
      <div
        data-trailer-ignore="true"
        className="fixed inset-0 z-[210] pointer-events-none select-none overflow-hidden"
      >
        {cursorUi.ripple >= 0 && cursorUi.ripple <= 1 && (
          <div
            className="fixed rounded-full border-2 border-[#0284c7]"
            style={{
              left: cursorUi.x,
              top: cursorUi.y,
              width: 14 + cursorUi.ripple * 34,
              height: 14 + cursorUi.ripple * 34,
              transform: 'translate(-50%, -50%)',
              opacity: (1 - cursorUi.ripple) * 0.7,
            }}
          />
        )}

        <svg
          width="26"
          height="28"
          viewBox="0 0 26 28"
          className="fixed drop-shadow-md"
          style={{
            left: cursorUi.x,
            top: cursorUi.y,
            transform: cursorUi.clicking ? 'scale(0.88)' : 'scale(1)',
            transformOrigin: 'top left',
            transition: 'transform 80ms ease-out',
          }}
        >
          <path
            d="M2 2 L2 23 L7.5 18 L12 26 L15 24.5 L10.8 16.5 L18 16.5 Z"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Minimal Locked Video Bar (NO pause/scrub/restart — ONLY read-only time, sound, download to gallery/files, and close) */}
      <div
        data-trailer-ignore="true"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[205] w-[calc(100%-1.5rem)] max-w-xl"
      >
        <div
          className={`rounded-2xl border shadow-2xl px-3.5 py-2.5 backdrop-blur-xl flex flex-col gap-2 ${
            isNightMode
              ? 'bg-[#101520]/95 border-white/15 text-[#eef2f8]'
              : 'bg-white/95 border-slate-200 text-slate-900'
          }`}
        >
          {/* Non-interactive Read-Only Progress Bar */}
          <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-500/20 pointer-events-none">
            <div
              className="h-full bg-[#0284c7] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Read-Only Timecode & Section */}
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <span className="font-mono tabular-nums font-bold text-[#0284c7] shrink-0">
                {formatTime(currentTime)} / 1:30
              </span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span className="font-medium truncate max-w-[140px] sm:max-w-[200px]">
                {currentLabel}
              </span>
            </div>

            {/* Minimal Controls: Sound, Save to Gallery/Files, Close */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleMute}
                title={isMuted ? 'Activar sonido' : 'Silenciar'}
                className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center cursor-pointer ${
                  isNightMode
                    ? 'border-white/10 hover:bg-white/10 text-slate-200'
                    : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-amber-500" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              {downloadReadyUrl ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleDownloadClick(false)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Guardar en archivos</span>
                  </button>
                  {canNativeShareFile && (
                    <button
                      type="button"
                      onClick={() => handleDownloadClick(true)}
                      title="Guardar en galería"
                      className="min-h-[38px] px-3 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Galería</span>
                    </button>
                  )}
                </>
              ) : autoSaveQueued ? (
                <div className="min-h-[38px] px-3 rounded-xl bg-[#0284c7]/15 border border-[#0284c7]/30 text-[#0284c7] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="tabular-nums">Se guarda en {remainingSec}s</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDownloadClick(false)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>{isRecording ? 'Guardar al terminar (1:30)' : 'Descargar video'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCloseAll}
                title="Cerrar tráiler"
                aria-label="Cerrar tráiler"
                className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center cursor-pointer ${
                  isNightMode
                    ? 'border-white/10 hover:bg-white/10 text-slate-200'
                    : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {saveFeedback && (
            <p className="text-[11px] text-emerald-500 font-semibold">{saveFeedback}</p>
          )}
        </div>
      </div>
    </>
  );
};
