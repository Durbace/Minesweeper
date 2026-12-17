import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('NovaSweep', () => {
  beforeEach(() => localStorage.clear());
  for (const [level, size, mines] of [
    [0, 81, 10],
    [1, 256, 40],
    [2, 480, 99],
  ]) {
    it('opens safely and wins at level ' + level, () => {
      const f = TestBed.createComponent(App);
      const a = f.componentInstance;
      f.detectChanges();
      expect(f.nativeElement.querySelector('.ms-cell')).toBeNull();
      f.nativeElement.querySelectorAll('.choice')[level].click();
      f.nativeElement.querySelector('#play').click();
      f.detectChanges();
      expect(f.nativeElement.querySelectorAll('.ms-cell')).toHaveLength(size);
      f.nativeElement.querySelector('.ms-cell').click();
      expect(a.cells[0].open).toBe(true);
      expect(a.cells[0].count).toBe(0);
      expect(a.cells.filter((c) => c.mine)).toHaveLength(mines);
      for (const c of a.cells) if (!c.mine && !c.open) a.sweep(c);
      expect(a.stats.won).toBe(1);
      expect(a.flags).toBe(mines);
      expect(a.overlay).toBe(true);
    });
  }
  it('protects flags, records one loss and resets', () => {
    const a = TestBed.createComponent(App).componentInstance;
    const c = a.cells[40];
    a.mark(c);
    a.sweep(c);
    expect(c.open).toBe(false);
    a.mark(c);
    a.sweep(c);
    const mine = a.cells.find((x) => x.mine)!;
    a.sweep(mine);
    a.sweep(mine);
    expect(a.lost).toBe(true);
    expect(a.stats.played).toBe(1);
    a.restart();
    expect(a.finished).toBe(false);
    expect(a.cells.every((x) => !x.open)).toBe(true);
  });
});

it('keeps music and effects preferences independent across reloads', () => {
  localStorage.clear();
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const dialog = fixture.nativeElement.querySelector('#dialog-settings');
  const [effects, music] = dialog.querySelectorAll('input[type=range]');
  effects.value = '37';
  effects.dispatchEvent(new Event('input'));
  dialog.querySelectorAll('input[type=checkbox]')[1].click();
  fixture.detectChanges();
  expect(music.disabled).toBe(true);
  expect(effects.disabled).toBe(false);
  const saved = TestBed.createComponent(App).componentInstance.audio.settings;
  expect(saved.music.enabled).toBe(false);
  expect(saved.effects.volume).toBe(37);
  localStorage.clear();
});

it('keeps practice wins and losses separate from game statistics', () => {
  const app = TestBed.createComponent(App).componentInstance;
  app.revealDemo(app.demo.findIndex((tile) => tile.mine && !tile.flagged));
  expect(app.demoStatus).toBe('Boom!');
  app.resetDemo();
  for (const i of app.hiddenDemo) if (!app.demo[i].mine) app.revealDemo(i);
  expect(app.demoStatus).toBe('Field cleared!');
  expect(app.stats.played).toBe(0);
});

it('moves the practice mine and gives it a unique solution', () => {
  const app = TestBed.createComponent(App).componentInstance;
  const near = (a: number, b: number) =>
    Math.abs((a % 5) - (b % 5)) <= 1 && Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) <= 1;
  for (let round = 0; round < 100; round++) {
    const previous = app.demo.findIndex((t) => t.mine && !t.flagged);
    app.resetDemo();
    const mine = app.demo.findIndex((t) => t.mine && !t.flagged);
    expect(mine).not.toBe(previous);
    expect(app.hiddenDemo.size).toBe(9);
    const flags = app.demo.flatMap((t, i) => (t.flagged ? [i] : []));
    expect(flags).toHaveLength(2);
    const possible = [...app.hiddenDemo].filter((m) =>
      app.demo.every(
        (t, i) =>
          t.flagged ||
          app.hiddenDemo.has(i) ||
          t.count === [...flags, m].filter((j) => near(i, j)).length,
      ),
    );
    expect(possible).toEqual([mine]);
  }
});
