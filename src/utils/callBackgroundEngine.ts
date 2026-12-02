// Background Call Continuity Engine (WhatsApp-style multitasking)
// Keeps WebRTC, WebSocket audio/video, OS Audio Focus, MediaSession controls,
// Wake Lock, and unthrottled Web Worker timers alive when switching to another app.

export interface BackgroundWorkerTicker {
  stop: () => void;
}

/**
 * Creates a Web Worker-driven timer that is NOT clamped by main-thread background tab throttling.
 * Emits fast frame ticks (for live fallback video/PiP canvas) and 1s keepalive ticks.
 */
export function createBackgroundWorkerTicker(callbacks: {
  onFrameTick?: () => void;
  onKeepAliveTick?: () => void;
  frameIntervalMs?: number;
  keepAliveIntervalMs?: number;
}): BackgroundWorkerTicker {
  const frameMs = callbacks.frameIntervalMs ?? 65;
  const keepAliveMs = callbacks.keepAliveIntervalMs ?? 1000;

  if (typeof window !== 'undefined' && typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
    try {
      const workerCode = `
        let frameTimer = null;
        let keepTimer = null;
        self.onmessage = function(e) {
          const msg = e.data || {};
          if (msg.cmd === 'start') {
            if (frameTimer) clearInterval(frameTimer);
            if (keepTimer) clearInterval(keepTimer);
            frameTimer = setInterval(() => self.postMessage('frame'), ${frameMs});
            keepTimer = setInterval(() => self.postMessage('keepalive'), ${keepAliveMs});
          } else if (msg.cmd === 'stop') {
            if (frameTimer) clearInterval(frameTimer);
            if (keepTimer) clearInterval(keepTimer);
            frameTimer = null;
            keepTimer = null;
          }
        };
      `;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      const worker = new Worker(blobUrl);

      worker.onmessage = (event) => {
        if (event.data === 'frame') {
          callbacks.onFrameTick?.();
        } else if (event.data === 'keepalive') {
          callbacks.onKeepAliveTick?.();
        }
      };

      worker.postMessage({ cmd: 'start' });

      return {
        stop: () => {
          try {
            worker.postMessage({ cmd: 'stop' });
            worker.terminate();
          } catch {}
          try {
            URL.revokeObjectURL(blobUrl);
          } catch {}
        },
      };
    } catch {
      // Fall through to standard intervals if Worker creation is restricted
    }
  }

  const fTimer = setInterval(() => callbacks.onFrameTick?.(), frameMs);
  const kTimer = setInterval(() => callbacks.onKeepAliveTick?.(), keepAliveMs);
  return {
    stop: () => {
      clearInterval(fTimer);
      clearInterval(kTimer);
    },
  };
}

/**
 * Holds OS Audio Focus via a real <audio> element backed by a MediaStreamAudioDestinationNode.
 * Both WebSocket fallback Rx PCM audio AND a virtually silent 1Hz carrier feed into this <audio> element,
 * ensuring Android Chrome & iOS Safari do NOT suspend the browser process when switching to another app.
 */
export interface BackgroundAudioSink {
  destinationNode: MediaStreamAudioDestinationNode | null;
  audioElement: HTMLAudioElement | null;
  ensurePlaying: () => void;
  setMuted: (muted: boolean) => void;
  destroy: () => void;
}

export function createBackgroundAudioSink(ctx: AudioContext | null): BackgroundAudioSink {
  if (!ctx || typeof document === 'undefined' || typeof ctx.createMediaStreamDestination !== 'function') {
    return {
      destinationNode: null,
      audioElement: null,
      ensurePlaying: () => {},
      setMuted: () => {},
      destroy: () => {},
    };
  }

  let destinationNode: MediaStreamAudioDestinationNode | null = null;
  let carrierOsc: OscillatorNode | null = null;
  let carrierGain: GainNode | null = null;
  let audioElement: HTMLAudioElement | null = null;

  try {
    destinationNode = ctx.createMediaStreamDestination();

    // Virtually inaudible ultra-low-amplitude carrier keeps the MediaStream active for OS Audio Focus
    carrierOsc = ctx.createOscillator();
    carrierOsc.type = 'sine';
    carrierOsc.frequency.setValueAtTime(1, ctx.currentTime);
    carrierGain = ctx.createGain();
    carrierGain.gain.setValueAtTime(0.00008, ctx.currentTime);
    carrierOsc.connect(carrierGain);
    carrierGain.connect(destinationNode);
    carrierOsc.start();

    audioElement = document.createElement('audio');
    audioElement.autoplay = true;
    (audioElement as any).playsInline = true;
    audioElement.setAttribute('playsinline', 'true');
    audioElement.srcObject = destinationNode.stream;
    audioElement.volume = 1.0;
    audioElement.muted = false;
    audioElement.style.position = 'fixed';
    audioElement.style.bottom = '0px';
    audioElement.style.left = '0px';
    audioElement.style.width = '1px';
    audioElement.style.height = '1px';
    audioElement.style.opacity = '0.01';
    audioElement.style.pointerEvents = 'none';
    document.body.appendChild(audioElement);

    audioElement.play().catch(() => {});
  } catch {
    // Graceful degradation if AudioContext destination creation fails
  }

  return {
    destinationNode,
    audioElement,
    ensurePlaying: () => {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (audioElement && audioElement.paused) {
        audioElement.play().catch(() => {});
      }
    },
    setMuted: (muted: boolean) => {
      if (audioElement) {
        audioElement.muted = muted;
        audioElement.volume = muted ? 0 : 1.0;
      }
    },
    destroy: () => {
      try {
        carrierOsc?.stop();
        carrierOsc?.disconnect();
      } catch {}
      try {
        carrierGain?.disconnect();
      } catch {}
      try {
        if (audioElement) {
          audioElement.pause();
          audioElement.srcObject = null;
          audioElement.remove();
        }
      } catch {}
    },
  };
}

