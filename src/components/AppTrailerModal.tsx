import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { TrailerAudioEngine } from '../utils/trailerAudioEngine';
import {
  TRAILER_WIDTH,
  TRAILER_HEIGHT,
  TRAILER_DURATION,
  TRAILER_CHAPTERS,
  getTriggeredSfxCues,
  renderTrailerFrame,
} from '../utils/trailerRenderer';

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

function pickSupportedRecorderMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates: { mimeType: string; ext: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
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
      // continue checking next codec
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export const AppTrailerModal: React.FC<AppTrailerModalProps> = ({
  isOpen,
  onClose,
  isNightMode = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioEngineRef = useRef<TrailerAudioEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const bgTickRef = useRef<number | null>(null);
  const lastWallMsRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const isRecordingRef = useRef<boolean>(false);
  const recordingCancelledRef = useRef<boolean>(false);

  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [downloadReadyUrl, setDownloadReadyUrl] = useState<string | null>(null);
  const [downloadExt, setDownloadExt] = useState<'mp4' | 'webm'>('webm');
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const getAudioEngine = useCallback(() => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new TrailerAudioEngine();
    }
    return audioEngineRef.current;
  }, []);

  const drawAt = useCallback((sec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderTrailerFrame(ctx, sec);
  }, []);

  const triggerBlobDownload = useCallback((url: string, ext: 'mp4' | 'webm') => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `PidgeX-Trailer-1m30s.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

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
        // ignore stop errors
      }
    }
    recorderRef.current = null;
  }, []);

  const stepClock = useCallback(() => {
    if (!isPlayingRef.current) return;
    const now = performance.now();
    const dt = Math.min(0.12, Math.max(0, (now - lastWallMsRef.current) / 1000));
    lastWallMsRef.current = now;

    const prevSec = currentTimeRef.current;
    const nextSec = Math.min(TRAILER_DURATION, prevSec + dt);
    currentTimeRef.current = nextSec;

    // Trigger every sound effect whose timestamp falls in (prevSec, nextSec]
    const cues = getTriggeredSfxCues(prevSec, nextSec);
    if (cues.length > 0) {
      const engine = getAudioEngine();
      for (const sfx of cues) {
        engine.play(sfx);
      }
    }

    drawAt(nextSec);
    setCurrentTime(nextSec);

    if (nextSec >= TRAILER_DURATION) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      if (isRecordingRef.current) {
        stopRecordingInternal(false);
      }
      return;
    }
  }, [drawAt, getAudioEngine, stopRecordingInternal]);

  // Animation loop while modal is open & playing
  useEffect(() => {
    if (!isOpen) return;
    drawAt(currentTimeRef.current);

    const loop = () => {
      if (isPlayingRef.current) {
        stepClock();
      }
      rafRef.current = window.requestAnimationFrame(loop);
    };
    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isOpen, drawAt, stepClock]);

  // Cleanup when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      isPlayingRef.current = false;
      setIsPlaying(false);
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
      if (downloadReadyUrl) {
        URL.revokeObjectURL(downloadReadyUrl);
      }
    };
  }, [downloadReadyUrl]);

  const handleTogglePlay = useCallback(() => {
    if (isRecordingRef.current) return;
    const engine = getAudioEngine();
    engine.ensureInitialized();

    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      setIsPlaying(false);
    } else {
      if (currentTimeRef.current >= TRAILER_DURATION - 0.05) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
        drawAt(0);
      }
      lastWallMsRef.current = performance.now();
      isPlayingRef.current = true;
      setIsPlaying(true);
    }
  }, [drawAt, getAudioEngine]);

  const handleRestart = useCallback(() => {
    if (isRecordingRef.current) return;
    getAudioEngine().ensureInitialized();
    currentTimeRef.current = 0;
    setCurrentTime(0);
    drawAt(0);
    lastWallMsRef.current = performance.now();
    isPlayingRef.current = true;
    setIsPlaying(true);
  }, [drawAt, getAudioEngine]);

  const handleSeek = useCallback(
    (targetSec: number) => {
      if (isRecordingRef.current) return;
      const clamped = Math.max(0, Math.min(TRAILER_DURATION, targetSec));
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      lastWallMsRef.current = performance.now();
      drawAt(clamped);
    },
    [drawAt]
  );

  const handleToggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    getAudioEngine().setMuted(next);
  }, [isMuted, getAudioEngine]);

  const handleStartDownload = useCallback(() => {
    setDownloadError(null);

    if (downloadReadyUrl) {
      triggerBlobDownload(downloadReadyUrl, downloadExt);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setDownloadError('Tu navegador no soporta grabación de video directa. Prueba desde Chrome o Edge.');
      return;
    }

    try {
      const engine = getAudioEngine();
      engine.ensureInitialized();

      // Reset to 0:00 and draw initial frame cleanly
      currentTimeRef.current = 0;
      setCurrentTime(0);
      drawAt(0);

      const videoStream = canvas.captureStream(30);
      const audioStream = engine.getRecordingStream();
      const combinedTracks: MediaStreamTrack[] = [
        ...videoStream.getVideoTracks(),
        ...(audioStream ? audioStream.getAudioTracks() : []),
      ];
      const combinedStream = new MediaStream(combinedTracks);

      const { mimeType, ext } = pickSupportedRecorderMime();
      setDownloadExt(ext);

      const recorderOptions: MediaRecorderOptions = {
        videoBitsPerSecond: 3_500_000,
        audioBitsPerSecond: 128_000,
      };
      if (mimeType) {
        recorderOptions.mimeType = mimeType;
      }

      const recorder = new MediaRecorder(combinedStream, recorderOptions);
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
        const blob = new Blob(recordedChunksRef.current, {
          type: mimeType || (ext === 'mp4' ? 'video/mp4' : 'video/webm'),
        });
        const url = URL.createObjectURL(blob);
        setDownloadReadyUrl(url);
        triggerBlobDownload(url, ext);
      };

      recorder.onerror = () => {
        stopRecordingInternal(true);
        setDownloadError('No se pudo completar la exportación del video.');
      };

      recorderRef.current = recorder;
      isRecordingRef.current = true;
      setIsRecording(true);
      recorder.start(250);

      // Start playback in lockstep with recording (background interval keeps 30fps alive even if tab loses focus)
      lastWallMsRef.current = performance.now();
      isPlayingRef.current = true;
      setIsPlaying(true);

      if (bgTickRef.current) window.clearInterval(bgTickRef.current);
      bgTickRef.current = window.setInterval(() => {
        if (document.hidden && isPlayingRef.current) {
          stepClock();
        }
      }, 33);
    } catch (err) {
      console.error('Error starting trailer download:', err);
      stopRecordingInternal(true);
      setDownloadError('No se pudo iniciar la grabación de video en este dispositivo.');
    }
  }, [
    downloadReadyUrl,
    downloadExt,
    drawAt,
    getAudioEngine,
    stepClock,
    stopRecordingInternal,
    triggerBlobDownload,
  ]);

  if (!isOpen) return null;

  const activeChapter =
    TRAILER_CHAPTERS.find((c) => currentTime >= c.startSec && currentTime < c.endSec) ||
    TRAILER_CHAPTERS[TRAILER_CHAPTERS.length - 1];
  const progressPct = Math.min(100, (currentTime / TRAILER_DURATION) * 100);

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-trailer-title"
    >
      <div
        className={`w-full max-w-5xl rounded-2xl border overflow-hidden shadow-2xl flex flex-col ${
          isNightMode
            ? 'bg-[#121722] border-white/10 text-[#eef2f8]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-4 ${
            isNightMode ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          <div className="min-w-0">
            <h2 id="app-trailer-title" className="text-base sm:text-lg font-bold truncate">
              Tráiler de PidgeX
            </h2>
            <p className={`text-xs mt-0.5 truncate ${isNightMode ? 'text-[#94a3b8]' : 'text-slate-500'}`}>
              Recorrido real con mouse · 1:30 · {activeChapter.label}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isRecordingRef.current) stopRecordingInternal(true);
              onClose();
            }}
            aria-label="Cerrar tráiler"
            className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isNightMode
                ? 'hover:bg-white/10 text-slate-300'
                : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 16:9 Screen-Recording Video Stage */}
        <div className="relative w-full bg-[#0b0f17] aspect-video select-none">
          <canvas
            ref={canvasRef}
            width={TRAILER_WIDTH}
            height={TRAILER_HEIGHT}
            onClick={handleTogglePlay}
            className="w-full h-full block cursor-pointer"
          />

          {/* Clean Initial Play Overlay (shown only before first play) */}
          {!isPlaying && currentTime === 0 && !isRecording && (
            <button
              type="button"
              onClick={handleTogglePlay}
              className="absolute inset-0 bg-black/30 hover:bg-black/20 transition-colors flex flex-col items-center justify-center gap-3 cursor-pointer"
              aria-label="Reproducir tráiler"
            >
              <span className="w-16 h-16 rounded-full bg-[#0284c7] hover:bg-[#0369a1] text-white flex items-center justify-center shadow-xl">
                <Play className="w-7 h-7 fill-white ml-1" />
              </span>
              <span className="px-3.5 py-1.5 rounded-lg bg-black/75 text-white text-xs font-semibold">
                Reproducir recorrido completo (1:30)
              </span>
            </button>
          )}
        </div>

        {/* Controls & Export Bar */}
        <div className="p-4 sm:p-5 flex flex-col gap-4">
          {/* Seekable Timeline */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className={isNightMode ? 'text-slate-300' : 'text-slate-700'}>
                {formatTime(currentTime)}
              </span>
              <span className={isNightMode ? 'text-slate-400' : 'text-slate-500'}>
                1:30
              </span>
            </div>

            <div className="relative flex items-center">
              <input
                type="range"
                min={0}
                max={TRAILER_DURATION}
                step={0.1}
                value={currentTime}
                disabled={isRecording}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Línea de tiempo del tráiler"
                className="w-full h-2 rounded-lg accent-[#0284c7] cursor-pointer disabled:cursor-not-allowed"
              />
            </div>

            {isRecording && (
              <div className="w-full h-1 rounded-full overflow-hidden bg-slate-700/30">
                <div
                  className="h-full bg-[#0284c7] transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>

          {/* Primary Video Controls + Download Action */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={isRecording}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pausar' : currentTime >= TRAILER_DURATION ? 'Ver de nuevo' : 'Reproducir'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                disabled={isRecording}
                title="Reiniciar desde 0:00"
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 ${
                  isNightMode
                    ? 'bg-[#1b2230] hover:bg-[#242e40] border-white/10 text-slate-200'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">Reiniciar</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                title={isMuted ? 'Activar sonido' : 'Silenciar bocinas'}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isNightMode
                    ? 'bg-[#1b2230] hover:bg-[#242e40] border-white/10 text-slate-200'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-amber-500" /> : <Volume2 className="w-4 h-4" />}
                <span className="hidden sm:inline">{isMuted ? 'Silenciado' : 'Sonido'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isRecording ? (
                <>
                  <span className="text-xs font-mono tabular-nums flex items-center gap-2 text-[#0284c7] font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Grabando video {formatTime(currentTime)} / 1:30</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      stopRecordingInternal(true);
                      isPlayingRef.current = false;
                      setIsPlaying(false);
                    }}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      isNightMode
                        ? 'border-white/15 text-slate-300 hover:bg-white/10'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartDownload}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    downloadReadyUrl
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : isNightMode
                      ? 'bg-white text-slate-900 hover:bg-slate-100'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {downloadReadyUrl ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Guardar video ({downloadExt.toUpperCase()})</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Descargar video (1:30)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {downloadError && (
            <p className="text-xs text-red-500 font-medium">{downloadError}</p>
          )}

          {/* Clean Chapter Jump Controls */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TRAILER_CHAPTERS.map((chap) => {
              const isCurrent = activeChapter.id === chap.id;
              return (
                <button
                  key={chap.id}
                  type="button"
                  disabled={isRecording}
                  onClick={() => handleSeek(chap.startSec)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                    isCurrent
                      ? 'bg-[#0284c7] text-white'
                      : isNightMode
                      ? 'bg-[#1b2230] text-slate-300 hover:bg-[#242e40]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {chap.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
