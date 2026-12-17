import { Component, inject, output } from '@angular/core';
import { GameSession } from '../game/game-session';
import { Statistics } from '../game/statistics';
import { GameDialog } from '../dialogs/game-dialog';
import { StatsPanel } from '../dialogs/stats-panel';
import { SettingsPanel } from '../dialogs/settings-panel';
import { HelpPanel } from '../dialogs/help-panel';
@Component({
  selector: 'app-game-header',
  templateUrl: './game-header.html',
  imports: [GameDialog, StatsPanel, SettingsPanel, HelpPanel],
})
export class GameHeader {
  readonly homeRequested = output<void>();
  readonly game = inject(GameSession);
  readonly statistics = inject(Statistics);
  dark = document.documentElement.classList.contains('dark');
  toggleTheme() {
    this.dark = document.documentElement.classList.toggle('dark');
  }
}
