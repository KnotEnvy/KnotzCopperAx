// Mount (bizarrian) base: a rideable beast actor. Wave-A stub with a stable API for the mounts specialist:
//   mount.rider                      current rider (hero or enemy) or null
//   mount.canMount(actor)            free, alive, close enough
//   mount.mount(actor) / mount.dismount({ knocked })   (emit EV.MOUNT / EV.DISMOUNT)
//   mount.saddle                     Object3D the rider's view attaches to (seat position)
//   mount.attacks                    { id: MoveDef } beast attacks (tail whip, fire breath...) — same format as movesets
//   mount.buildView(ctx)             override: create this.model (Object3D) — creature rigs are defined per type
//   mount.animate(dt, speed)         override: procedural/clip animation hook, called every render
// Riding itself (input routing, stealing, knock-off rules) is implemented by the mounts specialist in
// src/mounts/** (e.g. a MountController). Unridden beasts wander.
import * as THREE from 'three';
import { Actor } from '../core/Actor.js';
import { EV } from '../core/EventBus.js';

export class Mount extends Actor {
  constructor(game, def, opts = {}) {
    super(game, { kind: 'mount', typeId: def.id, team: 'neutral', x: opts.x, z: opts.z, facing: opts.facing ?? 1, hp: def.hp ?? 40, radius: def.radius ?? 0.6, height: def.height ?? 1.8, mass: 3, shadowRadius: def.shadowRadius ?? 0.8 });
    this.def = def;
    this.rider = null;
    this.attacks = def.attacks || {};
    this.saddle = new THREE.Object3D();
    this.saddle.name = 'saddle';
    this.speed = def.speed ?? 4;
    this.wander = { t: 0, x: this.pos.x, z: this.pos.z };
    this.hurtable = false; // specialist enables when beasts take hits
    this.model = null;
    this.gait = 0;
  }

  canMount(a) { return !this.rider && this.alive && Math.hypot(a.pos.x - this.pos.x, a.pos.z - this.pos.z) < 1.2; }

  mount(a) {
    if (!this.canMount(a)) return false;
    this.rider = a; a.mountedOn = this;
    this.team = a.team;
    this.game.bus.emit(EV.MOUNT, { rider: a, mount: this });
    return true;
  }

  dismount({ knocked = false } = {}) {
    const a = this.rider;
    if (!a) return;
    this.rider = null; a.mountedOn = null; this.team = 'neutral';
    this.game.bus.emit(EV.DISMOUNT, { rider: a, mount: this, knocked });
  }

  update(dt) {
    super.update(dt);
    if (!this.rider) {
      const w = this.wander;
      if (--w.t <= 0) { w.t = this.game.rng.int(90, 200); w.x = this.pos.x + this.game.rng.range(-3, 3); w.z = this.game.rng.range(this.game.world.band.zMin, this.game.world.band.zMax); }
      const dx = w.x - this.pos.x, dz = w.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.3) { this.vel.x = (dx / d) * this.speed * 0.35; this.vel.z = (dz / d) * this.speed * 0.25; this.setFacing(dx); }
      else this.friction(8, dt);
    }
  }

  render(alpha, frameDt) {
    super.render(alpha, frameDt);
    const sp = Math.hypot(this.vel.x, this.vel.z);
    this.gait += frameDt * this.game.timeScale * (2 + sp * 2.2);
    if (this.animate) this.animate(frameDt, sp);
  }
}
