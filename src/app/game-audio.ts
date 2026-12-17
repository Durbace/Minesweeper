import { Injectable, OnDestroy } from '@angular/core';
type Channel = 'effects' | 'music';
const storageKey = 'novasweep.audio.v1';
@Injectable()
export class GameAudio implements OnDestroy {
  readonly channels = ['effects', 'music'] as const;
  readonly settings = {
    effects: { label: 'Sound effects', enabled: true, volume: 60 },
    music: { label: 'Background music', enabled: true, volume: 25 },
  };
  private ctx?: AudioContext;
  private gains?: Record<Channel, GainNode>;
  private song?: AudioBufferSourceNode;
  private loop?: AudioBuffer;

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      for (const key of this.channels) {
        const value = saved?.[key];
        if (typeof value?.enabled === 'boolean') this.settings[key].enabled = value.enabled;
        if (Number.isInteger(value?.volume) && value.volume >= 0 && value.volume <= 100)
          this.settings[key].volume = value.volume;
      }
    } catch {}
  }
  change(key: Channel, value: number | boolean) {
    if (typeof value === 'boolean') this.settings[key].enabled = value;
    else this.settings[key].volume = value;
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.settings));
    } catch {}
    this.activate();
  }
  activate() {
    if (typeof AudioContext === 'undefined') return;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      this.gains = { effects: this.ctx.createGain(), music: this.ctx.createGain() };
      for (const gain of Object.values(this.gains)) {
        gain.gain.value = 0;
        gain.connect(this.ctx.destination);
      }
    }
    const ctx = this.ctx;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    for (const key of this.channels) {
      const { enabled, volume } = this.settings[key];
      this.gains![key].gain.setTargetAtTime(enabled ? volume / 100 : 0, ctx.currentTime, 0.008);
    }
    if (!this.settings.music.enabled) {
      this.song?.stop();
      this.song = undefined;
    } else if (!this.song) {
      this.loop ??= this.compose(ctx);
      this.song = ctx.createBufferSource();
      this.song.buffer = this.loop;
      this.song.loop = true;
      this.song.connect(this.gains!.music);
      this.song.start();
    }
  }
  // Eight bars at 100 BPM. Render once so the loop stays in time without JS timers.
  private compose(ctx: AudioContext) {
    const beat = 0.6,
      rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.round(32 * beat * rate), rate);
    const samples = buffer.getChannelData(0);
    function pluck(at: number, note: number, length: number, level: number) {
      const start = Math.round(at * beat * rate);
      const omega = (2 * Math.PI * 440 * 2 ** ((note - 69) / 12)) / rate;
      for (let i = 0; i < length * rate; i++) {
        const t = i / rate;
        const envelope = Math.min(1, t / 0.012) * (1 - t / length) ** 3;
        samples[(start + i) % samples.length] +=
          level * envelope * (Math.sin(i * omega) + 0.16 * Math.sin(2 * i * omega));
      }
    }
    const bass = [48, 43, 45, 41, 48, 52, 41, 43];
    const melody = [
      [76, 79, 83, 79, 74],
      [71, 74, 79, 0, 74],
      [72, 76, 81, 79, 76],
      [69, 72, 76, 0, 74],
      [76, 79, 84, 83, 79],
      [71, 76, 79, 0, 76],
      [69, 72, 77, 76, 72],
      [71, 74, 79, 0, 74],
    ];
    melody.forEach((notes, bar) => {
      const base = bar * 4;
      pluck(base, bass[bar], 2, 0.24);
      pluck(base + 2, bass[bar] + 7, 1.3, 0.14);
      notes.forEach((note, i) => {
        if (!note) return;
        const time = base + [0, 0.75, 1.5, 2.5, 3][i];
        pluck(time, note, 1.1, 0.16);
        pluck(time + 0.75, note, 0.85, 0.035);
      });
    });
    return buffer;
  }
  play(sound: 'tap' | 'flag' | 'remove' | 'boom' | 'win') {
    this.activate();
    const ctx = this.ctx;
    if (!ctx || !this.settings.effects.enabled || !this.settings.effects.volume) return;
    const output = this.gains!.effects;
    const now = ctx.currentTime;
    function tone(freq: number, end: number, duration: number, delay = 0) {
      const osc = ctx!.createOscillator(),
        amp = ctx!.createGain(),
        start = now + delay;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(end, start + duration);
      amp.gain.setValueAtTime(0, start);
      amp.gain.linearRampToValueAtTime(0.32, start + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp).connect(output);
      osc.start(start);
      osc.stop(start + duration);
    }
    switch (sound) {
      case 'tap':
        tone(680, 260, 0.11);
        break;
      case 'flag':
        tone(660, 740, 0.14);
        tone(988, 988, 0.22, 0.07);
        break;
      case 'remove':
        tone(740, 370, 0.19);
        break;
      case 'win':
        [523, 659, 784, 1047, 1319].forEach((n, i) => tone(n, n, 0.55, i * 0.11));
        break;
      case 'boom': {
        tone(155, 32, 0.8);
        const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++)
          data[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / data.length);
        const source = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter();
        filter.frequency.setValueAtTime(5500, now);
        filter.frequency.exponentialRampToValueAtTime(120, now + 0.65);
        source.buffer = noise;
        source.connect(filter).connect(output);
        source.start();
      }
    }
  }
  ngOnDestroy() {
    void this.ctx?.close();
  }
}
