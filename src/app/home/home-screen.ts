import { Component, inject, output } from '@angular/core';
import { GameSession } from '../game/game-session';
import { GameAudio } from '../game-audio';
import { PracticeBoard } from './practice-board';
@Component({
  selector: 'app-home-screen',
  templateUrl: './home-screen.html',
  styleUrl: './home-screen.css',
  imports: [PracticeBoard],
})
export class HomeScreen {
  readonly game = inject(GameSession);
  readonly audio = inject(GameAudio);
  readonly started = output<void>();
}
