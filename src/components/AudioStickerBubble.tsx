import React, { useEffect, useState } from 'react';
import { Volume2, Pause, Loader2, Film } from 'lucide-react';
import {
  AUDIO_STICKER_MAX_LOOPS,
  audioStickerPlayer,
  AudioStickerPlaybackState,
} from '../utils/audioStickerPlayer';

interface AudioStickerBubbleProps {
  /** Unique ID per message/preview instance so only one sticker plays at a time */
  instanceId: string;
  gifUrl: string;
  audioUrl: string;
  title?: string;
  size?: 'chat' | 'preview';
}

export const AudioStickerBubble: React.FC<AudioStickerBubbleProps> = ({
  instanceId,
  gifUrl,
  audioUrl,
  title = 'Sticker con audio',
  size = 'chat',
}) => {
  const [playback, setPlayback] = useState<AudioStickerPlaybackState>(() =>
    audioStickerPlayer.getState()
  );
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [gifUrl]);

  useEffect(() => {
    return audioStickerPlayer.subscribe(setPlayback);
  }, []);

  const isThisActive = playback.activeId === instanceId;
  const isPlaying = isThisActive && playback.isPlaying;
  const isLoading = isThisActive && playback.isLoading;
  const hasError = playback.errorId === instanceId;

  const handleTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    audioStickerPlayer.toggle(instanceId, audioUrl);
  };

  const sizeClasses =
    size === 'preview'
      ? 'w-44 h-44 sm:w-48 sm:h-48'
      : 'w-44 h-44 max-w-[196px] max-h-[196px]';

  return (
    <button
      type="button"
      onClick={handleTap}
      aria-label={
        isPlaying
          ? `Pausar audio del sticker (${playback.currentLoop} de ${AUDIO_STICKER_MAX_LOOPS})`
          : `Reproducir audio del sticker ${title}`
      }
      title={isPlaying ? 'Toca para pausar' : 'Toca para escuchar el sticker'}
      className={`group relative rounded-2xl overflow-hidden cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] transition-transform duration-150 active:scale-95 ${sizeClasses} ${
        isPlaying
          ? 'ring-2 ring-[#38bdf8] shadow-xl shadow-sky-500/20'
          : 'hover:scale-[1.03] drop-shadow-xl'
      }`}
    >
      {/* Original unmodified animated GIF */}
      {!imgFailed ? (
        <img
          src={gifUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain bg-black/20 rounded-2xl pointer-events-none"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full rounded-2xl bg-slate-800/90 border border-white/10 flex flex-col items-center justify-center gap-1.5 p-3 text-slate-300">
          <Film className="w-7 h-7 text-sky-400" />
          <span className="text-[11px] font-medium text-center line-clamp-2">{title}</span>
        </div>
      )}

      {/* Corner Speaker Icon (WhatsApp-style audio sticker indicator) */}
      <span
        className={`absolute bottom-2 right-2 flex items-center gap-1 rounded-full backdrop-blur-md shadow-lg border transition-all duration-150 pointer-events-none ${
          isPlaying
            ? 'px-2 py-1 bg-[#0284c7] border-sky-300/60 text-white'
            : hasError
            ? 'px-2 py-1 bg-rose-600/90 border-rose-300/50 text-white'
            : 'w-7 h-7 justify-center bg-black/70 border-white/20 text-white group-hover:bg-black/85'
        }`}
      >
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isPlaying ? (
          <>
            <Pause className="w-3 h-3 fill-current" />
            <span className="text-[10px] font-bold tabular-nums leading-none">
              {playback.currentLoop}/{AUDIO_STICKER_MAX_LOOPS}
            </span>
          </>
        ) : hasError ? (
          <span className="text-[10px] font-semibold leading-none">Sin audio</span>
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
      </span>
    </button>
  );
};
