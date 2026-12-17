import { Injectable } from '@angular/core';
@Injectable()
export class PracticeGenerator {
  private previous = -1;
  create() {
    const pool = Array.from({ length: 20 }, (_, i) => i);
    const draw = (items: number[]) => items.splice(Math.floor(Math.random() * items.length), 1)[0];
    const mine = draw(pool.filter((i) => i !== this.previous));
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
    const tiles = pool.map((i) => ({
      flagged: flags.includes(i),
      mine: mines.includes(i),
      count: mines.filter((m) => near(i, m)).length,
    }));
    const hidden = new Set([mine, ...available]);

    this.previous = mine;
    return { tiles, hidden };
  }
}
