import { Injectable, signal } from '@angular/core';
const emptyStats = () => ({ played: 0, won: 0, streak: 0, best: [] as (number | null)[] });
const storageKey = 'novasweep.stats.v2';

@Injectable()
export class Statistics {
  private readonly data = signal(emptyStats());
  readonly stats = this.data.asReadonly();
  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (Array.isArray(saved?.best)) this.data.set(saved);
    } catch {}
  }
  get rate() {
    return this.stats().played ? Math.round((this.stats().won * 100) / this.stats().played) : 0;
  }
  pad(n: number) {
    return String(n).padStart(3, '0');
  }
  best(i: number) {
    const n = this.stats().best[i];
    return n == null ? '--' : this.pad(n) + 's';
  }
  private save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.stats()));
    } catch {}
  }
  resetStats() {
    this.data.set(emptyStats());
    this.save();
  }

  record(level: number, seconds: number, won: boolean) {
    const current = this.stats();
    const best = [...current.best];
    const previous = best[level];
    const record = won && (previous == null || seconds < previous);
    if (record) best[level] = seconds;
    this.data.set({
      played: current.played + 1,
      won: current.won + Number(won),
      streak: won ? current.streak + 1 : 0,
      best,
    });
    this.save();
    return record;
  }
}
