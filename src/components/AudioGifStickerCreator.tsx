import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  Mic,
  Square,
  Upload,
  Volume2,
  Send,
  Check,
  Loader2,
  Link as LinkIcon,
  X,
  Trash2,
  Film,
  Save,
} from 'lucide-react';
import { GifItem, StickerItem } from '../types';
import { CURATED_GIFS } from '../data/gifsData';
import {
  AUDIO_STICKER_MAX_SECONDS,
  audioStickerPlayer,
  trimAudioBlobToMaxSeconds,
  uploadStickerMediaBlob,
} from '../utils/audioStickerPlayer';
import { AudioStickerBubble } from './AudioStickerBubble';

interface AudioGifStickerCreatorProps {
  packName: string;
  isNightMode?: boolean;
  onSaveSticker: (sticker: StickerItem, sendImmediately: boolean) => void;
  canSendImmediately?: boolean;
}

export const AudioGifStickerCreator: React.FC<AudioGifStickerCreatorProps> = ({
  packName,
  isNightMode = true,
  onSaveSticker,
  canSendImmediately = true,
}) => {
  // --- Step 1: Google / Internet GIF selection ---
  const [searchQuery, setSearchQuery] = useState('');
  const [remoteGifs, setRemoteGifs] = useState<GifItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showCustomUrlInput, setShowCustomUrlInput] = useState(false);
  const [customGifUrlInput, setCustomGifUrlInput] = useState('');
  const [selectedGif, setSelectedGif] = useState<{ url: string; title: string } | null>(null);
  const [stickerTitle, setStickerTitle] = useState('');
  const [isUploadingGif, setIsUploadingGif] = useState(false);
  const gifFileInputRef = useRef<HTMLInputElement>(null);

  // --- Step 2: 5-second max audio recording or upload ---
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMs, setRecordingMs] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [audioNote, setAudioNote] = useState<string | null>(null);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordStartAtRef = useRef<number>(0);

  // Fetch Google / Tenor GIFs (trending on open, live search on typing)
  useEffect(() => {
    let cancelled = false;
    const q = searchQuery.trim();
    setIsSearching(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/gifs/search?q=${encodeURIComponent(q)}`);
        if (!cancelled && res.ok) {
          const data = await res.json();
          if (Array.isArray(data.gifs)) {
            setRemoteGifs(
              data.gifs.map((g: { id: string; title: string; url: string }) => ({
                id: g.id,
                title: g.title || q || 'GIF',
                category: 'Google GIFs',
                url: g.url,
              }))
            );
          }
        }
      } catch {
        // Curated GIFs remain available as fallback
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, q ? 350 : 50);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Cleanup recorder, stream, object URLs, and preview playback on unmount
  useEffect(() => {
    return () => {
      audioStickerPlayer.stopAll();
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl && audioPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  // Merge Google/Tenor GIFs + matching curated GIFs without duplicates
  const qLower = searchQuery.trim().toLowerCase();
  const curatedMatches = qLower
    ? CURATED_GIFS.filter(
        (g) =>
          g.title.toLowerCase().includes(qLower) ||
          g.category.toLowerCase().includes(qLower) ||
          (g.tags && g.tags.some((t) => t.toLowerCase().includes(qLower)))
      )
    : CURATED_GIFS;

  const seenUrls = new Set<string>();
  const displayedGifs: GifItem[] = [];
  for (const g of [...remoteGifs, ...curatedMatches]) {
    if (g.url && !seenUrls.has(g.url)) {
      seenUrls.add(g.url);
      displayedGifs.push(g);
    }
  }

  const handleSelectGifItem = (gif: GifItem) => {
    setErrorMsg(null);
    setSelectedGif({ url: gif.url, title: gif.title });
    if (!stickerTitle.trim()) {
      setStickerTitle(gif.title.slice(0, 32));
    }
  };

  const handleApplyCustomGifUrl = () => {
    const trimmed = customGifUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setErrorMsg('Ingresa un enlace válido que empiece con https://');
      return;
    }
    setErrorMsg(null);
    setSelectedGif({ url: trimmed, title: stickerTitle.trim() || 'GIF de internet' });
    if (!stickerTitle.trim()) setStickerTitle('GIF de internet');
    setShowCustomUrlInput(false);
  };

  const handleUploadLocalGif = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setIsUploadingGif(true);
    try {
      const uploadedUrl = await uploadStickerMediaBlob(file, file.name || 'sticker.gif');
      const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'Mi GIF';
      setSelectedGif({ url: uploadedUrl, title: baseName });
      if (!stickerTitle.trim()) setStickerTitle(baseName);
    } catch {
      setErrorMsg('No se pudo cargar el GIF. Intenta con otro archivo.');
    } finally {
      setIsUploadingGif(false);
    }
  };

  // --- Audio Recording (Strict 5-Second Cap) ---
  const stopRecording = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setErrorMsg(null);
    setAudioNote(null);
    audioStickerPlayer.stopAll();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Tu navegador no permite grabar micrófono. Puedes subir un archivo de audio.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        typeof MediaRecorder !== 'undefined'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m))
          : undefined;

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        const elapsedSec = Math.min(
          AUDIO_STICKER_MAX_SECONDS,
          Math.max(0.3, (Date.now() - recordStartAtRef.current) / 1000)
        );
        const rawBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (rawBlob.size === 0) {
          setErrorMsg('No se detectó audio en la grabación. Intenta de nuevo.');
          return;
        }
        setIsProcessingAudio(true);
        try {
          const processed = await trimAudioBlobToMaxSeconds(rawBlob, AUDIO_STICKER_MAX_SECONDS);
          const finalDuration = processed.duration || Number(elapsedSec.toFixed(1));
          const objUrl = URL.createObjectURL(processed.blob);
          setAudioBlob(processed.blob);
          setAudioPreviewUrl(objUrl);
          setAudioDuration(finalDuration);
          setAudioNote(
            processed.wasTrimmed
              ? `Grabado y ajustado al máximo de ${AUDIO_STICKER_MAX_SECONDS}.0 s`
              : `Audio grabado (${finalDuration.toFixed(1)} s)`
          );
        } finally {
          setIsProcessingAudio(false);
        }
      };

      recordStartAtRef.current = Date.now();
      setRecordingMs(0);
      setIsRecording(true);
      recorder.start(100);

      recordTimerRef.current = setInterval(() => {
        const elapsed = Date.now() - recordStartAtRef.current;
        if (elapsed >= AUDIO_STICKER_MAX_SECONDS * 1000) {
          setRecordingMs(AUDIO_STICKER_MAX_SECONDS * 1000);
          stopRecording();
        } else {
          setRecordingMs(elapsed);
        }
      }, 60);
    } catch {
      setErrorMsg('Permiso de micrófono denegado. Habilítalo o sube un archivo de audio corto.');
    }
  };

  // --- Audio File Upload (Strict 5-Second Cap with Auto-Trim) ---
  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setAudioNote(null);
    audioStickerPlayer.stopAll();
    setIsProcessingAudio(true);

    try {
      const processed = await trimAudioBlobToMaxSeconds(file, AUDIO_STICKER_MAX_SECONDS);
      const objUrl = URL.createObjectURL(processed.blob);
      setAudioBlob(processed.blob);
      setAudioPreviewUrl(objUrl);
      setAudioDuration(processed.duration);
      setAudioNote(
        processed.wasTrimmed
          ? `Audio recortado automáticamente a ${AUDIO_STICKER_MAX_SECONDS}.0 s (máximo permitido)`
          : `Audio listo (${processed.duration.toFixed(1)} s)`
      );
    } catch {
      setErrorMsg('No se pudo procesar este archivo de audio. Prueba con MP3, WAV o M4A.');
    } finally {
      setIsProcessingAudio(false);
    }
  };

  const handleClearAudio = () => {
    audioStickerPlayer.stopAll();
    setAudioBlob(null);
    setAudioPreviewUrl(null);
    setAudioDuration(0);
    setAudioNote(null);
  };

  const handleFinalize = async (sendImmediately: boolean) => {
    if (!selectedGif) {
      setErrorMsg('Primero elige un GIF de Google o internet.');
      return;
    }
    if (!audioBlob || !audioPreviewUrl) {
      setErrorMsg('Graba o sube un audio corto (máximo 5 segundos) para pegárselo al GIF.');
      return;
    }

    setErrorMsg(null);
    setIsSaving(true);
    audioStickerPlayer.stopAll();

    try {
      const ext = audioBlob.type.includes('wav')
        ? 'wav'
        : audioBlob.type.includes('mp4')
        ? 'm4a'
        : audioBlob.type.includes('mpeg')
        ? 'mp3'
        : 'webm';
      const uploadedAudioUrl = await uploadStickerMediaBlob(
        audioBlob,
        `sticker_audio_${Date.now()}.${ext}`
      );

      const finalTitle = stickerTitle.trim() || selectedGif.title || 'Sticker con audio';
      const newSticker: StickerItem = {
        id: `stk_audio_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category: packName,
        emojiIcon: '🔊',
        title: finalTitle,
        subtitle: `Audio ${audioDuration.toFixed(1)}s`,
        imageUrl: selectedGif.url,
        audioUrl: uploadedAudioUrl,
        audioDuration,
      };

      onSaveSticker(newSticker, sendImmediately);
    } catch {
      setErrorMsg('No se pudo guardar el audio del sticker. Intenta de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  const surfaceCls = isNightMode
    ? 'bg-white/[0.03] border-white/10 text-white'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const mutedCls = isNightMode ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isNightMode
    ? 'bg-[#1a2130] border-white/10 text-white placeholder-slate-400 focus:border-[#38bdf8]'
    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#0284c7]';

  const recordProgressPct = Math.min(100, (recordingMs / (AUDIO_STICKER_MAX_SECONDS * 1000)) * 100);

  return (
    <div className="flex flex-col gap-5">
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleAudioFileUpload}
        className="hidden"
      />
      <input
        ref={gifFileInputRef}
        type="file"
        accept="image/gif"
        onChange={handleUploadLocalGif}
        className="hidden"
      />

      {errorMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* PASO 1: BUSCADOR DE GIFS DE GOOGLE / INTERNET */}
      <div className={`p-4 rounded-2xl border flex flex-col gap-3 ${surfaceCls}`}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h4 className="text-sm font-semibold">1. Elige un GIF de Google o internet</h4>
            <p className={`text-xs ${mutedCls}`}>
              La animación original del GIF se conserva intacta sin recortes ni cambios.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCustomUrlInput((v) => !v)}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                isNightMode
                  ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
                  : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              <span>URL de GIF</span>
            </button>
            <button
              type="button"
              onClick={() => gifFileInputRef.current?.click()}
              disabled={isUploadingGif}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                isNightMode
                  ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
                  : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              {isUploadingGif ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>Subir .GIF</span>
            </button>
          </div>
        </div>

        {/* Google / Tenor GIF Search Bar */}
        <div className="relative">
          <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${mutedCls}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar GIFs de Google (ej. risa, baile, gato, aplauso, sorpresa)..."
            className={`w-full min-h-[44px] rounded-xl border pl-9 pr-9 py-2 text-xs focus:outline-none transition-colors ${inputCls}`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer ${mutedCls}`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Optional direct internet GIF URL input */}
        {showCustomUrlInput && (
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={customGifUrlInput}
              onChange={(e) => setCustomGifUrlInput(e.target.value)}
              placeholder="Pega aquí el enlace directo del GIF (https://...gif)"
              className={`flex-1 min-h-[40px] rounded-xl border px-3 py-1.5 text-xs focus:outline-none ${inputCls}`}
            />
            <button
              type="button"
              onClick={handleApplyCustomGifUrl}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Usar GIF
            </button>
          </div>
        )}

        {/* GIF Results Grid */}
        <div className="max-h-48 overflow-y-auto pr-1">
          {isSearching && displayedGifs.length === 0 ? (
            <div className={`py-8 flex items-center justify-center gap-2 text-xs ${mutedCls}`}>
              <Loader2 className="w-4 h-4 animate-spin text-[#0284c7]" />
              <span>Buscando GIFs de Google...</span>
            </div>
          ) : displayedGifs.length === 0 ? (
            <div className={`py-8 text-center text-xs ${mutedCls}`}>
              No se encontraron GIFs. Intenta otra palabra o pega un enlace GIF de internet.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {displayedGifs.slice(0, 20).map((gif) => {
                const isSelected = selectedGif?.url === gif.url;
                return (
                  <button
                    key={gif.id}
                    type="button"
                    onClick={() => handleSelectGifItem(gif)}
                    className={`relative aspect-square rounded-xl overflow-hidden border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#38bdf8] ring-2 ring-[#0284c7] scale-[0.98]'
                        : isNightMode
                        ? 'border-white/10 hover:border-white/30 bg-black/30'
                        : 'border-slate-200 hover:border-slate-400 bg-slate-100'
                    }`}
                  >
                    <img
                      src={gif.url}
                      alt={gif.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover pointer-events-none"
                      loading="lazy"
                    />
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0284c7] text-white flex items-center justify-center shadow">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* PASO 2: GRABAR O SUBIR AUDIO CORTO (MÁX. 5 SEGUNDOS) */}
      <div className={`p-4 rounded-2xl border flex flex-col gap-3 ${surfaceCls}`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold">2. Pégale un audio corto (máx. {AUDIO_STICKER_MAX_SECONDS} segundos)</h4>
            <p className={`text-xs ${mutedCls}`}>
              Graba tu voz o sube un clip. Si dura más de {AUDIO_STICKER_MAX_SECONDS}s, se recorta automáticamente.
            </p>
          </div>
          {audioPreviewUrl && !isRecording && (
            <button
              type="button"
              onClick={handleClearAudio}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Quitar audio</span>
            </button>
          )}
        </div>

        {/* Recording & Upload Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              disabled={isProcessingAudio}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Mic className="w-4 h-4" />
              <span>{audioPreviewUrl ? 'Grabar de nuevo (máx. 5s)' : 'Grabar audio (máx. 5s)'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ring-2 ring-rose-400/60"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span className="tabular-nums">
                Detener ({(recordingMs / 1000).toFixed(1)}s / {AUDIO_STICKER_MAX_SECONDS}.0s)
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => audioFileInputRef.current?.click()}
            disabled={isRecording || isProcessingAudio}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 ${
              isNightMode
                ? 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-900'
            }`}
          >
            {isProcessingAudio ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#0284c7]" />
            ) : (
              <Upload className="w-4 h-4 text-[#0284c7]" />
            )}
            <span>{isProcessingAudio ? 'Procesando audio...' : 'Subir archivo de audio'}</span>
          </button>
        </div>

        {/* Live 5-second recording progress bar */}
        {isRecording && (
          <div className="flex flex-col gap-1">
            <div className="w-full h-2 rounded-full bg-black/30 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all duration-75"
                style={{ width: `${recordProgressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] tabular-nums text-rose-400">
              <span>Grabando micrófono...</span>
              <span>{(recordingMs / 1000).toFixed(1)}s / {AUDIO_STICKER_MAX_SECONDS}.0s</span>
            </div>
          </div>
        )}

        {audioNote && !isRecording && (
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>{audioNote}</span>
          </div>
        )}
      </div>

      {/* VISTA PREVIA Y ENVÍO */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center gap-4 ${surfaceCls}`}>
        <div className="shrink-0 flex flex-col items-center gap-1.5">
          {selectedGif && audioPreviewUrl ? (
            <AudioStickerBubble
              instanceId="creator_preview_audio_sticker"
              gifUrl={selectedGif.url}
              audioUrl={audioPreviewUrl}
              title={stickerTitle || selectedGif.title}
              size="preview"
            />
          ) : selectedGif ? (
            <div className="relative w-36 h-36 rounded-2xl overflow-hidden bg-black/30 border border-white/10">
              <img
                src={selectedGif.url}
                alt={selectedGif.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
              <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/60 text-slate-400 border border-white/15 flex items-center justify-center">
                <Volume2 className="w-3.5 h-3.5" />
              </span>
            </div>
          ) : (
            <div
              className={`w-36 h-36 rounded-2xl border border-dashed flex flex-col items-center justify-center gap-1.5 p-3 text-center ${
                isNightMode ? 'border-white/15 text-slate-500' : 'border-slate-300 text-slate-400'
              }`}
            >
              <Film className="w-6 h-6" />
              <span className="text-[11px]">Vista previa del sticker</span>
            </div>
          )}
          {selectedGif && audioPreviewUrl && (
            <span className={`text-[11px] ${mutedCls}`}>
              Toca el sticker para probarlo (3 repeticiones)
            </span>
          )}
        </div>

        <div className="flex-1 w-full flex flex-col gap-3">
          <div>
            <label className={`text-xs font-medium block mb-1 ${mutedCls}`}>
              Nombre del sticker (opcional)
            </label>
            <input
              type="text"
              value={stickerTitle}
              onChange={(e) => setStickerTitle(e.target.value)}
              maxLength={40}
              placeholder="Ej. Risa épica, Aplauso, Qué paso..."
              className={`w-full min-h-[42px] rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputCls}`}
            />
          </div>

          <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
            Llega en silencio al chat con un ícono de bocina. Al tocarlo suena hasta 3 veces y se detiene solo.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={!selectedGif || !audioPreviewUrl || isSaving || isRecording}
              onClick={() => handleFinalize(false)}
              className={`min-h-[44px] flex-1 px-4 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 ${
                isNightMode
                  ? 'bg-white/5 hover:bg-white/10 border-white/15 text-white'
                  : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-900'
              }`}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Solo guardar</span>
            </button>

            {canSendImmediately && (
              <button
                type="button"
                disabled={!selectedGif || !audioPreviewUrl || isSaving || isRecording}
                onClick={() => handleFinalize(true)}
                className="min-h-[44px] flex-1 px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-45 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Guardar y Enviar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
