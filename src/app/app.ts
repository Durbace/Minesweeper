import { GameAudio } from './game-audio';
import { Component, signal, OnDestroy } from '@angular/core';

interface Cell {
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
const emptyStats = () => ({ played: 0, won: 0, streak: 0, best: [] as number[] });
const storageKey = 'novasweep.stats.v2';

@Component({ selector: 'app-root', styleUrl: './app.css', templateUrl: './app.html' })
export class App implements OnDestroy {
  readonly audio = new GameAudio();
  home = true;
  demo: { flagged: boolean; mine: boolean; count: number }[] = [];
  hiddenDemo = new Set<number>();
  demoStatus = '';
  resetDemo() {
    const previous = this.demo.findIndex((tile) => tile.mine && !tile.flagged);
    const pool = Array.from({ length: 20 }, (_, i) => i);
    const draw = (items: number[]) => items.splice(Math.floor(Math.random() * items.length), 1)[0];
    const mine = draw(pool.filter((i) => i !== previous));
    const near = (a: number, b: number) =>
      a !== b &&
      Math.abs((a % 5) - (b % 5)) <= 1 &&
      Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) <= 1;
    const available = pool.filter((i) => i !== mine);
    // Reveal clues until only one position fits the unmarked mine.
    // A positive clue leaves at most seven other candidates, so nine clues suffice.
    const first = draw(available.filter((i) => near(i, mine)));
    available.splice(available.indexOf(first), 1);
    let candidates = available.filter((i) => near(i, first));
    while (candidates.length) {
      const other = draw(candidates);
      const clues = available.filter((i) => i === other || near(i, mine) !== near(i, other));
      const clue = draw(clues);
      available.splice(available.indexOf(clue), 1);
      candidates = candidates.filter((i) => i !== clue && near(i, clue) === near(mine, clue));
    }
    while (available.length > 10) draw(available);
    const flags = [draw(available), draw(available)];
    const mines = [mine, ...flags];
    this.demo = pool.map((i) => ({
      flagged: flags.includes(i),
      mine: mines.includes(i),
      count: mines.filter((m) => near(i, m)).length,
    }));
    this.hiddenDemo = new Set([mine, ...available]);
    this.demoStatus = '';
  }
  revealDemo(i: number) {
    if (this.demoStatus || !this.hiddenDemo.delete(i)) return;
    if (this.demo[i].mine) this.demoStatus = 'Boom!';
    else if (this.hiddenDemo.size === 1) this.demoStatus = 'Field cleared!';
    this.audio.play(this.demo[i].mine ? 'boom' : this.demoStatus ? 'win' : 'tap');
  }
  readonly levels = presets;
  play() {
    this.home = false;
    this.audio.play('tap');
  }
  level = 0;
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
  chord = true;
  dark = true;
  hit?: Cell;
  get lost() {
    return !!this.hit;
  }
  get finished() {
    return this.lost || this.remaining === 0;
  }
  overlay = false;
  result = '';
  stats = emptyStats();
  seconds = signal(0);
  private timer?: number;
  private hold?: number;
  private held?: Cell;
  private touch = false;
  constructor() {
    this.resetDemo();
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (Array.isArray(saved?.best)) this.stats = saved;
    } catch {}
    this.restart();
  }
  toggleTheme() {
    this.dark = document.documentElement.classList.toggle('dark');
  }
  get rate() {
    return this.stats.played ? Math.round((this.stats.won * 100) / this.stats.played) : 0;
  }
  pad(n: number) {
    return String(n).padStart(3, '0');
  }
  best(i: number) {
    const n = this.stats.best[i];
    return n == null ? '--' : this.pad(n) + 's';
  }
  private save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(this.stats));
    } catch {}
  }
  resetStats() {
    this.stats = emptyStats();
    this.save();
  }
  ngOnDestroy() {
    this.audio.destroy();
    this.cancel();
    window.clearInterval(this.timer);
  }
  restart(level = this.level) {
    this.cancel();
    this.held = undefined;
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.level = level;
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
  label(c: Cell) {
    const cols = this.config.cols;
    return (
      'Row ' +
      (Math.floor(c.index / cols) + 1) +
      ', column ' +
      ((c.index % cols) + 1) +
      ', ' +
      (c.open ? (c.mine ? 'mine' : c.count + ' adjacent mines') : c.flag ? 'flagged' : 'hidden')
    );
  }
  neighbors(c: Cell) {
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
  cancel() {
    window.clearTimeout(this.hold);
  }
  press(c: Cell, e: PointerEvent) {
    this.cancel();
    this.held = undefined;
    this.touch = e.pointerType === 'touch';
    if (this.touch)
      this.hold = window.setTimeout(() => {
        this.held = c;
        this.mark(c);
      }, 400);
  }
  context(c: Cell, e: MouseEvent) {
    e.preventDefault();
    if (!this.touch) this.mark(c);
  }
  click(c: Cell, e: MouseEvent) {
    if (this.held === c && e.detail) {
      this.held = undefined;
      return;
    }
    if (this.flagMode) this.mark(c);
    else this.sweep(c);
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
      if (!this.chord || !c.count) return;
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
    this.stats.played++;
    for (const c of this.cells)
      if (c.mine) {
        c.open = this.lost;
        c.flag = !this.lost;
      }
    if (this.lost) {
      this.stats.streak = 0;
      this.result = 'Try another field or inspect the board.';
    } else {
      this.flags = this.config.mines;
      this.stats.won++;
      this.stats.streak++;
      const previous = this.stats.best[this.level];
      const record = previous == null || this.seconds() < previous;
      if (record) this.stats.best[this.level] = this.seconds();
      this.result =
        'Completed in ' + this.pad(this.seconds()) + 's' + (record ? ' — New Personal Best!' : '.');
    }
    this.save();
    this.overlay = true;
  }
}
