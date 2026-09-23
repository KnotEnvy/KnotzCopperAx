// MountSystem (game.mounts): spawns beasts from src/mounts/types/<id>.js.
//   const m = await game.mounts.spawn('cluckhorn', { x, z, rider: enemy? })
// Type module: { id, name, hp, speed, height, radius, attacks, create(game, opts, { Mount, def }) → Mount }
import { registries } from '../core/registries.js';
import { Mount } from './Mount.js';
import { reportError } from '../core/log.js';

export class MountSystem {
  constructor(game) { this.game = game; this.name = 'mounts'; this.order = 25; }

  async spawn(id, opts = {}) {
    const def = await registries.mounts.load(id);
    if (!def) return null;
    let m = null;
    try { m = def.create ? await def.create(this.game, opts, { Mount, def }) : new Mount(this.game, def, opts); } catch (e) { reportError(`mount:${id}`, e); return null; }
    if (m && opts.add !== false) this.game.world.add(m);
    if (m && opts.rider) m.mount(opts.rider);
    return m;
  }

  update() {}
}
