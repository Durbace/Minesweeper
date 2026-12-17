import { ChangeDetectorRef, Component, inject, OnDestroy, output } from '@angular/core';
import { Cell, GameSession } from './game-session';
import { Statistics } from './statistics';
@Component({
  selector: 'app-game-screen',
  templateUrl: './game-screen.html',
  styleUrl: './game-screen.css',
})
export class GameScreen implements OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly homeRequested = output<void>();
  readonly game = inject(GameSession);
  readonly statistics = inject(Statistics);
  private hold?: number;
  private held?: Cell;
  private touch = false;

  ngOnDestroy() {
    this.cancel();
  }
  restart(level = this.game.level) {
    this.cancel();
    this.held = undefined;
    this.game.restart(level);
  }
  label(c: Cell) {
    const cols = this.game.config.cols;
    return (
      'Row ' +
      (Math.floor(c.index / cols) + 1) +
      ', column ' +
      ((c.index % cols) + 1) +
      ', ' +
      (c.open ? (c.mine ? 'mine' : c.count + ' adjacent mines') : c.flag ? 'flagged' : 'hidden')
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
        this.game.mark(c);
        this.changeDetector.markForCheck();
      }, 400);
  }
  context(c: Cell, e: MouseEvent) {
    e.preventDefault();
    if (!this.touch) this.game.mark(c);
  }
  click(c: Cell, e: MouseEvent) {
    if (this.held === c && e.detail) {
      this.held = undefined;
      return;
    }
    if (this.game.flagMode) this.game.mark(c);
    else this.game.sweep(c);
  }
}
