// Sound, Ringtone, Vibration and Screen Wake Manager for PidgeX
import { UserProfile } from '../types';
import { BackgroundWorkerTicker, createBackgroundWorkerTicker } from './callBackgroundEngine';

export interface RingtoneOption {
  id: string;
  name: string;
  description: string;
  type: 'call' | 'message';
  icon: string;
}

export const CALL_RINGTONE_OPTIONS: RingtoneOption[] = [
  { id: 'pidgex_melody', name: 'PidgeX Melodía Acústica', description: 'Arpegio alegre y armónico característico de PidgeX', type: 'call', icon: '🕊️' },
  { id: 'tropical_bird', name: 'Pájaro Cantor Tropical', description: 'Trinos rítmicos y alegres de aves exóticas', type: 'call', icon: '🦜' },
  { id: 'digital_phone', name: 'Teléfono Electrónico Clásico', description: 'Tono dual tradicional de llamada telefónica', type: 'call', icon: '☎️' },
  { id: 'retro_synth', name: 'Synthwave 80s Retro', description: 'Acordes modernos synthwave electrónicos', type: 'call', icon: '🎹' },
  { id: 'marimba_pop', name: 'Marimba Tropical Pop', description: 'Madera percusiva con ritmo caribeño suave', type: 'call', icon: '🌴' },
  { id: 'custom', name: 'Audio de tu Galería / Archivo', description: 'Tu propia canción o audio favorito del dispositivo', type: 'call', icon: '📁' },
];

export const MESSAGE_TONE_OPTIONS: RingtoneOption[] = [
  {
    id: 'system_default',
    name: 'Sonido del Celular (Predeterminado)',
    description: 'Usa el sonido de notificación configurado en tu celular',
    type: 'message',
    icon: '📱',
  },
  { id: 'pidgex_chirp', name: 'PidgeX Pío Pío Clásico', description: 'Doble trino de bienvenida amigable', type: 'message', icon: '🕊️' },
  { id: 'soft_chime', name: 'Campana de Cristal', description: 'Resonancia suave, elegante y limpia', type: 'message', icon: '🔔' },
  { id: 'bubble_pop', name: 'Burbuja de Agua Pop', description: 'Sonido divertido y ligero como burbuja', type: 'message', icon: '🫧' },
  { id: 'digital_pulse', name: 'Pulso Futurista', description: 'Notificación tecnológica rápida y clara', type: 'message', icon: '⚡' },
  { id: 'happy_whistle', name: 'Silbido Alegre', description: 'Silbido corto de dos notas ascendentes', type: 'message', icon: '🎶' },
  { id: 'custom', name: 'Audio de tu Galería / Archivo', description: 'Tu propio tono descargado o nota de audio', type: 'message', icon: '📁' },
];

class RingtoneAudioManager {
  private activeCallAudio: HTMLAudioElement | null = null;
  private previewAudio: HTMLAudioElement | null = null;
  private callRingInterval: any = null;
  private callVibrateTicker: BackgroundWorkerTicker | null = null;
  private wakeLockSentinel: any = null;
  private wakeVideoEl: HTMLVideoElement | null = null;
  private wakeStream: MediaStream | null = null;
  private wakeVisibilityHandler: (() => void) | null = null;
  private keepScreenAwakeWanted: boolean = false;
  private audioCtx: AudioContext | null = null;
  private isCallRinging: boolean = false;
  private pendingCallAudioRetry: boolean = false;
  private pendingSynthTone: string | null = null;
  private gestureListenersBound: boolean = false;

  constructor() {
    this.bindGestureUnlock();
  }

  private bindGestureUnlock() {
    if (typeof window === 'undefined' || this.gestureListenersBound) return;
    this.gestureListenersBound = true;

    const handleGesture = () => {
      this.unlockAudioOnGesture();
    };

    window.addEventListener('pointerdown', handleGesture, { passive: true, capture: true });
    window.addEventListener('touchstart', handleGesture, { passive: true, capture: true });
    window.addEventListener('click', handleGesture, { passive: true, capture: true });
    window.addEventListener('keydown', handleGesture, { passive: true, capture: true });
  }

