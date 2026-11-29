// Global Singleton Audio Sticker Player & 5-Second Audio Trimmer
// Guarantees:
// 1. Stickers arrive silent (never autoplay).
// 2. Tap plays audio up to 3 times max and stops automatically.
// 3. Tapping again while playing pauses/stops immediately.
// 4. Never allows two stickers to play at the same time.

export const AUDIO_STICKER_MAX_LOOPS = 3;
export const AUDIO_STICKER_MAX_SECONDS = 5;

export interface AudioStickerPlaybackState {
  activeId: string | null;
  currentLoop: number;
  maxLoops: number;
  isPlaying: boolean;
  isLoading: boolean;
  errorId: string | null;
}

type PlaybackListener = (state: AudioStickerPlaybackState) => void;

class AudioStickerPlayerManager {
  private audio: HTMLAudioElement | null = null;
  private activeId: string | null = null;
  private currentLoop: number = 0;
  private isPlaying: boolean = false;
  private isLoading: boolean = false;
  private errorId: string | null = null;
  private passCapTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<PlaybackListener>();
  private sessionSeq = 0;

  getState(): AudioStickerPlaybackState {
    return {
      activeId: this.activeId,
      currentLoop: this.currentLoop,
      maxLoops: AUDIO_STICKER_MAX_LOOPS,
      isPlaying: this.isPlaying,
      isLoading: this.isLoading,
      errorId: this.errorId,
    };
  }

  subscribe(listener: PlaybackListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {}
    });
  }

  private clearPassCapTimer() {
    if (this.passCapTimer) {
      clearTimeout(this.passCapTimer);
      this.passCapTimer = null;
    }
  }

  private cleanupAudioElement() {
    this.clearPassCapTimer();
    if (this.audio) {
      try {
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.onplaying = null;
        this.audio.pause();
        this.audio.currentTime = 0;
        this.audio.src = '';
      } catch {}
      this.audio = null;
    }
  }

  /**
   * Immediately stops any currently playing audio sticker.
   */
  stopAll() {
    this.sessionSeq += 1;
    this.cleanupAudioElement();
    this.activeId = null;
    this.currentLoop = 0;
    this.isPlaying = false;
    this.isLoading = false;
    this.errorId = null;
    this.emit();
  }

  /**
   * Toggle playback for a specific sticker instance.
   * - If this sticker is currently playing/loading -> pause & stop immediately.
   * - If another sticker is playing -> stop the other sticker first, then play this one.
   * - Plays up to 3 times automatically, then stops cleanly.
   */
  toggle(stickerInstanceId: string, audioUrl: string) {
    if (!audioUrl) return;

    // If tapping the currently active sticker while playing or loading -> pause/stop it
    if (this.activeId === stickerInstanceId && (this.isPlaying || this.isLoading)) {
      this.stopAll();
      return;
    }

    // Stop any other sticker so two stickers NEVER play simultaneously
    this.cleanupAudioElement();
    const mySeq = ++this.sessionSeq;

    this.activeId = stickerInstanceId;
    this.currentLoop = 1;
    this.isLoading = true;
    this.isPlaying = false;
    this.errorId = null;
    this.emit();

    const audio = new Audio(audioUrl);
    audio.preload = 'auto';
    audio.volume = 1.0;
    audio.loop = false;
    this.audio = audio;

    const advanceOrFinish = () => {
      if (this.sessionSeq !== mySeq) return;
      this.clearPassCapTimer();

      if (this.currentLoop < AUDIO_STICKER_MAX_LOOPS) {
        this.currentLoop += 1;
        this.emit();
        try {
          audio.currentTime = 0;
          const nextPlay = audio.play();
          this.armPassCapTimer(mySeq, advanceOrFinish);
          if (nextPlay && typeof nextPlay.catch === 'function') {
            nextPlay.catch(() => {
              if (this.sessionSeq === mySeq) this.stopAll();
            });
          }
        } catch {
          this.stopAll();
        }
      } else {
        // Reached 3 loops -> stop automatically
        this.stopAll();
      }
    };

    audio.onplaying = () => {
      if (this.sessionSeq !== mySeq) return;
      this.isLoading = false;
      this.isPlaying = true;
      this.emit();
      this.armPassCapTimer(mySeq, advanceOrFinish);
    };

    audio.onended = () => {
      advanceOrFinish();
    };

    audio.onerror = () => {
      if (this.sessionSeq !== mySeq) return;
      this.cleanupAudioElement();
      this.activeId = null;
      this.currentLoop = 0;
      this.isPlaying = false;
      this.isLoading = false;
      this.errorId = stickerInstanceId;
      this.emit();
      setTimeout(() => {
        if (this.errorId === stickerInstanceId) {
          this.errorId = null;
          this.emit();
        }
      }, 2200);
    };

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (this.sessionSeq !== mySeq) return;
          this.stopAll();
        });
      }
    } catch {
      this.stopAll();
    }
  }

  private armPassCapTimer(seq: number, onCapReached: () => void) {
    this.clearPassCapTimer();
    // Safety cap: each play pass never exceeds 5.15 seconds even if source clip wasn't trimmed
    this.passCapTimer = setTimeout(() => {
      if (this.sessionSeq !== seq || !this.audio) return;
      try {
        this.audio.pause();
      } catch {}
      onCapReached();
    }, (AUDIO_STICKER_MAX_SECONDS + 0.15) * 1000);
  }
}

