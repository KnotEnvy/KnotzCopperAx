// what=boss&id=<boss id> — bosses live in src/enemies/bosses/<id>.js (docs/notes/bosses.md).
//   default (&scene=plinth): studio turntable of the boss model playing &anim (default idle); &phase=2 = corrupted form
//   &scene=fight: the boss's own stage (mod.stage) with 2 bot heroes (&p1=brann&p2=gorrim, &p2=none for solo,
//                 &skill=0.85), the full intro → phases → finale. &skip=1 skips the intro.
//   &scene=intro: the stage + boss intro only, heroes as puppets (camera/card/HUD check).
// __KCA.showcase: actor, play(clip), setYaw(deg), clips(), stats() → { hp, maxHp, phase, state, t, alive, heroes }
import { registries } from '../../core/registries.js';

export default {
  id: 'boss',
  async setup(ctx) {
    const { params, game } = ctx;
    const id = params.id || 'morvane';
    const scene = params.get('scene', 'plinth');
    const mod = registries.bosses.has(id) ? await registries.bosses.load(id) : null;
    const phase = Number(params.get('phase', '1'));
    if (!mod) {
      ctx.studio({ plinth: { radius: 2.2 } });
      const a = await ctx.enemy('marauder', { x: 0, z: 0, facing: 1, tier: 'iron', puppet: true });
      ctx.label(`boss '${id}' not found (known: ${registries.bosses.ids().join(', ') || 'none'})`);
      ctx.orbit({ target: [0, 1.2, 0], distance: 6, height: 0.3, fov: 30 });
      ctx.expose({ actor: a });
      return;
    }
    if (scene === 'plinth') {
      ctx.studio({ plinth: { radius: 2.4 } });
      const actor = await mod.create(game, { x: 0, z: 0, facing: 1, showcase: true, skipIntro: true, captives: false, phase });
      if (actor && !actor.view.parent) game.world.add(actor);
      if (actor) { ctx.puppet(actor); actor.brain = null; }
      ctx.label(`${mod.name}${mod.title ? ' — ' + mod.title : ''}${phase > 1 ? ' (phase ' + phase + ')' : ''}`);
      const H = (actor && actor.height) || 2.6;
      ctx.orbit({ target: [0, H * 0.5, 0], distance: H * 2.1 + 1.5, height: 0.25, fov: 30 });
      if (actor) { ctx.turntable(actor, params.get('yaw') !== null ? { yaw: Number(params.get('yaw')) } : { speed: 16 }); actor.play(params.anim || 'idle', { loop: true, fade: 0 }); }
      ctx.expose({
        actor,
        play: (c, o = {}) => !!(actor && actor.play(c, { loop: true, restart: true, fade: 0.1, ...o }) !== false),
        setYaw: (d) => { if (actor) ctx.turntable(actor, { yaw: d }); return d; },
        clips: () => (game.anim ? game.anim.names({ rig: 'humanoid', character: actor && actor.character }) : []),
      });
      return;
    }
    // fight / intro: the boss's stage, heroes, the real encounter.
    const stageId = params.get('stage', mod.stage || 'stage5');
    await ctx.stage(stageId);
    const bx = Number(params.get('x', String(mod.arenaX ?? 10)));
    const heroes = [];
    const puppet = scene === 'intro';
    const h1 = await ctx.hero(params.get('p1', 'brann'), { x: bx - 6, z: 0.4, puppet });
    if (h1) heroes.push(h1);
    const p2 = params.get('p2', 'gorrim');
    if (p2 !== 'none') { const h2 = await ctx.hero(p2, { x: bx - 7, z: -0.9, playerIndex: 1, puppet }); if (h2) heroes.push(h2); }
    if (!puppet && game.bots) for (const h of heroes) game.bots.attach(h, { skill: Number(params.get('skill', '0.85')) });
    if (params.get('pots') !== null) for (const h of heroes) if (h.addPots) h.addPots(Number(params.get('pots')));
    ctx.gameCam(heroes, { lock: [bx - 11, bx + 8] });
    const skip = params.get('skip') === '1';
    let enc = null, lead = null;
    const opts = { x: bx + 2.5, z: -0.4, facing: -1, showcase: true, skipIntro: skip, phase };
    if (mod.encounter) { enc = await mod.encounter(game, opts); lead = enc.lead; }
    else { lead = await mod.create(game, opts); }
    const t0 = game.tick;
    ctx.after(skip ? 0.05 : 0.3, () => { if (enc && enc.begin) enc.begin(); else if (lead && lead.beginIntro) lead.beginIntro(); if (skip && lead && lead.announce) lead.announce(); });
    ctx.label(`${mod.name} — ${scene}`);
    ctx.expose({
      actor: lead, encounter: enc, heroes,
      play: (c) => !!(lead && lead.play(c, { restart: true })),
      stats: () => {
        const list = enc && enc.actors ? enc.actors : [lead];
        return {
          t: (game.tick - t0) / 60, phase: lead ? lead.phase : 0, state: lead && lead.fsm ? lead.fsm.name : null,
          hp: list.reduce((s, a) => s + Math.max(0, a ? a.hp : 0), 0), maxHp: list.reduce((s, a) => s + (a ? a.maxHp : 0), 0),
          alive: list.some((a) => a && a.alive), finale: !!(lead && lead.token && !lead.token.alive),
          heroes: heroes.map((h) => ({ id: h.heroId || h.typeId, hp: h.hp, state: h.fsm && h.fsm.name })),
        };
      },
    });
  },
};
