import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { GameSession } from './game/game-session';
import { Statistics } from './game/statistics';
import { GameAudio } from './game-audio';
import { PracticeBoard } from './home/practice-board';
import { App } from './app';

describe('NovaSweep', () => {
  beforeEach(() => localStorage.clear());

  for (const kind of ['stats', 'settings', 'help']) {
    it('opens and closes the ' + kind + ' dialog', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const page: HTMLElement = fixture.nativeElement;
      const dialog = page.querySelector<HTMLDialogElement>('#dialog-' + kind)!;
      // jsdom does not implement native modal methods.
      dialog.showModal = vi.fn();
      dialog.close = vi.fn();
      page.querySelector<HTMLButtonElement>('#btn-' + kind)!.click();
      expect(dialog.showModal).toHaveBeenCalledOnce();
      dialog.querySelector('button')!.click();
      expect(dialog.close).toHaveBeenCalledOnce();
    });
  }
  for (const label of ['NovaSweep home', 'Back to menu'])
    it('returns to the home screen from ' + label, () => {
      const fixture = TestBed.createComponent(App);
      const page = fixture.nativeElement;
      fixture.detectChanges();
      page.querySelector('#play').click();
      fixture.detectChanges();
      expect(page.querySelector('#mine-grid')).toBeTruthy();
      page.querySelector('[aria-label="' + label + '"]').click();
      fixture.detectChanges();
      expect(page.querySelector('#play')).toBeTruthy();
      expect(page.querySelector('#mine-grid')).toBeNull();
    });
  for (const [level, size, mines] of [
    [0, 81, 10],
    [1, 256, 40],
    [2, 480, 99],
  ]) {
    it('opens safely and wins at level ' + level, () => {
      const f = TestBed.createComponent(App);
      const a = f.debugElement.injector.get(GameSession);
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
      expect(f.debugElement.injector.get(Statistics).stats().won).toBe(1);
      expect(a.flags).toBe(mines);
      expect(a.overlay).toBe(true);
    });
  }
  it('protects flags, records one loss and resets', () => {
    const f = TestBed.createComponent(App);
    const a = f.debugElement.injector.get(GameSession);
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
    expect(f.debugElement.injector.get(Statistics).stats().played).toBe(1);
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
  const saved = TestBed.createComponent(App).debugElement.injector.get(GameAudio).settings;
  expect(saved.music.enabled).toBe(false);
  expect(saved.effects.volume).toBe(37);
  localStorage.clear();
});

it('keeps practice wins and losses separate from game statistics', () => {
  const f = TestBed.createComponent(App);
  f.detectChanges();
  const app: PracticeBoard = f.debugElement.query(By.directive(PracticeBoard)).componentInstance;
  app.revealDemo(app.demo.findIndex((tile) => tile.mine && !tile.flagged));
  expect(app.demoStatus).toBe('Boom!');
  app.resetDemo();
  for (const i of app.hiddenDemo) if (!app.demo[i].mine) app.revealDemo(i);
  expect(app.demoStatus).toBe('Field cleared!');
  expect(f.debugElement.injector.get(Statistics).stats().played).toBe(0);
});
