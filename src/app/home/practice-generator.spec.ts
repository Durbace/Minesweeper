import { PracticeGenerator } from './practice-generator';
it('moves the practice mine and gives it a unique solution', () => {
  const generator = new PracticeGenerator();
  let round = generator.create();
  const near = (a: number, b: number) =>
    Math.abs((a % 5) - (b % 5)) <= 1 && Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) <= 1;
  for (let i = 0; i < 100; i++) {
    const previous = round.tiles.findIndex((t) => t.mine && !t.flagged);
    round = generator.create();
    const mine = round.tiles.findIndex((t) => t.mine && !t.flagged);
    expect(mine).not.toBe(previous);
    expect(round.hidden.size).toBe(9);
    const flags = round.tiles.flatMap((t, i) => (t.flagged ? [i] : []));
    expect(flags).toHaveLength(2);
    const possible = [...round.hidden].filter((m) =>
      round.tiles.every(
        (t, i) =>
          t.flagged ||
          round.hidden.has(i) ||
          t.count === [...flags, m].filter((j) => near(i, j)).length,
      ),
    );
    expect(possible).toEqual([mine]);
  }
});
