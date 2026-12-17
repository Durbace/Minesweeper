import { Injectable, inject, signal, OnDestroy } from '@angular/core';
import { GameAudio } from '../game-audio';
import { Statistics } from './statistics';
export interface Cell {
  index: number;
  mine: boolean;
  open: boolean;
  flag: boolean;
  count: number;
}
const presets = [
  { name: 'Beginner', rows: 9, cols: 9, mines: 10 },
  { name: 'Intermediate', rows: 16, cols: 16, mines: 40 },
  { name: 'Expert', rows: 16, cols: 30, mines: 99 },
];

@Injectable()
export class GameSession implements OnDestroy {
  private readonly audio = inject(GameAudio);
  private readonly statistics = inject(Statistics);
  readonly levels = presets;
  private readonly difficulty = signal(0);
  get level() {
    return this.difficulty();
  }
  get config() {
    return presets[this.level];
  }
  get safeTiles() {
    return this.cells.length - this.config.mines;
  }
  get clockTime() {
    const s = this.seconds();
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  get columns() {
    return 'repeat(' + this.config.cols + ', var(--tile))';
  }
  cells: Cell[] = [];
  flags = 0;
  remaining = 0;
  flagMode = false;
  safe = true;
  chord = signal(true);

  hit?: Cell;
  get lost() {
    return !!this.hit;
  }
  get finished() {
    return this.lost || this.remaining === 0;
  }
  overlay = false;
  result = '';

  seconds = signal(0);
  private timer?: number;

  constructor() {
    this.restart();
  }
  ngOnDestroy() {
    window.clearInterval(this.timer);
  }
  restart(level = this.level) {
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.difficulty.set(level);
    this.seconds.set(0);
    this.flags = 0;
    this.hit = undefined;
    this.overlay = false;
    this.flagMode = false;
    const { rows, cols, mines } = this.config;
    this.remaining = rows * cols - mines;
    this.cells = Array.from({ length: rows * cols }, (_, index) => ({
      index,
      mine: false,
      open: false,
      flag: false,
      count: 0,
    }));
  }

  private neighbors(c: Cell) {
    const { cols } = this.config;
    const result: Cell[] = [];
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++) {
        const col = (c.index % cols) + x;
        const other = this.cells[c.index + y * cols + x];
        if (col >= 0 && col < cols && other && other !== c) result.push(other);
      }
    return result;
  }
  private start(first: Cell) {
    const excluded = new Set(this.safe ? this.neighbors(first) : []);
    excluded.add(first);
    const pool = this.cells.filter((c) => !excluded.has(c));
    for (let i = 0; i < this.config.mines; i++) {
      const [mine] = pool.splice(Math.floor(Math.random() * pool.length), 1);
      mine.mine = true;
      for (const n of this.neighbors(mine)) n.count++;
    }
    const start = Date.now();
    this.timer = window.setInterval(
      () => this.seconds.set(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
  }

  mark(c: Cell) {
    if (this.finished || c.open || (!c.flag && this.flags === this.config.mines)) return;
    c.flag = !c.flag;
    this.audio.play(c.flag ? 'flag' : 'remove');
    this.flags += c.flag ? 1 : -1;
  }
  sweep(c: Cell) {
    if (this.finished || c.flag) return;
    let queue = [c];
    if (c.open) {
      if (!this.chord() || !c.count) return;
      queue = this.neighbors(c);
      if (queue.filter((n) => n.flag).length !== c.count) return;
    }
    if (this.timer === undefined) this.start(c);
    while (queue.length) {
      const next = queue.pop()!;
      if (next.open || next.flag) continue;
      next.open = true;
      if (next.mine) {
        this.hit = next;
        break;
      }
      this.remaining--;
      if (!next.count) queue.push(...this.neighbors(next));
    }
    if (this.finished) this.finish();
    else this.audio.play('tap');
  }
  private finish() {
    window.clearInterval(this.timer);
    this.audio.play(this.lost ? 'boom' : 'win');
    const record = this.statistics.record(this.level, this.seconds(), !this.lost);
    for (const c of this.cells)
      if (c.mine) {
        c.open = this.lost;
        c.flag = !this.lost;
      }
    if (this.lost) {
      this.result = 'Try another field or inspect the board.';
    } else {
      this.flags = this.config.mines;

      this.result =
        'Completed in ' +
        this.statistics.pad(this.seconds()) +
        's' +
        (record ? ' — New Personal Best!' : '.');
    }

    this.overlay = true;
  }
}
