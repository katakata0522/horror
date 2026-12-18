import type { MusicTrackId, ScareIntensity, ScareVariant } from '../types/horror';
import {
  clampVolume,
  getNextNoteStep,
  getTrackMeta,
  midiToFrequency,
} from './musicPatterns';

class HorrorSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.75;
  private currentTrack: MusicTrackId = 'musicbox';
  private bgmPlaying = false;

  // Active BGM nodes & timers
  private bgmGain: GainNode | null = null;
  private bgmNodes: AudioNode[] = [];
  private bgmStepTimer: number | null = null;
  private bgmStepIndex = 0;
  private bgmDucked = false;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (
      !this.ctx &&
      typeof navigator !== 'undefined' &&
      'userActivation' in navigator &&
      navigator.userActivation &&
      !navigator.userActivation.hasBeenActive
    ) {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.masterGain ?? ctx.destination;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopMusic();
      this.stopSpeech();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(nextVolume: number): void {
    this.volume = clampVolume(nextVolume);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getTrack(): MusicTrackId {
    return this.currentTrack;
  }

  public isMusicPlaying(): boolean {
    return this.bgmPlaying;
  }

  public setTrack(track: MusicTrackId, startIfEnabled = true): void {
    const wasPlaying = this.bgmPlaying;
    this.currentTrack = track;
    if (track === 'silent' || !this.enabled) {
      this.stopMusic();
      return;
    }
    if (wasPlaying || startIfEnabled) {
      this.stopMusic();
      this.startMusic(track);
    }
  }

  public setBgmDucking(ducked: boolean): void {
    this.bgmDucked = ducked;
    if (this.bgmGain && this.ctx && this.bgmPlaying) {
      const target = ducked ? 0.055 : 0.28;
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.28);
    }
  }

  public startMusic(track: MusicTrackId = this.currentTrack): void {
    this.currentTrack = track;
    if (!this.enabled || track === 'silent') {
      this.stopMusic();
      return;
    }
    if (this.bgmPlaying) {
      this.stopMusic();
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const bgmGain = ctx.createGain();
    const targetGain = this.bgmDucked ? 0.055 : 0.28;
    bgmGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    bgmGain.gain.exponentialRampToValueAtTime(targetGain, ctx.currentTime + 1.4);
    bgmGain.connect(this.getOutputNode(ctx));
    this.bgmGain = bgmGain;
    this.bgmStepIndex = 0;
    this.bgmPlaying = true;

    if (track === 'corridor') {
      this.buildCorridorDrone(ctx, bgmGain);
    } else if (track === 'rain') {
      this.buildRainBed(ctx, bgmGain);
      this.scheduleMelodicTrack(ctx, bgmGain, 'rain');
    } else if (track === 'musicbox') {
      this.buildSubtleBed(ctx, bgmGain);
      this.scheduleMelodicTrack(ctx, bgmGain, 'musicbox');
    }
  }

  public stopMusic(): void {
    if (this.bgmStepTimer !== null) {
      window.clearInterval(this.bgmStepTimer);
      this.bgmStepTimer = null;
    }
    const nodes = this.bgmNodes;
    const gain = this.bgmGain;
    this.bgmNodes = [];
    this.bgmGain = null;
    this.bgmPlaying = false;

    try {
      if (gain && this.ctx) {
        gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
      window.setTimeout(() => {
        nodes.forEach((node) => {
          try {
            if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
              (node as AudioScheduledSourceNode).stop();
            }
            node.disconnect();
          } catch {
            // ignore already stopped node
          }
        });
        try {
          gain?.disconnect();
        } catch {
          // ignore
        }
      }, 240);
    } catch {
      // ignore teardown errors
    }
  }

  private buildSubtleBed(ctx: AudioContext, destination: AudioNode): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 55;
    filter.type = 'lowpass';
    filter.frequency.value = 110;
    gain.gain.value = 0.08;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    osc.start();
    this.bgmNodes.push(osc, filter, gain);
  }

  private buildCorridorDrone(ctx: AudioContext, destination: AudioNode): void {
    const freqs = [48, 50.8, 96, 118.5];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = idx === 3 ? 'sawtooth' : idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = idx === 3 ? 170 : 140;
      gain.gain.value = idx === 3 ? 0.035 : 0.09;

      // Slow ominous breath LFO on upper string pad
      if (idx === 3) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.11;
        lfoGain.gain.value = 55;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        this.bgmNodes.push(lfo, lfoGain);
      }

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      osc.start();
      this.bgmNodes.push(osc, filter, gain);
    });
  }

  private buildRainBed(ctx: AudioContext, destination: AudioNode): void {
    const seconds = 3;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.65;

    const gain = ctx.createGain();
    gain.gain.value = 0.18;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    noise.start();
    this.bgmNodes.push(noise, filter, gain);
  }

  private scheduleMelodicTrack(
    ctx: AudioContext,
    destination: AudioNode,
    track: 'musicbox' | 'rain'
  ): void {
    const meta = getTrackMeta(track);
    const playStep = () => {
      if (!this.bgmPlaying || !this.enabled || !this.ctx) return;
      const { midi, detuneCents } = getNextNoteStep(track, this.bgmStepIndex);
      this.bgmStepIndex += 1;
      if (midi === null) return;

      const freq = midiToFrequency(midi, detuneCents);
      if (track === 'musicbox') {
        this.triggerMusicBoxNote(ctx, destination, freq);
      } else {
        this.triggerLonelyPianoNote(ctx, destination, freq);
      }
    };

    playStep();
    this.bgmStepTimer = window.setInterval(playStep, meta.tempoMs);
  }

  private triggerMusicBoxNote(
    ctx: AudioContext,
    destination: AudioNode,
    freq: number
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    // Subtle haunted pitch sag as note decays
    osc.frequency.exponentialRampToValueAtTime(freq * 0.994, now + 1.5);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.005, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.028, now + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(destination);
    overtoneGain.connect(destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.7);
    overtone.stop(now + 0.6);
  }

  private triggerLonelyPianoNote(
    ctx: AudioContext,
    destination: AudioNode,
    freq: number
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 2.4);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    osc.start(now);
    osc.stop(now + 2.6);
  }

  /**
   * Dry, physical mechanical film-shutter / relay click + dull wooden thud.
   * Replaces playful pitch-sweep blips with weighty analog dread.
   */
  public playCameraClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Short 16ms mechanical noise snap (no cartoon pitch bend)
    const sampleCount = Math.floor(ctx.sampleRate * 0.022);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.exp(-i / (sampleCount * 0.22));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const snap = ctx.createBufferSource();
    snap.buffer = buffer;

    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.value = 1850;
    snapFilter.Q.value = 1.6;

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.11, now);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    snap.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(this.getOutputNode(ctx));
    snap.start(now);

    // 2. Dry low mechanical housing thud (72 Hz)
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(82, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.045);
    thudGain.gain.setValueAtTime(0.085, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    thud.connect(thudGain);
    thudGain.connect(this.getOutputNode(ctx));
    thud.start(now);
    thud.stop(now + 0.055);
  }

  /**
   * Cold, unsettling retro-OS error thud (dissonant low-mid minor second + sub impact).
   * Evokes frozen 2000s Windows / Red Room popup dread instead of a cheerful chime.
   */
  public playPopupChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [138.59, 146.83].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      gain.gain.setValueAtTime(0.095, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + 0.26);
    });

    // Subtle metallic click onset
    this.playStaticBurst(0.03, 0.045);
  }

  /**
   * Three muffled, hollow knocks as if someone is rapping on a wooden door or window glass.
   */
  public playEerieKnock(count = 3): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (let k = 0; k < count; k++) {
      const t = now + k * 0.34;
      const sampleCount = Math.floor(ctx.sampleRate * 0.085);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.16));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 195 + k * 14;
      filter.Q.value = 5.5;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      src.start(t);
    }
  }

  /**
   * Harsh analog VHS tracking tear + faint CRT flyback whine.
   */
  public playAnalogGlitchTear(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playStaticBurst(0.14, 0.11);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(3100, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.11);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /**
   * Cold mechanical keyboard clack for ghost auto-typing in the cursed 2004 BBS.
   */
  public playKeyGhostTap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sampleCount = Math.floor(ctx.sampleRate * 0.015);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.2));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2200 + Math.random() * 600;
    filter.Q.value = 2.0;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
  }

  /**
   * Realistic dark-room smartphone vibration on a wooden tabletop (double low pulse + subtle rattle).
   */
  public playPhoneVibrate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.34].forEach((offset) => {
      const dur = 0.22;
      const t0 = now + offset;

      // Low motor fundamental + 2nd harmonic
      [68, 136].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, t0);

        filter.type = 'lowpass';
        filter.frequency.value = idx === 0 ? 180 : 320;

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.065, t0 + 0.018);
        gain.gain.setValueAtTime(idx === 0 ? 0.13 : 0.06, t0 + dur - 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutputNode(ctx));
        osc.start(t0);
        osc.stop(t0 + dur + 0.01);
      });

      // Subtle tabletop contact rattle
      const sampleCount = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const pulse = Math.sin((i / ctx.sampleRate) * Math.PI * 2 * 44) * 0.5 + 0.5;
        data[i] = (Math.random() * 2 - 1) * pulse * 0.45;
      }
      const rattle = ctx.createBufferSource();
      rattle.buffer = buffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 340;
      bp.Q.value = 2.4;

      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(0.05, t0);
      rGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      rattle.connect(bp);
      bp.connect(rGain);
      rGain.connect(this.getOutputNode(ctx));
      rattle.start(t0);
    });
  }

  public playPhoneRing(): void {
    this.playPhoneVibrate();
  }

  public playStaticBurst(durationSec = 0.28, volume = 0.09): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.8));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    noise.start();
  }

  public playWhisperSweep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const durationSec = 0.9;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.7;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + durationSec * 0.6);
    filter.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + durationSec);
    filter.Q.value = 4.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085, ctx.currentTime);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    source.start();
  }

  public playHeartbeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.22].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.16);
      gain.gain.setValueAtTime(idx === 0 ? 0.21 : 0.15, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(now + offset);
      osc.stop(now + offset + 0.19);
    });
  }

  public stopSpeech(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore speech synthesis cancellation errors
    }
  }

  /**
   * Atmospheric vocal-bed audio cue (breath / telephone line hum / shortwave carrier)
   * Intentionally avoids mechanical OS SpeechSynthesis TTS so dread stays uncanny and natural.
   */
  public speakEerie(
    _text: string,
    mode: 'whisper' | 'number-station' | 'phone' | 'red-room' = 'phone',
    intensity: ScareIntensity = 'normal'
  ): void {
    if (!this.enabled || intensity === 'mild') return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (mode === 'whisper' || mode === 'phone') {
      // Soft close-mic breath + faint phone receiver crackle
      this.playWhisperSweep();
      if (mode === 'phone') {
        this.playStaticBurst(0.18, 0.045);
      }
      return;
    }

    if (mode === 'number-station') {
      // Cold shortwave telemetry double-beep + static whisper
      this.playStaticBurst(0.24, 0.06);
      [697, 659].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        filter.type = 'bandpass';
        filter.frequency.value = 880;
        filter.Q.value = 4;
        const t = now + idx * 0.24;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.045, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutputNode(ctx));
        osc.start(t);
        osc.stop(t + 0.2);
      });
      return;
    }

    // red-room: low ominous room-tone swell
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(74, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.55);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.62);
  }

  public playClimaxSting(
    variant: ScareVariant = 'apparition',
    intensity: ScareIntensity = 'normal'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (intensity === 'mild') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.9);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + 1.0);
      return;
    }

    const volScale = intensity === 'intense' ? 1.32 : 0.96;

    if (variant === 'mirror-crack') {
      // Realistic multi-layer glass fracture: sharp impact crack + brittle high-band shard bursts + deep sub impact
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(96, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      subGain.gain.setValueAtTime(0.22 * volScale, now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
      sub.connect(subGain);
      subGain.connect(this.getOutputNode(ctx));
      sub.start(now);
      sub.stop(now + 0.48);

      [0, 0.032, 0.074, 0.145].forEach((offset, idx) => {
        const dur = idx === 0 ? 0.14 : 0.095;
        const sampleCount = Math.floor(ctx.sampleRate * dur);
        const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          const decay = Math.exp(-i / (sampleCount * (idx === 0 ? 0.2 : 0.28)));
          data[i] = (Math.random() * 2 - 1) * decay;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2800 + idx * 750;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime((idx === 0 ? 0.24 : 0.13) * volScale, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

        src.connect(hp);
        hp.connect(gain);
        gain.connect(this.getOutputNode(ctx));
        src.start(now + offset);
      });
      return;
    }

    if (variant === 'station-fog') {
      this.playStaticBurst(0.42, 0.1 * volScale);
      [92.5, 110, 185].forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 1.15);
        filter.type = 'lowpass';
        filter.frequency.value = 620;
        gain.gain.setValueAtTime(0.085 * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutputNode(ctx));
        osc.start(now);
        osc.stop(now + 1.25);
      });
      return;
    }

    if (variant === 'bsod-corrupt' || variant === 'cctv-breach' || variant === 'radio-signal') {
      // Analog signal rupture: harsh white-noise tear + deep sub-bass drop + CRT flyback whine (zero retro-game arpeggio)
      this.playStaticBurst(0.62, 0.21 * volScale);

      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(72, now);
      sub.frequency.exponentialRampToValueAtTime(26, now + 0.72);
      subGain.gain.setValueAtTime(0.24 * volScale, now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.76);
      sub.connect(subGain);
      subGain.connect(this.getOutputNode(ctx));
      sub.start(now);
      sub.stop(now + 0.78);

      // Subtle unstable 60Hz mains hum + distant high CRT carrier
      [60, 120, 2950].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = idx === 2 ? 'sine' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(idx === 2 ? 1850 : freq * 0.82, now + 0.62);
        filter.type = idx === 2 ? 'bandpass' : 'lowpass';
        filter.frequency.value = idx === 2 ? 2200 : 280;
        gain.gain.setValueAtTime((idx === 2 ? 0.028 : 0.08) * volScale, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutputNode(ctx));
        osc.start(now);
        osc.stop(now + 0.68);
      });
      return;
    }

    // Dissonant J-horror bowed-metal screech + deep sub drop (apparition, fusuma-eyes, red-room, call-whisper)
    this.playStaticBurst(0.62, 0.16 * volScale);

    // Visceral sub-bass chest drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(78, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.72);
    subGain.gain.setValueAtTime(0.24 * volScale, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    sub.connect(subGain);
    subGain.connect(this.getOutputNode(ctx));
    sub.start(now);
    sub.stop(now + 0.8);

    const chord =
      variant === 'red-room'
        ? [110, 116.54, 466.16, 493.88, 932.33]
        : [138.59, 146.83, 622.25, 659.25, 1244.5];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (i < 2 ? 0.52 : 1.11), now + 0.68);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(i >= 3 ? 2400 : 1200, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + 0.78);
      filter.Q.value = i >= 3 ? 3.5 : 1.2;

      gain.gain.setValueAtTime(0.072 * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.start(now);
      osc.stop(now + 0.85);
    });
  }
}

export const soundEngine = new HorrorSoundEngine();
