import { PracticeGenerator } from './practice-generator';
import { Component, inject } from '@angular/core';
import { GameAudio } from '../game-audio';
@Component({
  selector: 'app-practice-board',
  templateUrl: './practice-board.html',
  styleUrl: './practice-board.css',
})
export class PracticeBoard {
  private readonly audio = inject(GameAudio);

  private readonly generator = inject(PracticeGenerator);
  private round = this.generator.create();
  get demo() {
    return this.round.tiles;
  }
  get hiddenDemo() {
    return this.round.hidden;
  }
  demoStatus = '';
  resetDemo() {
    this.round = this.generator.create();
    this.demoStatus = '';
  }
  revealDemo(i: number) {
    if (this.demoStatus || !this.hiddenDemo.delete(i)) return;
    if (this.demo[i].mine) this.demoStatus = 'Boom!';
    else if (this.hiddenDemo.size === 1) this.demoStatus = 'Field cleared!';
    this.audio.play(this.demo[i].mine ? 'boom' : this.demoStatus ? 'win' : 'tap');
  }
}