  public unlockAudioOnGesture() {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        if (!this.audioCtx || this.audioCtx.state === 'closed') {
          this.audioCtx = new AudioCtxClass();
        }
        if (this.audioCtx.state === 'suspended') {
          this.audioCtx.resume().then(() => {
            if (this.isCallRinging && this.pendingSynthTone) {
              const tone = this.pendingSynthTone;
              this.pendingSynthTone = null;
              this.playSynthesizedCallTone(tone);
            }
          }).catch(() => {});
        }
      }
    } catch {}

    if (this.isCallRinging && this.activeCallAudio && this.pendingCallAudioRetry) {
      this.activeCallAudio.volume = 1.0;
      this.activeCallAudio.play()
        .then(() => {
          this.pendingCallAudioRetry = false;
          if (this.callRingInterval) {
            clearInterval(this.callRingInterval);
            this.callRingInterval = null;
          }
        })
        .catch(() => {});
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  // --- VIBRATION CONTROLS (WhatsApp-style repeated continuous vibration bursts) ---
  startCallVibration() {
    if (typeof window === 'undefined' || !('vibrate' in navigator)) return;
    this.stopCallVibration();

    // Intense WhatsApp-style 4-burst vibration cycle (~4.06s), repeated continuously via Web Worker
    const vibratePattern = [850, 220, 850, 220, 850, 220, 850];
    const pulse = () => {
      try {
        navigator.vibrate(vibratePattern);
      } catch {}
    };

    pulse();
    this.callVibrateTicker = createBackgroundWorkerTicker({
      frameIntervalMs: 60000,
      keepAliveIntervalMs: 4250,
      onKeepAliveTick: () => {
        pulse();
      },
    });
  }

  stopCallVibration() {
    if (this.callVibrateTicker) {
      this.callVibrateTicker.stop();
      this.callVibrateTicker = null;
    }
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {}
    }
  }

  triggerMessageVibration() {
    if (typeof window === 'undefined' || !('vibrate' in navigator)) return;
    try {
      navigator.vibrate([220, 90, 220]);
    } catch (e) {
      console.warn('Message vibration warning:', e);
    }
  }

  // --- SCREEN WAKE LOCK ("Prender celular / Pantalla encendida" + NoSleep fallback) ---
  private startNoSleepFallback() {
    if (typeof document === 'undefined' || this.wakeVideoEl) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 2;
      canvas.height = 2;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, 2, 2);
      }
      if (typeof (canvas as any).captureStream !== 'function') return;
      const stream: MediaStream = (canvas as any).captureStream(1);
      const vid = document.createElement('video');
      vid.muted = true;
      vid.loop = true;
      vid.autoplay = true;
      (vid as any).playsInline = true;
      vid.setAttribute('playsinline', 'true');
      vid.srcObject = stream;
      vid.style.position = 'fixed';
      vid.style.bottom = '0px';
      vid.style.right = '0px';
      vid.style.width = '2px';
      vid.style.height = '2px';
      vid.style.opacity = '0.01';
      vid.style.pointerEvents = 'none';
      document.body.appendChild(vid);
      vid.play().catch(() => {});
      this.wakeStream = stream;
      this.wakeVideoEl = vid;
    } catch {}
  }

  private stopNoSleepFallback() {
    try {
      if (this.wakeStream) {
        this.wakeStream.getTracks().forEach((t) => t.stop());
        this.wakeStream = null;
      }
      if (this.wakeVideoEl) {
        this.wakeVideoEl.pause();
        this.wakeVideoEl.srcObject = null;
        this.wakeVideoEl.remove();
        this.wakeVideoEl = null;
      }
    } catch {}
  }

  async requestScreenWakeLock() {
    if (typeof window === 'undefined') return;
    this.keepScreenAwakeWanted = true;

    // 1. Lightweight NoSleep fallback for iOS Safari / Android browsers where WakeLock isn't active
    this.startNoSleepFallback();

    // 2. Native Screen Wake Lock API (with auto-reacquire if OS momentarily hides tab)
    if (!('wakeLock' in navigator)) return;

    const acquire = async () => {
      if (!this.keepScreenAwakeWanted) return;
      try {
        if (!this.wakeLockSentinel) {
          this.wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
          this.wakeLockSentinel.addEventListener('release', () => {
            this.wakeLockSentinel = null;
          });
        }
      } catch {
        // Screen Wake Lock can fail if low battery or tab is currently hidden
      }
    };

    if (!this.wakeVisibilityHandler && typeof document !== 'undefined') {
      this.wakeVisibilityHandler = () => {
        if (!document.hidden && this.keepScreenAwakeWanted) {
          acquire();
        }
      };
      document.addEventListener('visibilitychange', this.wakeVisibilityHandler);
    }

    await acquire();
  }

  releaseScreenWakeLock() {
    this.keepScreenAwakeWanted = false;
    this.stopNoSleepFallback();
    if (this.wakeVisibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.wakeVisibilityHandler);
      this.wakeVisibilityHandler = null;
    }
    try {
      if (this.wakeLockSentinel) {
        this.wakeLockSentinel.release().catch(() => {});
        this.wakeLockSentinel = null;
      }
    } catch {}
  }

  // --- SYNTHESIZED PRESETS ---
  private playSynthesizedCallTone(toneId: string = 'pidgex_melody') {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (toneId) {
      case 'tropical_bird': {
        for (let i = 0; i < 5; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + i * 0.12;
          osc.type = i % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(2600 + (i % 2 === 0 ? 800 : -300), t);
          osc.frequency.exponentialRampToValueAtTime(4200, t + 0.08);
          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.1);
        }
        break;
      }

      case 'digital_phone': {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(440, now);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(480, now);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
        gain.gain.setValueAtTime(0.2, now + 1.2);
        gain.gain.linearRampToValueAtTime(0, now + 1.4);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.4);
        osc2.stop(now + 1.4);
        break;
      }

      case 'retro_synth': {
        const notes = [440, 523.25, 659.25, 880];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + idx * 0.15;
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.8);
        });
        break;
      }

      case 'marimba_pop': {
        const freqs = [523.25, 659.25, 783.99, 1046.5];
        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + idx * 0.14;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.35);
        });
        break;
      }

      case 'pidgex_melody':
      default: {
        const melody = [587.33, 739.99, 880, 1174.66, 880, 1174.66];
        melody.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + i * 0.16;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.4);
        });
        break;
      }
    }
  }

  playSynthesizedMessageTone(toneId: string = 'soft_chime') {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (toneId) {
      case 'soft_chime': {
        const f1 = 1318.51;
        const f2 = 1975.53;
        [f1, f2].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.18, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.38);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.38);
        });
        break;
      }

      case 'bubble_pop': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(900, now);
        osc.frequency.exponentialRampToValueAtTime(250, now + 0.12);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
        break;
      }

      case 'digital_pulse': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(987.77, now);
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.07);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      }

      case 'happy_whistle': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(2200, now + 0.14);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      }

      case 'pidgex_chirp':
      default: {
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(2800, now);
        osc1.frequency.exponentialRampToValueAtTime(4200, now + 0.08);
        osc1.frequency.exponentialRampToValueAtTime(3200, now + 0.12);
        gain1.gain.setValueAtTime(0.2, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.14);

        const now2 = now + 0.16;
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(3000, now2);
        osc2.frequency.exponentialRampToValueAtTime(4600, now2 + 0.09);
        osc2.frequency.exponentialRampToValueAtTime(3500, now2 + 0.15);
        gain2.gain.setValueAtTime(0.22, now2);
        gain2.gain.exponentialRampToValueAtTime(0.001, now2 + 0.16);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now2);
        osc2.stop(now2 + 0.16);
        break;
      }
    }
  }

  // --- START INCOMING CALL ALERT (Ringtone + Continuous Vibration + Screen Wake Lock) ---
  startIncomingCallAlert(user?: UserProfile) {
    this.stopIncomingCallAlert();
    this.stopPreview();
    this.isCallRinging = true;

    // 1. Screen Wake Lock (keep screen awake & brightly lit like WhatsApp)
    if (!user || user.wakeScreenOnCall !== false) {
      this.requestScreenWakeLock();
    }

    // 2. Continuous multi-burst hardware vibration
    if (!user || user.vibrateOnCall !== false) {
      this.startCallVibration();
    }

    // 3. Audio Ringtone
    const selectedTone = user?.callRingtoneId || 'pidgex_melody';
    const customUrl = user?.customCallRingtoneUrl?.trim();
    const isCustom = selectedTone === 'custom' && Boolean(customUrl);

    const startSynthLoop = (toneId: string) => {
      if (this.callRingInterval) {
        clearInterval(this.callRingInterval);
      }
      const ctx = this.getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        this.pendingSynthTone = toneId;
        ctx.resume()
          .then(() => {
            if (this.isCallRinging) {
              this.pendingSynthTone = null;
              this.playSynthesizedCallTone(toneId);
            }
          })
          .catch(() => {});
      } else {
        this.playSynthesizedCallTone(toneId);
      }
      this.callRingInterval = setInterval(() => {
        if (!this.isCallRinging) return;
        this.playSynthesizedCallTone(toneId);
      }, 2500);
    };

    if (isCustom && customUrl) {
      try {
        const audio = new Audio(customUrl);
        audio.loop = true;
        audio.volume = 1.0;
        audio.preload = 'auto';
        this.activeCallAudio = audio;
        this.pendingCallAudioRetry = false;

        audio.onplay = () => {
          this.pendingCallAudioRetry = false;
          if (this.callRingInterval) {
            clearInterval(this.callRingInterval);
            this.callRingInterval = null;
          }
        };

        audio.onerror = () => {
          console.warn('Custom call ringtone audio failed to load, switching to fallback melody.');
          if (this.isCallRinging && !this.callRingInterval) {
            startSynthLoop('pidgex_melody');
          }
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch((err) => {
            console.warn('Custom ringtone play blocked by browser, queuing retry & fallback loop:', err);
            this.pendingCallAudioRetry = true;
            if (this.isCallRinging && !this.callRingInterval) {
              startSynthLoop('pidgex_melody');
            }
          });
        }
      } catch (err) {
        console.warn('Error playing custom audio:', err);
        startSynthLoop('pidgex_melody');
      }
    } else {
      const toneToPlay = selectedTone === 'custom' ? 'pidgex_melody' : selectedTone;
      startSynthLoop(toneToPlay);
    }
  }

  // Silence ringtone & vibration without releasing screen wake lock or rejecting the call
  silenceIncomingCallAlert() {
    this.isCallRinging = false;
    this.pendingCallAudioRetry = false;
    this.pendingSynthTone = null;
    this.stopCallVibration();

    if (this.callRingInterval) {
      clearInterval(this.callRingInterval);
      this.callRingInterval = null;
    }

    if (this.activeCallAudio) {
      try {
        this.activeCallAudio.onplay = null;
        this.activeCallAudio.onerror = null;
        this.activeCallAudio.pause();
        this.activeCallAudio.currentTime = 0;
      } catch {}
      this.activeCallAudio = null;
    }
  }

  stopIncomingCallAlert() {
    this.silenceIncomingCallAlert();
    this.releaseScreenWakeLock();
  }

  // --- PLAY INCOMING MESSAGE ALERT (Vibration + Screen Wake + Selected Tone or Phone's System Sound) ---
  playIncomingMessageAlert(user: UserProfile) {
    if (user?.doNotDisturb) return;

    // 1. Hardware vibration
    if (user.vibrateOnMessage !== false) {
      this.triggerMessageVibration();
    }

    // 2. Wake lock temporarily if enabled
    if (user.wakeScreenOnMessage !== false) {
      this.requestScreenWakeLock();
      setTimeout(() => this.releaseScreenWakeLock(), 4000);
    }

    // 3. Audio Tone:
    // By default ('system_default'), we let the device's own native OS notification sound play
    // (via showNotification with silent: false) instead of overriding it with a synthetic chirp.
    const selectedTone = user.messageToneId || 'system_default';

    if (selectedTone === 'system_default') {
      // Only play a gentle in-app fallback if native OS notifications are unavailable or not yet granted
      const hasNativeNotif =
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted';
      if (!hasNativeNotif) {
        this.playSynthesizedMessageTone('soft_chime');
      }
      return;
    }

    const isCustom = selectedTone === 'custom' && Boolean(user.customMessageToneUrl);
    if (isCustom && user.customMessageToneUrl) {
      try {
        const audio = new Audio(user.customMessageToneUrl);
        audio.volume = 1.0;
        audio.preload = 'auto';
        audio.play().catch(() => {
          this.playSynthesizedMessageTone('soft_chime');
        });
      } catch {
        this.playSynthesizedMessageTone('soft_chime');
      }
    } else {
      const tone = selectedTone === 'custom' ? 'soft_chime' : selectedTone;
      this.playSynthesizedMessageTone(tone);
    }
  }

  // --- PREVIEW SOUND IN SETTINGS ---
  playTonePreview(type: 'call' | 'message', toneId: string, customUrl?: string) {
    this.stopPreview();

    if (toneId === 'custom' && customUrl) {
      try {
        const audio = new Audio(customUrl);
        audio.play().catch((err) => console.warn('Preview play error:', err));
        this.previewAudio = audio;
      } catch (e) {
        console.warn('Custom preview error:', e);
      }
      return;
    }

    if (type === 'call') {
      this.playSynthesizedCallTone(toneId);
      return;
    }

    // For 'system_default', trigger an actual OS Notification (silent: false + vibrate)
    // so the user hears the exact notification sound configured on their phone!
    if (toneId === 'system_default') {
      this.triggerMessageVibration();
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const fireOsPreview = async () => {
          let perm = Notification.permission;
          if (perm === 'default') {
            try {
              perm = await Notification.requestPermission();
            } catch {}
          }
          if (perm === 'granted') {
            const opts: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
              body: 'Así sonará y vibrará tu celular con cada mensaje nuevo.',
              icon: '/assets/aistudio/Logo_de_PidgeX_5e3aa7b3.PNG',
              badge: '/assets/aistudio/Logo_de_PidgeX_5e3aa7b3.PNG',
              vibrate: [220, 90, 220],
              silent: false,
              tag: `pidgex_tone_preview_${Date.now()}`,
              renotify: true,
            };
            try {
              if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.ready;
                if (reg?.showNotification) {
                  await reg.showNotification('PidgeX • Sonido del Celular', opts);
                  return;
                }
              }
              new Notification('PidgeX • Sonido del Celular', opts);
              return;
            } catch {}
          }
          this.playSynthesizedMessageTone('soft_chime');
        };
        fireOsPreview().catch(() => {});
      } else {
        this.playSynthesizedMessageTone('soft_chime');
      }
      return;
    }

    this.playSynthesizedMessageTone(toneId);
  }

  stopPreview() {
    if (this.previewAudio) {
      try {
        this.previewAudio.pause();
        this.previewAudio.currentTime = 0;
      } catch {}
      this.previewAudio = null;
    }
  }
}

export const ringtoneManager = new RingtoneAudioManager();