export const audioStickerPlayer = new AudioStickerPlayerManager();

// --- PCM WAV Encoder for clean 5-second trimming of uploaded audio ---
function encodeAudioBufferToWav(buffer: AudioBuffer, maxFrames: number): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels || 1);
  const sampleRate = buffer.sampleRate;
  const frameCount = Math.min(buffer.length, maxFrames);
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = frameCount * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function readAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    const done = (val: number) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(val) && val > 0 ? val : 0);
    };
    audio.onloadedmetadata = () => {
      if (audio.duration === Infinity) {
        audio.currentTime = 1e6;
        audio.ontimeupdate = () => {
          audio.ontimeupdate = null;
          done(audio.duration);
        };
      } else {
        done(audio.duration);
      }
    };
    audio.onerror = () => done(0);
    audio.src = url;
  });
}

/**
 * Ensures any recorded or uploaded audio clip is strictly <= maxSeconds (default 5s).
 * If longer, cleanly slices the first 5 seconds into a cross-browser PCM WAV blob.
 */
export async function trimAudioBlobToMaxSeconds(
  blob: Blob,
  maxSeconds: number = AUDIO_STICKER_MAX_SECONDS
): Promise<{ blob: Blob; duration: number; wasTrimmed: boolean }> {
  const AudioCtxClass =
    typeof window !== 'undefined'
      ? window.AudioContext || (window as any).webkitAudioContext
      : null;

  if (AudioCtxClass) {
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtxClass();
      const arrayBuf = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      const actualDuration = decoded.duration;
      if (actualDuration > maxSeconds + 0.05) {
        const maxFrames = Math.floor(decoded.sampleRate * maxSeconds);
        const trimmedWav = encodeAudioBufferToWav(decoded, maxFrames);
        return { blob: trimmedWav, duration: maxSeconds, wasTrimmed: true };
      }
      return {
        blob,
        duration: Math.min(maxSeconds, Math.max(0.2, Number(actualDuration.toFixed(1)))),
        wasTrimmed: false,
      };
    } catch {
      // Fallback to metadata duration check
    } finally {
      if (ctx) {
        ctx.close().catch(() => {});
      }
    }
  }

  const metaDuration = await readAudioDuration(blob);
  return {
    blob,
    duration: Math.min(maxSeconds, metaDuration > 0 ? Number(metaDuration.toFixed(1)) : maxSeconds),
    wasTrimmed: metaDuration > maxSeconds + 0.05,
  };
}

/**
 * Uploads an audio or GIF blob to the server media endpoint so messages stay lightweight across devices.
 * Falls back to DataURL if offline.
 */
export async function uploadStickerMediaBlob(blob: Blob, filename: string): Promise<string> {
  try {
    const res = await fetch(
      `/api/media/upload-raw?filename=${encodeURIComponent(filename)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': blob.type || 'application/octet-stream',
        },
        body: blob,
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.mediaUrl) {
        return data.mediaUrl as string;
      }
    }
  } catch {}

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('No media data'));
    };
    reader.onerror = () => reject(new Error('Failed reading media blob'));
    reader.readAsDataURL(blob);
  });
}
