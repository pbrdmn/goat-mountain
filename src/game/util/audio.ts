/**
 * A tiny WebAudio synth so the game ships with zero audio assets.
 * Sounds are generated on demand and must be unlocked by a user gesture.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private started = false;
  private _enabled = true;

  get enabled(): boolean {
    return this._enabled;
  }

  unlock(): void {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;

      try {
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this._enabled ? 0.85 : 0;
        this.master.connect(this.ctx.destination);
        this.noiseBuffer = this.makeNoise();
        this.startAmbient();
      } catch {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setEnabled(value: boolean): void {
    this._enabled = value;
    if (!this.ctx || !this.master) return;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(value ? 0.85 : 0, this.ctx.currentTime + 0.15);
  }

  setAmbient(level: number): void {
    if (!this.ctx || !this.ambientGain) return;
    const t = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(t);
    this.ambientGain.gain.linearRampToValueAtTime(level, t + 1.2);
  }

  launch(power: number): void {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    // Whoosh: filtered noise sweeping upward.
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.2;
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1500 + power * 1400, now + 0.22);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.16 * (0.5 + power), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      src.connect(filter).connect(gain).connect(this.master!);
      src.start(now);
      src.stop(now + 0.3);
    }

    this.tone(180 + power * 90, 0.16, 'sine', 0.05, 90);
  }

  land(): void {
    if (!this.ready()) return;
    this.tone(150, 0.14, 'sine', 0.14, 58);
    this.noiseBurst(0.06, 900, 0.05);
  }

  perfect(): void {
    if (!this.ready()) return;
    this.tone(987.77, 0.16, 'sine', 0.09);
    this.tone(1318.51, 0.22, 'sine', 0.07, 1318.51);
    this.timeout(() => this.tone(1975.53, 0.18, 'sine', 0.04), 60);
  }

  hurt(): void {
    if (!this.ready()) return;
    this.tone(120, 0.3, 'sawtooth', 0.13, 48);
    this.noiseBurst(0.18, 400, 0.08);
    this.timeout(() => this.tone(70, 0.25, 'sine', 0.08, 40), 50);
  }

  camp(): void {
    if (!this.ready()) return;
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((n, i) => this.timeout(() => this.tone(n, 0.5, 'sine', 0.06), i * 90));
  }

  click(): void {
    if (!this.ready()) return;
    this.tone(640, 0.05, 'square', 0.025, 760);
  }

  crumble(): void {
    if (!this.ready()) return;
    this.noiseBurst(0.22, 260, 0.09);
    this.tone(90, 0.18, 'sawtooth', 0.05, 45);
  }

  cage(): void {
    if (!this.ready()) return;
    this.tone(1400, 0.05, 'square', 0.03, 900);
    this.timeout(() => this.noiseBurst(0.16, 1800, 0.09), 30);
    this.timeout(() => this.tone(220, 0.22, 'triangle', 0.09, 110), 70);
    this.timeout(() => this.tone(1800, 0.12, 'square', 0.025, 1200), 120);
  }

  bleat(): void {
    if (!this.ready()) return;
    this.tone(520, 0.14, 'sawtooth', 0.035, 430);
    this.timeout(() => this.tone(450, 0.16, 'sawtooth', 0.03, 360), 80);
  }

  private ready(): boolean {
    if (!this.ctx || !this.master || !this._enabled) return false;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
    slideTo?: number
  ): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainValue, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, cutoff: number, gainValue: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private startAmbient(): void {
    if (this.started || !this.ctx || !this.master || !this.noiseBuffer) return;
    this.started = true;
    const ctx = this.ctx;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain).connect(filter.frequency);

    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();

    this.ambientGain = gain;
    this.ambientFilter = filter;
  }

  private makeNoise(): AudioBuffer {
    const ctx = this.ctx!;
    const seconds = 2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      // A little low-pass smoothing makes nicer wind.
      last = last * 0.96 + white * 0.04;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  private timeout(fn: () => void, ms: number): void {
    if (!this.ctx) return;
    window.setTimeout(fn, ms);
  }
}

export const sfx = new SoundEngine();
