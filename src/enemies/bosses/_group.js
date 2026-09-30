// Group-boss helpers (private): encounters built from regular enemy types (Brute Brothers, Hollow Knight Captains,
// Wyrm Rider) get the same boss treatment as a Boss actor — one HUD boss bar over the whole group (a proxy with
// summed hp/maxHp), an intro camera + name card, a finale token that holds the stage until the defeat beat has played,
// and the defeat beat itself (hitstop, slow-mo, KO flash + CA pulse, drama zoom) on the last member's KO.
//   const g = groupBoss(game, { name, title, typeId, members: [actors], element })
//   g.proxy (→ EV.BOSS_INTRO { boss: proxy }) · g.token · g.intro({ focus, ticks, onBeat(t) }) → Promise · g.dispose()
import { EV } from '../../core/EventBus.js';
import { reportError } from '../../core/log.js';

export function groupBoss(game, { name, title, typeId, members = [], element = 'earth' }) {
  const list = [...members];
  // boss members read through the boss card + HUD bar, never an elite rank nameplate ("GEN. OXIDE" over Sskara)
  for (const m of list) if (m && m.nameTag) { m.nameTag.visible = false; m.nameTag.scale.set(0, 0, 0); }
  const token = { alive: true, removed: false };
  const proxy = {
    kind: 'boss', typeId, name, title, def: { name, title, id: typeId }, members: list, token,
    get hp() { return list.reduce((s, a) => s + Math.max(0, a.alive ? a.hp : 0), 0); },
    get maxHp() { return list.reduce((s, a) => s + (a.maxHp || 0), 0); },
    get removed() { return list.every((a) => a.removed || !a.alive) && !token.alive; },
    get alive() { return list.some((a) => a.alive && !a.removed); },
    get pos() { const a = list.find((m) => m.alive) || list[0]; return a ? a.pos : { x: 0, y: 0, z: 0 }; },
    get poise() { const a = list.find((m) => m.alive && !m.removed); return a ? a.poise || null : null; },   // bosses r7: the HUD poise sliver follows the lead member
  };
  const scope = game.bus.scope();
  let done = false;
  const add = (a) => { if (a && !list.includes(a)) list.push(a); };
  scope.on(EV.KO, ({ actor, by }) => {
    if (done || !list.includes(actor)) return;
    if (list.some((a) => a !== actor && a.alive && !a.removed)) { game.bus.emit('boss:memberDown', { boss: proxy, actor }); return; }
    done = true;
    defeatBeat(game, actor, by, element).then(() => { token.alive = false; game.bus.emit('boss:finaleDone', { boss: proxy }); scope.dispose(); });
  });
  return {
    proxy, token, members: list, add,
    async intro({ focus, ticks = 150, distance = 11, height = 3.2, announceAt = 60, onBeat } = {}) {
      let cam = null;
      try {
        if (game.cameraRig && game.cameraRig.drama) cam = game.cameraRig.drama({ focus, distance, height, fov: 30, lookHeight: 1.4, in: 0.5, hold: null, priority: 4 });
        for (const a of list) a.invuln = Math.max(a.invuln || 0, ticks + 20);
        for (let t = 0; t < ticks; t++) {
          if (t === announceAt) game.bus.emit(EV.BOSS_INTRO, { boss: proxy });
          if (onBeat) try { onBeat(t); } catch (e) { reportError('groupBoss.intro', e); }
          await game.wait(1);
        }
      } finally { if (cam) cam.release(); }
      if (!proxy._announced) { proxy._announced = true; }
    },
    dispose() { scope.dispose(); },
  };
}

/** The shared boss defeat beat for a KO'd actor (also used by group bosses). Resolves after ~2.5 s. */
export async function defeatBeat(game, actor, by, element = 'earth') {
  let cam = null;
  try {
    game.bus.emit('boss:defeat', { boss: actor, by });
    game.hitstop(16);
    game.slowmo(0.22, 1.4, { inTime: 0.05, out: 0.7 });
    const post = game.renderer && game.renderer.post;
    if (post && post.pulse) post.pulse({ flash: 1.0, flashColor: '#fff6e0', ca: 0.8, desat: 0.4, duration: 0.9 });
    if (game.cameraRig && game.cameraRig.drama) cam = game.cameraRig.drama({ focus: actor, distance: 9.5, height: 2.8, fov: 30, lookHeight: 1.2, in: 0.2, hold: null, priority: 5 });
    if (game.cameraRig && game.cameraRig.shake) game.cameraRig.shake(0.8);
    if (game.vfx && game.vfx.spawn) game.vfx.spawn('fx_shockwave', { pos: { x: actor.pos.x, y: 0.02, z: actor.pos.z }, radius: 3.5, element, dust: true, debris: 12 });
    for (const h of game.world.query({ kind: 'hero' })) h.invuln = Math.max(h.invuln || 0, 200);
    for (const e of game.world.query({ team: 'enemies' })) {
      if (e === actor || !e.alive || e.removed || !game.combat) continue;
      game.combat.applyHit(actor, e, { damage: 999, knockdown: true, launch: 5, knockback: 3, level: 'magic', hitstop: 0 }, { moveId: 'boss_fall', dir: Math.sign(e.pos.x - actor.pos.x) || 1 });
    }
    await game.wait(150);
  } catch (e) { reportError('boss.defeatBeat', e); }
  if (cam) cam.release();
}
