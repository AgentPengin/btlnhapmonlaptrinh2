import type { GameEvent } from '../core/events.ts';

/** Procedural Web Audio SFX: glass on steel, clacks, keng, thuds. No assets. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private passStreak = 0;
  muted = false;

  /** Must be called from a user gesture at least once. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  private tone(
    freq: number, duration: number, type: OscillatorType, volume: number,
    sweepTo?: number, delay = 0,
  ): void {
    if (!this.ctx || !this.master || this.muted) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (sweepTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, sweepTo), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, volume: number, sweepTo?: number, delay = 0): void {
    if (!this.ctx || !this.master || this.muted) return;
    const start = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(filterFreq, start);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, start + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(start);
  }

  spinStart(): void {
    this.passStreak = 0;
    this.noise(0.55, 3200, 0.16, 900); // bottle squeaking across steel
    this.tone(220, 0.4, 'sine', 0.05, 90);
  }

  pass(): void {
    this.passStreak += 1;
    const pitch = 520 + this.passStreak * 70;
    this.tone(pitch, 0.07, 'triangle', 0.12);
    this.noise(0.05, 2600, 0.05);
  }

  land(bounceIndex: number): void {
    const pitch = 340 + bounceIndex * 90;
    this.tone(pitch, 0.16, 'sine', 0.28, pitch * 0.55); // glass clack
    this.noise(0.09, 1800, 0.14);
    this.tone(pitch * 2.7, 0.22, 'sine', 0.07);
  }

  sweetSpot(): void {
    // "1-2-3 ZO!" glass keng arpeggio
    [880, 1108, 1318, 1760].forEach((freq, i) => {
      this.tone(freq, 0.34, 'sine', 0.16, undefined, i * 0.055);
      this.tone(freq * 2.76, 0.2, 'sine', 0.045, undefined, i * 0.055);
    });
    this.noise(0.18, 4200, 0.06, 6000, 0.16);
  }

  bounce(): void {
    this.tone(300, 0.18, 'sine', 0.16, 620);
  }

  reverse(): void {
    this.noise(0.28, 700, 0.14, 3400);
    this.tone(480, 0.24, 'triangle', 0.12, 960);
  }

  blackout(): void {
    this.tone(120, 0.5, 'sine', 0.42, 42); // body thud
    this.noise(0.42, 3600, 0.2, 700, 0.04); // broken cup
    this.tone(1560, 0.3, 'sine', 0.05, 900, 0.06);
  }

  saved(): void {
    this.tone(660, 0.18, 'triangle', 0.16);
    this.tone(990, 0.26, 'triangle', 0.16, undefined, 0.09);
  }

  banked(spinScore: number): void {
    const notes = spinScore >= 3000 ? 5 : spinScore >= 1000 ? 4 : 3;
    for (let i = 0; i < notes; i += 1) {
      this.tone(740 * Math.pow(1.335, i), 0.2, 'triangle', 0.13, undefined, i * 0.07);
    }
  }

  lost(): void {
    this.tone(392, 0.3, 'triangle', 0.16, 370);
    this.tone(311, 0.42, 'triangle', 0.16, 294, 0.16);
  }

  buy(): void {
    this.tone(1180, 0.1, 'square', 0.05);
    this.tone(1560, 0.16, 'square', 0.05, undefined, 0.06);
    this.noise(0.08, 5000, 0.05);
  }

  clear(): void {
    [523, 659, 784, 1046].forEach((freq, i) => {
      this.tone(freq, 0.4, 'triangle', 0.17, undefined, i * 0.11);
    });
  }

  fail(): void {
    [440, 415, 349, 262].forEach((freq, i) => {
      this.tone(freq, 0.42, 'triangle', 0.15, undefined, i * 0.16);
    });
  }

  /** Map one replayed game event to its sound. */
  playEvent(event: GameEvent): void {
    switch (event.type) {
      case 'BOTTLE_SPIN_START': this.spinStart(); break;
      case 'SEAT_PASS': this.pass(); break;
      case 'SEAT_LAND': this.land(event.bounceIndex); break;
      case 'SWEET_SPOT_HIT': this.sweetSpot(); break;
      case 'BOTTLE_BOUNCE': this.bounce(); break;
      case 'BOTTLE_REVERSE': this.reverse(); break;
      case 'BLACKOUT': this.blackout(); break;
      case 'BLACKOUT_SAVED': this.saved(); break;
      case 'SCORE_BANKED': this.banked(event.spinScore); break;
      case 'SCORE_LOST': this.lost(); break;
      case 'STAGE_CLEAR': this.clear(); break;
      case 'STAGE_FAIL': this.fail(); break;
      default: break;
    }
  }
}
