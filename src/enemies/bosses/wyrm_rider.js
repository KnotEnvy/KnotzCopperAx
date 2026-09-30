// Boss encounter: THE WYRM RIDER (stage 3, the eagle's back). A Viper Maiden captain (elite Gen. Oxide, types/viper.js)
// riding a Cinderwyrm (mounts API: game.mounts.spawn('cinderwyrm', { rider: 'viper', riderOpts })): fireball arcs
// (one in flight at a time), bites, rams; knock her off and she fights on foot (and climbs back on if she can).
// The HUD boss bar tracks the captain; the beast is stealable. Showcase: &id=wyrm_rider&scene=fight
import { groupBoss } from './_group.js';
import { bossRim, bossScale } from './_look.js';
import { initPoise } from './_poise.js';
import { spawnEnemy } from '../spawnEnemy.js';

const NAME = 'The Wyrm Rider', TITLE = 'Captain Sskara of the Cinder Flight';
// critic r3: "the rider fights ON FOOT at 2.37 m while the wyrm idles half off the left edge". The pair is the boss:
// a bigger Cinderwyrm (×WYRM_K, the rider sits ~1.8 m up → ~4 m silhouette), and she STAYS MOUNTED — boss poise
// (POISE knockdown/launch hits soaked in the saddle — at most one per GRACE ticks — +1 back per REGEN s; magic / lethal always unseat), she takes full damage
// in the saddle (the beast never runs out of HP or flees), and when she is knocked off the wyrm comes to her and she
// climbs back on (MountSystem's knocked-off-enemy remount, ~1.2 s lock-out). The beast is loyal: heroes can only
// steal it once she has fallen.
const WYRM_K = 1.3, POISE = 8, REGEN = 3, GRACE = 40;

function scaleBeast(m, k) {
  if (m.body) m.body.scale.multiplyScalar(k);
  if (m.height) m.height *= k;
  if (m.radius) m.radius *= 1.15;
  if (m.saddleY) m.saddleY *= k;
  m.modelScale = (m.modelScale || 1) * k;
  m.hp = m.maxHp = 99999;
}

function mountedBoss(game, rider, mount) {
  rider.heavyRider = true;
  // the Cinderwyrm is loyal while she lives (heroes may ride it after her fall — the GA steal, post-fight)
  const canMount0 = mount.canMount.bind(mount);
  mount.canMount = (a) => (a === rider || !rider.alive || rider.removed) && canMount0(a);
  let poise = POISE, calm = 0, graceUntil = 0;
  const baseSpeed = mount.speed;
  const hooks = game.combat && game.combat.preHitHooks;
  const hook = (ev) => {
    if (ev.target !== rider || !rider._seated || rider.mountedOn !== mount) return undefined;
    const w = ev.hit || {};
    const big = ev.knockdown || w.knockdown || (ev.launch || 0) > 0 || ev.level === 'heavy' || w.dismount || w.unblockable;
    const soak = mount.def && mount.def.soak != null ? mount.def.soak : 0.5;
    ev.damage = ev.damage / Math.max(0.2, 1 - soak);       // MountSystem soaks `soak` into the beast: she still takes it all
    calm = 0;
    if (ev.level === 'magic' || !big) return undefined;    // small hits: ridden out; magic: always unseats
    const hard = ev.knockdown || w.knockdown || (ev.launch || 0) > 0 || w.dismount;
    if (hard && game.tick >= graceUntil) { graceUntil = game.tick + GRACE; if (--poise <= 0) { poise = POISE; return undefined; } }   // poise broken → knocked off
    ev.keepSeat = true; ev.knockdown = false; ev.launch = 0;
    ev.hit = { ...w, knockdown: false, launch: 0, dismount: false, unblockable: false };
    mount.flinch = 14; mount.hurtLean = ev.dir || -mount.facing;
    if (game.cameraRig && game.cameraRig.shake) game.cameraRig.shake(0.12);
    return undefined;
  };
  if (hooks) hooks.unshift(hook);
  const name = 'boss.wyrmRider.' + rider.id;
  game.addSystem({ name, order: 19, update(dt) {
    if (!rider.alive || rider.removed || mount.removed) {
      game.removeSystem(name);
      if (hooks) { const i = hooks.indexOf(hook); if (i >= 0) hooks.splice(i, 1); }
      if (!mount.removed && mount.free && mount.flee) mount.flee();
      return;
    }
    if (rider.mountedOn === mount) {
      mount.speed = baseSpeed;
      if ((calm += dt) > REGEN && poise < POISE) { poise++; calm = 0; }
      return;
    }
    // unseated: the wyrm trots to her (free wander target = her flank), never bolts
    if (!mount.rider && mount.mode === 'flee') { mount.mode = 'free'; mount.vel.x = 0; }   // struck while riderless: stays
    if (mount.rider || !mount.free) return;
    mount.leaveTimer = 600;
    mount.lastRider = rider;                                 // MountSystem remounts its last rider when she is up beside it
    const nm = mount.noMount.get(rider.id); if (nm && nm > game.tick + 70) mount.noMount.set(rider.id, game.tick + 70);
    const W = mount.wander; if (!W) return;
    W.x = rider.pos.x - (rider.facing || 1) * 0.4; W.z = rider.pos.z; W.idle = false; W.t = 20;
    const d = Math.hypot(mount.pos.x - rider.pos.x, mount.pos.z - rider.pos.z);
    mount.speed = d > 1.0 ? 12 : baseSpeed;                 // free wander moves at speed × 0.3 → ~3.6 m/s
  } });
}

