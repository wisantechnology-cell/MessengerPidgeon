import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X, Volume2, VolumeX, Download, Share2, CheckCircle2, Loader2 } from 'lucide-react';

export const TRAILER_DURATION = 90; // Exact 1:30
const TRAILER_VIDEO_URL = '/api/trailer/video';
const TRAILER_DOWNLOAD_URL = '/api/trailer/download';
const TRAILER_FILENAME = 'PidgeX-Trailer-1m30s.mp4';

interface AppTrailerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isNightMode?: boolean;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.min(TRAILER_DURATION, Math.floor(sec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function isMobileOrTablet(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export const AppTrailerModal: React.FC<AppTrailerModalProps> = ({
  isOpen,
  onClose,
  isNightMode = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(TRAILER_DURATION);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSavingGallery, setIsSavingGallery] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [canShareGallery, setCanShareGallery] = useState<boolean>(false);

  // Detect mobile native Share-to-Gallery support (iOS Photos / Android Gallery)
  useEffect(() => {
    if (!isOpen) return;
    setSaveFeedback(null);
    setCurrentTime(0);
    try {
      const dummy = new File([new Uint8Array([0])], TRAILER_FILENAME, { type: 'video/mp4' });
      const supported =
        isMobileOrTablet() &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [dummy] });
      setCanShareGallery(Boolean(supported));
    } catch {
      setCanShareGallery(false);
    }
  }, [isOpen]);

  // Immediately start locked auto-playback whenever opened (no pause/seek/scrub allowed!)
  useEffect(() => {
    if (!isOpen) return;
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    video.muted = false;
    setIsMuted(false);

    const startPlayback = async () => {
      try {
        await video.play();
      } catch {
        // Fallback if browser blocks unmuted autoplay: start immediately muted so video never stalls
        video.muted = true;
        setIsMuted(true);
        try {
          await video.play();
        } catch {
          // ignore
        }
      }
    };

    void startPlayback();

    // Prevent keyboard shortcuts (Space, ArrowLeft/Right, K, M, etc.) from pausing or scrubbing the video
    const blockKeys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', blockKeys, true);

    return () => {
      window.removeEventListener('keydown', blockKeys, true);
      try {
        video.pause();
      } catch {
        // ignore
      }
    };
  }, [isOpen, onClose]);

  // If browser or OS pauses the locked video unexpectedly while open, resume automatically
  const handleUnexpectedPause = useCallback(() => {
    const video = videoRef.current;
    if (!isOpen || !video || video.ended) return;
    void video.play().catch(() => {});
  }, [isOpen]);

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (video.paused) {
      void video.play().catch(() => {});
    }
  }, [isMuted]);

  // INSTANT direct download to PC/Mac/Android Downloads folder (zero waiting!)
  const handleInstantDownload = useCallback(() => {
    setSaveFeedback(null);
    const a = document.createElement('a');
    a.href = `${TRAILER_DOWNLOAD_URL}?t=${Date.now()}`;
    a.download = TRAILER_FILENAME;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSaveFeedback('Descargando ahora en tu carpeta de Descargas / Archivos.');
  }, []);

  // Save straight into iPhone Photos / Android Gallery via native Share sheet
  const handleSaveToGallery = useCallback(async () => {
    if (isSavingGallery) return;
    setIsSavingGallery(true);
    setSaveFeedback(null);
    try {
      const res = await fetch(TRAILER_VIDEO_URL);
      if (!res.ok) throw new Error('download_failed');
      const blob = await res.blob();
      const file = new File([blob], TRAILER_FILENAME, { type: 'video/mp4' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: 'Tráiler PidgeX (1:30)',
          text: 'Guardar video en tu galería o archivos',
        });
        setSaveFeedback('Listo: elige "Guardar video" para tenerlo en tu galería.');
      } else {
        handleInstantDownload();
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        handleInstantDownload();
      }
    } finally {
      setIsSavingGallery(false);
    }
  }, [isSavingGallery, handleInstantDownload]);

  if (!isOpen) return null;

  const totalDur = duration > 0 ? duration : TRAILER_DURATION;
  const progressPct = Math.min(100, (currentTime / totalDur) * 100);

  return (
    <div
      className="fixed inset-0 z-[220] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Tráiler oficial de PidgeX"
    >
      <div
        className={`w-full max-w-5xl max-h-[94dvh] rounded-2xl border overflow-hidden shadow-2xl flex flex-col ${
          isNightMode
            ? 'bg-[#0e131d] border-white/15 text-[#eef2f8]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Pinned Top Header — always visible with instant Download button */}
        <div
          className={`shrink-0 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b ${
            isNightMode ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/Logo_de_PidgeX_5e3aa7b3.PNG"
              alt="PidgeX"
              className="w-7 h-7 rounded-lg object-cover shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold leading-tight truncate">
                PidgeX — Tráiler real (1:30)
              </h2>
              <p
                className={`text-[11px] truncate hidden sm:block ${
                  isNightMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Chats, stickers con audio, juegos reales, tienda, noticias y ajustes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleInstantDownload}
              className="min-h-[38px] px-3 sm:px-3.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-sm"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar tráiler"
              className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                isNightMode
                  ? 'border-white/10 hover:bg-white/10 text-slate-200'
                  : 'border-slate-200 hover:bg-slate-100 text-slate-700'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Locked Video Viewport — fits inside remaining height so controls never go off-screen */}
        <div
          className="relative flex-1 min-h-0 w-full bg-[#080b12] overflow-hidden select-none flex items-center justify-center"
          onContextMenu={(e) => e.preventDefault()}
        >
          <video
            ref={videoRef}
            src={TRAILER_VIDEO_URL}
            autoPlay
            playsInline
            loop
            preload="auto"
            controls={false}
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            onContextMenu={(e) => e.preventDefault()}
            onPause={handleUnexpectedPause}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            className="w-full h-full max-h-full object-contain block pointer-events-none select-none"
          />

          {/* Transparent Lock Shield so clicking/tapping/dragging the video cannot pause or move anything */}
          <div
            className="absolute inset-0 z-10 bg-transparent cursor-default touch-none"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onContextMenu={(e) => e.preventDefault()}
            aria-hidden="true"
          />
        </div>

        {/* Pinned Bottom Bar — ALWAYS visible from 0:00 to 1:30 */}
        <div
          className={`shrink-0 px-3 sm:px-4 py-2.5 sm:py-3 border-t flex flex-col gap-2 ${
            isNightMode ? 'border-white/10 bg-[#101622]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          {/* Non-interactive Read-Only Progress Line */}
          <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-500/20 pointer-events-none">
            <div
              className="h-full bg-[#0284c7] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Read-Only Timecode */}
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-[#0284c7]">
              {formatTime(currentTime)} / {formatTime(totalDur)}
            </span>

            {/* Sound & Instant Download Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMute}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isMuted
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20'
                    : isNightMode
                    ? 'border-white/10 hover:bg-white/10 text-slate-200'
                    : 'border-slate-200 hover:bg-slate-200/70 text-slate-700'
                }`}
              >
                {isMuted ? (
                  <>
                    <VolumeX className="w-4 h-4" />
                    <span>Activar sonido</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    <span>Sonido</span>
                  </>
                )}
              </button>

              {canShareGallery && (
                <button
                  type="button"
                  onClick={handleSaveToGallery}
                  disabled={isSavingGallery}
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isSavingGallery ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                  <span>Guardar en galería</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleInstantDownload}
                className="min-h-[40px] px-4 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Descargar video (.mp4)</span>
              </button>
            </div>
          </div>

          {saveFeedback && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveFeedback}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
