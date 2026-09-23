// AI system hub (game.ai): attack tokens + crowd director hooks. Behaviours read game.ai.tokens.
// Specialists extend via game.ai.directors.push({ update(dt, game) }) for flanking / crowd logic.
import { AttackTokenDirector } from './AttackTokenDirector.js';

export class AISystem {
  constructor(game, { difficulty = 'normal' } = {}) {
    this.game = game;
    this.name = 'ai';
    this.order = 10;
    const maxPerTarget = { easy: 1, normal: 2, hard: 3 }[difficulty] ?? 2;
    this.tokens = new AttackTokenDirector(game, { maxPerTarget });
    this.directors = [];
  }
  update(dt) {
    this.tokens.update();
    for (const d of this.directors) d.update(dt, this.game);
  }
  reset() { this.tokens.clear(); }
}
