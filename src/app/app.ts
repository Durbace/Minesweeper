import { PracticeGenerator } from './home/practice-generator';
import { Component, inject, signal } from '@angular/core';
import { GameHeader } from './layout/game-header';
import { HomeScreen } from './home/home-screen';
import { GameScreen } from './game/game-screen';
import { GameSession } from './game/game-session';
import { Statistics } from './game/statistics';
import { GameAudio } from './game-audio';

@Component({
  selector: 'app-root',
  imports: [GameHeader, HomeScreen, GameScreen],
  providers: [PracticeGenerator, GameSession, Statistics, GameAudio],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly game = inject(GameSession);
  readonly home = signal(true);

  returnToMenu() {
    if (this.home()) return;
    this.game.restart();
    this.home.set(true);
  }
}
