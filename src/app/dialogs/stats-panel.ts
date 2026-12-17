import { Component, inject } from '@angular/core';
import { Statistics } from '../game/statistics';
@Component({ selector: 'app-stats-panel', templateUrl: './stats-panel.html' })
export class StatsPanel {
  readonly statistics = inject(Statistics);
}