export default {
  id: 'wyrm_rider',
  name: NAME,
  title: TITLE,
  stage: 'stage3',
  arenaX: 30,
  async encounter(game, ctx = {}) {
    const x = ctx.x ?? 0;
    const vis = game.cameraRig && game.cameraRig.visibleRange ? game.cameraRig.visibleRange(0) : { xMin: x - 9, xMax: x + 9 };
    const two = game.world.query({ kind: 'hero' }).length > 1;
    const riderOpts = { elite: 4, tier: 'captain', hp: two ? 1080 : 700 };
    let rider = null, mount = null;
    if (game.mounts && game.mounts.spawn) {
      try { mount = await game.mounts.spawn('cinderwyrm', { x: vis.xMax + 2, z: -0.3, facing: -1, rider: 'viper', riderOpts }); rider = mount && mount.rider; } catch (e) { rider = null; }
    }
    if (!rider) rider = await spawnEnemy(game, 'viper', { x: vis.xMax + 1.5, z: -0.3, facing: -1, ...riderOpts, enterFrom: { x, z: -0.3 } });
    if (rider) {
      rider.def = { ...rider.def, throwable: false };   // a boss is never thrown
      // r7 poise (on foot: the saddle keeps its own POISE meter below): armoured, 7-tick flinches, stagger after a real combo
      initPoise(rider, { max: 50, immune: 540, counter: 'poke', counterReach: 2.6, stagger: { ticks: 84, mul: 1.4, shove: 2.4 } }, { wrap: true });
    }
    if (rider) bossScale(rider, 1.28);   // critic r2/r3: the captain read hero-sized on foot (2.07 m vs Brann 1.97)
    if (mount) scaleBeast(mount, WYRM_K);
    if (rider && mount) mountedBoss(game, rider, mount);
    const members = rider ? [rider] : [];
    // boss-only art (viper captain tier + the wyrm): stronger rim so the pair reads over heroes + fire VFX
    for (const a of [rider, mount]) if (a && (a.modelRoot || a.view)) try { bossRim(a.modelRoot || a.view, 1.4); } catch (e) { /* optional */ }
    const G = groupBoss(game, { name: NAME, title: TITLE, typeId: 'cinderwyrm', members, element: 'fire' });
    return {
      lead: G.proxy, actors: members, tokens: [G.token], group: G, mount,
      camera: { wallRight: 0.56 },   // the eagle's head (foreground, right third) hid her in r2
      begin() {
        game.track(G.intro({ focus: rider || { pos: { x, y: 0, z: 0 } }, ticks: 140, announceAt: 70, onBeat(t) {
          if (t === 70 && game.audio && game.audio.play) game.audio.play('roar', { volume: 0.9, pitch: 0.8 });
          if (t === 72 && game.cameraRig && game.cameraRig.shake) game.cameraRig.shake(0.4);
        } }));
      },
    };
  },
  async create(game, opts = {}) { const enc = await this.encounter(game, opts); enc.begin(); return enc.actors[0]; },
};