/**
 * Registers active call metadata and OS-level call controls with navigator.mediaSession.
 * Enables lockscreen/notification call controls and Chrome/Android automatic Picture-in-Picture
 * when the user switches to another app or tab.
 */
export function setupCallMediaSession(opts: {
  contactName: string;
  contactAvatar?: string;
  isVideo: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onHangUp: () => void;
  onEnterPiP: () => void;
}) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

  try {
    const safeArtwork =
      opts.contactAvatar && !opts.contactAvatar.startsWith('data:') && !opts.contactAvatar.endsWith('.svg')
        ? opts.contactAvatar
        : '/assets/aistudio/Logo_de_PidgeX_5e3aa7b3.PNG';

    if (typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: opts.contactName || 'Llamada en PidgeX',
        artist: opts.isVideo ? 'Videollamada en curso • PidgeX' : 'Llamada de voz en curso • PidgeX',
        album: 'PidgeX',
        artwork: [
          { src: safeArtwork, sizes: '192x192', type: 'image/png' },
          { src: safeArtwork, sizes: '512x512', type: 'image/png' },
        ],
      });
    }

    navigator.mediaSession.playbackState = 'playing';

    const setSafeHandler = (action: string, handler: (() => void) | null) => {
      try {
        (navigator.mediaSession as any).setActionHandler(action, handler);
      } catch {}
    };

    setSafeHandler('hangup', opts.onHangUp);
    setSafeHandler('togglemicrophone', opts.onToggleMute);
    setSafeHandler('togglecamera', opts.onToggleCamera);
    setSafeHandler('enterpictureinpicture', opts.onEnterPiP);
    // Keep playback active if OS sends play/pause
    setSafeHandler('play', () => {
      navigator.mediaSession.playbackState = 'playing';
    });
    setSafeHandler('pause', () => {
      opts.onToggleMute();
    });

    updateCallMediaSessionState(opts.isMuted, opts.isVideoOff);
  } catch {}
}

export function updateCallMediaSessionState(isMuted: boolean, isVideoOff: boolean) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    const ms = navigator.mediaSession as any;
    if (typeof ms.setMicrophoneActive === 'function') {
      ms.setMicrophoneActive(!isMuted);
    }
    if (typeof ms.setCameraActive === 'function') {
      ms.setCameraActive(!isVideoOff);
    }
  } catch {}
}

export function clearCallMediaSession() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.playbackState = 'none';
    navigator.mediaSession.metadata = null;
    const actions = ['hangup', 'togglemicrophone', 'togglecamera', 'enterpictureinpicture', 'play', 'pause'];
    for (const action of actions) {
      try {
        (navigator.mediaSession as any).setActionHandler(action, null);
      } catch {}
    }
  } catch {}
}

const ONGOING_CALL_TAG = 'pidgex_ongoing_call';

/**
 * Displays a silent ongoing call notification when the user switches to another app
 * so they can return directly to the call with one tap (just like WhatsApp).
 */
export async function showOngoingCallNotification(opts: {
  contactName: string;
  isVideo: boolean;
  callId?: string;
}) {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted' ||
    !('serviceWorker' in navigator)
  ) {
    return;
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    if (!reg || !reg.showNotification) return;

    const notifOpts: NotificationOptions & {
      renotify?: boolean;
      requireInteraction?: boolean;
      actions?: { action: string; title: string }[];
    } = {
      body: 'Llamada activa en segundo plano · Toca para volver a PidgeX',
      icon: '/assets/aistudio/Logo_de_PidgeX_5e3aa7b3.PNG',
      badge: '/assets/aistudio/Logo_de_PidgeX_5e3aa7b3.PNG',
      tag: ONGOING_CALL_TAG,
      renotify: false,
      silent: true,
      requireInteraction: true,
      data: {
        type: 'ongoing_call',
        callId: opts.callId || '',
        url: '/',
      },
      actions: [
        { action: 'return', title: 'Volver a la llamada' },
        { action: 'hangup', title: 'Colgar' },
      ],
    };

    await reg.showNotification(
      `${opts.isVideo ? 'Videollamada' : 'Llamada'} con ${opts.contactName}`,
      notifOpts
    );
  } catch {}
}

export async function closeOngoingCallNotification() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg || !reg.getNotifications) return;
    const list = await reg.getNotifications({ tag: ONGOING_CALL_TAG });
    list.forEach((n) => n.close());
  } catch {}
}
