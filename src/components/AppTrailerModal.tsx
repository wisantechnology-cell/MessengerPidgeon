import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X, Volume2, VolumeX, Download, Share2, CheckCircle2, Loader2 } from 'lucide-react';

export const TRAILER_DURATION = 90; // Exact 1:30
const TRAILER_SOURCES = ['/api/trailer/video', '/pidgex-trailer.mp4'];
const TRAILER_FILENAME = 'PidgeX-Trailer-YouTube-1080p.mp4';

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

// Strictly verifies binary MP4 header ("ftyp" at bytes 4..7) so HTML or app files can NEVER be downloaded
function isValidMp4Buffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 65536) return false;
  const header = new Uint8Array(buffer, 0, 12);
  return header[4] === 0x66 && header[5] === 0x74 && header[6] === 0x79 && header[7] === 0x70;
}

// Module-level cache so the verified MP4 Blob is fetched only once per session and downloads in 0ms
let cachedMp4Blob: Blob | null = null;
let cachedMp4BlobUrl: string | null = null;
let inflightMp4Promise: Promise<{ blob: Blob; url: string }> | null = null;

async function fetchVerifiedMp4Video(): Promise<{ blob: Blob; url: string }> {
  if (cachedMp4Blob && cachedMp4BlobUrl) {
    return { blob: cachedMp4Blob, url: cachedMp4BlobUrl };
  }
  if (inflightMp4Promise) {
    return inflightMp4Promise;
  }

  inflightMp4Promise = (async () => {
    for (const src of TRAILER_SOURCES) {
      try {
        const res = await fetch(src, {
          method: 'GET',
          headers: { Accept: 'video/mp4,*/*' },
          cache: 'force-cache',
        });
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        if (!isValidMp4Buffer(buf)) continue;

        const blob = new Blob([buf], { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        cachedMp4Blob = blob;
        cachedMp4BlobUrl = url;
        return { blob, url };
      } catch {
        // Try next source
      }
    }
    throw new Error('mp4_not_available');
  })();

  try {
    return await inflightMp4Promise;
  } finally {
    inflightMp4Promise = null;
  }
}

function triggerPureMp4BlobDownload(blobUrl: string) {
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = TRAILER_FILENAME;
  a.type = 'video/mp4';
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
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
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isSavingGallery, setIsSavingGallery] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [canShareGallery, setCanShareGallery] = useState<boolean>(false);

  // Immediately preload & verify the pure binary .mp4 video in memory as soon as the modal opens
  useEffect(() => {
    if (!isOpen) return;
    setSaveFeedback(null);
    setCurrentTime(0);

    void fetchVerifiedMp4Video().catch(() => {});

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

  // Downloads ONLY the verified binary .mp4 video file directly from memory (NEVER HTML / NEVER the app!)
  const handleInstantDownload = useCallback(async () => {
    setSaveFeedback(null);

    // Fast path: already preloaded in memory -> instant synchronous .mp4 download!
    if (cachedMp4BlobUrl && cachedMp4Blob) {
      triggerPureMp4BlobDownload(cachedMp4BlobUrl);
      setSaveFeedback(`Video descargado: ${TRAILER_FILENAME} (solo el video MP4 1080p)`);
      return;
    }

    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const { url } = await fetchVerifiedMp4Video();
      triggerPureMp4BlobDownload(url);
      setSaveFeedback(`Video descargado: ${TRAILER_FILENAME} (solo el video MP4 1080p)`);
    } catch {
      setSaveFeedback('No se pudo descargar el archivo MP4. Intenta nuevamente.');
    } finally {
      setIsDownloading(false);
    }
  }, [isDownloading]);

  // Save ONLY the .mp4 video straight into iPhone Photos / Android Gallery via native Share sheet
  const handleSaveToGallery = useCallback(async () => {
    if (isSavingGallery) return;
    setIsSavingGallery(true);
    setSaveFeedback(null);
    try {
      const { blob, url } = await fetchVerifiedMp4Video();
      const file = new File([blob], TRAILER_FILENAME, { type: 'video/mp4' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: 'Tráiler PidgeX (1080p MP4)',
          text: 'Guardar solo el video MP4 en tu galería',
        });
        setSaveFeedback('Listo: elige "Guardar video" para tener el MP4 en tu galería.');
      } else {
        triggerPureMp4BlobDownload(url);
        setSaveFeedback(`Video descargado: ${TRAILER_FILENAME}`);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        if (cachedMp4BlobUrl) {
          triggerPureMp4BlobDownload(cachedMp4BlobUrl);
          setSaveFeedback(`Video descargado: ${TRAILER_FILENAME}`);
        }
      }
    } finally {
      setIsSavingGallery(false);
    }
  }, [isSavingGallery]);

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
        {/* Pinned Top Header — always visible with instant MP4 Download button */}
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
                Solo archivo de video MP4 · YouTube Full HD 1080p (16:9 · H.264 + AAC 48 kHz)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleInstantDownload}
              disabled={isDownloading}
              className="min-h-[38px] px-3 sm:px-3.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-sm"
            >
              {isDownloading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Download className="w-4 h-4 shrink-0" />
              )}
              <span>{isDownloading ? 'Bajando MP4...' : 'Descargar MP4'}</span>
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
            src={TRAILER_SOURCES[0]}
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

            {/* Sound & Instant Pure MP4 Video Download Actions */}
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
                disabled={isDownloading}
                className="min-h-[40px] px-4 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-sm"
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  {isDownloading
                    ? 'Descargando video MP4...'
                    : 'Descargar solo el video (.mp4 · 1080p)'}
                </span>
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
