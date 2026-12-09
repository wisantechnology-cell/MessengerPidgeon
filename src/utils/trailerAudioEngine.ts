export type TrailerSfxType =
  | 'mouseClick'
  | 'keyTick'
  | 'navTab'
  | 'msgSend'
  | 'msgReceive'
  | 'stickerClip'
  | 'callRing'
  | 'callPickup'
  | 'callHangup'
  | 'gameMove'
  | 'gameWin'
  | 'toggleSwitch'
  | 'successChime'
  | 'scrollTick';

/**
 * Web Audio sound-effects synthesizer for the 1:30 PidgeX screen-recording trailer.
 * Routes every sound to BOTH live speakers (respecting mute state) and a dedicated
 * MediaStreamAudioDestinationNode so MediaRecorder captures synchronized audio into
 * the downloaded video file even if speakers are muted.
 */
export class TrailerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private speakerGain: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private keepAliveOsc: OscillatorNode | null = null;
  private keepAliveGain: GainNode | null = null;
  private muted = false;

  public ensureInitialized(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.85;

      const speaker = ctx.createGain();
      speaker.gain.value = this.muted ? 0 : 1;

      const dest = ctx.createMediaStreamDestination();

      master.connect(speaker);
      speaker.connect(ctx.destination);
      master.connect(dest);

      // Ultra-quiet silent carrier keeps MediaRecorder audio frames strictly time-locked
      // across quiet moments so exported 1:30 video never drifts out of sync.
      const osc = ctx.createOscillator();
      const kaGain = ctx.createGain();
      osc.frequency.value = 40;
      kaGain.gain.value = 0.00005;
      osc.connect(kaGain);
      kaGain.connect(dest);
      osc.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.speakerGain = speaker;
      this.recordDest = dest;
      this.keepAliveOsc = osc;
      this.keepAliveGain = kaGain;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.speakerGain && this.ctx) {
      this.speakerGain.gain.setTargetAtTime(mute ? 0 : 1, this.ctx.currentTime, 0.015);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getRecordingStream(): MediaStream | null {
    this.ensureInitialized();
    return this.recordDest ? this.recordDest.stream : null;
  }

  public play(type: TrailerSfxType): void {
    const ctx = this.ensureInitialized();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    switch (type) {
      case 'mouseClick':
        this.playMouseClick(ctx, this.masterGain, now);
        break;
      case 'keyTick':
        this.playKeyTick(ctx, this.masterGain, now);
        break;
      case 'navTab':
        this.playNavTab(ctx, this.masterGain, now);
        break;
      case 'msgSend':
        this.playMsgSend(ctx, this.masterGain, now);
        break;
      case 'msgReceive':
        this.playMsgReceive(ctx, this.masterGain, now);
        break;
      case 'stickerClip':
        this.playStickerClip(ctx, this.masterGain, now);
        break;
      case 'callRing':
        this.playCallRing(ctx, this.masterGain, now);
        break;
      case 'callPickup':
        this.playCallPickup(ctx, this.masterGain, now);
        break;
      case 'callHangup':
        this.playCallHangup(ctx, this.masterGain, now);
        break;
      case 'gameMove':
        this.playGameMove(ctx, this.masterGain, now);
        break;
      case 'gameWin':
        this.playGameWin(ctx, this.masterGain, now);
        break;
      case 'toggleSwitch':
        this.playToggleSwitch(ctx, this.masterGain, now);
        break;
      case 'successChime':
        this.playSuccessChime(ctx, this.masterGain, now);
        break;
      case 'scrollTick':
        this.playScrollTick(ctx, this.masterGain, now);
        break;
    }
  }

  private createNoiseBurst(
    ctx: AudioContext,
    durationSec: number
  ): AudioBufferSourceNode {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.28));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    return src;
  }

  // Authentic physical mouse switch click (subtle, crisp, real)
  private playMouseClick(ctx: AudioContext, out: AudioNode, t: number): void {
    const noise = this.createNoiseBurst(ctx, 0.022);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, t);
    filter.Q.setValueAtTime(1.6, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(t);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.015);
    oscGain.gain.setValueAtTime(0.14, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.016);
    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start(t);
    osc.stop(t + 0.018);
  }

  private playKeyTick(ctx: AudioContext, out: AudioNode, t: number): void {
    const noise = this.createNoiseBurst(ctx, 0.014);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750 + Math.random() * 320, t);
    filter.Q.setValueAtTime(2.0, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.013);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(t);
  }

  private playNavTab(ctx: AudioContext, out: AudioNode, t: number): void {
    this.playMouseClick(ctx, out, t);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t + 0.01);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.075);
    gain.gain.setValueAtTime(0.09, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t + 0.01);
    osc.stop(t + 0.09);
  }

  private playMsgSend(ctx: AudioContext, out: AudioNode, t: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(860, t + 0.085);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  private playMsgReceive(ctx: AudioContext, out: AudioNode, t: number): void {
    const notes = [659.25, 880]; // E5 -> A5
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.17, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  // Playful short audio sticker clip (~1.3s)
  private playStickerClip(ctx: AudioContext, out: AudioNode, t: number): void {
    const melody = [
      { f: 523.25, d: 0.12, at: 0.0 },
      { f: 659.25, d: 0.12, at: 0.13 },
      { f: 783.99, d: 0.14, at: 0.26 },
      { f: 1046.5, d: 0.22, at: 0.42 },
      { f: 880.0, d: 0.12, at: 0.68 },
      { f: 1046.5, d: 0.34, at: 0.82 },
    ];
    for (const note of melody) {
      const start = t + note.at;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.d);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + note.d + 0.02);
    }
  }

  // Authentic smartphone ringtone + subtle low vibration buzz
  private playCallRing(ctx: AudioContext, out: AudioNode, t: number): void {
    const notes = [784, 988, 1175, 988, 784, 988];
    notes.forEach((freq, i) => {
      const start = t + i * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.115);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.125);
    });

    // Subtle phone vibration hum
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.type = 'sawtooth';
    vib.frequency.setValueAtTime(118, t);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, t);
    vibGain.gain.setValueAtTime(0.055, t);
    vibGain.gain.setValueAtTime(0.001, t + 0.32);
    vibGain.gain.setValueAtTime(0.055, t + 0.44);
    vibGain.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
    vib.connect(lp);
    lp.connect(vibGain);
    vibGain.connect(out);
    vib.start(t);
    vib.stop(t + 0.8);
  }

  private playCallPickup(ctx: AudioContext, out: AudioNode, t: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, t);
    osc.frequency.setValueAtTime(880, t + 0.065);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  private playCallHangup(ctx: AudioContext, out: AudioNode, t: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(340, t + 0.085);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  private playGameMove(ctx: AudioContext, out: AudioNode, t: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.06);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  private playGameWin(ctx: AudioContext, out: AudioNode, t: number): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const s = t + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, s);
      gain.gain.setValueAtTime(0.16, s);
      gain.gain.exponentialRampToValueAtTime(0.001, s + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(s);
      osc.stop(s + 0.3);
    });
  }

  private playToggleSwitch(ctx: AudioContext, out: AudioNode, t: number): void {
    this.playMouseClick(ctx, out, t);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, t + 0.01);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.055);
    gain.gain.setValueAtTime(0.1, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t + 0.01);
    osc.stop(t + 0.075);
  }

  private playSuccessChime(ctx: AudioContext, out: AudioNode, t: number): void {
    const freqs = [587.33, 880, 1174.66];
    freqs.forEach((f, i) => {
      const s = t + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, s);
      gain.gain.setValueAtTime(0.14, s);
      gain.gain.exponentialRampToValueAtTime(0.001, s + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(s);
      osc.stop(s + 0.24);
    });
  }

  private playScrollTick(ctx: AudioContext, out: AudioNode, t: number): void {
    const noise = this.createNoiseBurst(ctx, 0.012);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(t);
  }

  public dispose(): void {
    try {
      this.keepAliveOsc?.stop();
    } catch {
      // ignore
    }
    try {
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
    this.speakerGain = null;
    this.recordDest = null;
    this.keepAliveOsc = null;
    this.keepAliveGain = null;
  }
}
