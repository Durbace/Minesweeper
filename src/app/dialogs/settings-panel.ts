import { Component, inject } from '@angular/core';
import { GameSession } from '../game/game-session';
import { GameAudio } from '../game-audio';
@Component({ selector: 'app-settings-panel', templateUrl: './settings-panel.html' })
export class SettingsPanel {
  readonly game = inject(GameSession);
  readonly audio = inject(GameAudio);
}
