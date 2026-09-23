// what=mount&id=<cluckhorn|...>[&cam=full|close][&yaw=deg]
export default {
  id: 'mount',
  async setup(ctx) {
    const { params } = ctx;
    const id = params.id || 'cluckhorn';
    ctx.studio({ plinth: { radius: 1.8 } });
    const m = await ctx.mount(id, { x: 0, z: 0, puppet: true });
    if (!m) { ctx.label(`mount '${id}' failed to load`); ctx.orbit({ target: [0, 1, 0], distance: 6 }); return; }
    const H = m.height || 2;
    ctx.orbit({ target: [0, H * 0.55, 0], distance: H * 2.6 + 1.5, height: 0.4, fov: 30 });
    ctx.turntable(m, params.get('yaw') !== null ? { yaw: Number(params.get('yaw')) } : { speed: 18 });
    m.vel.x = 0; // keep a slow gait for the procedural placeholder
    ctx.every(1 / 60, () => { m.gait += 0.05; });
    ctx.label(`${m.def.name || id}`);
    ctx.expose({ actor: m, setYaw: (d) => ctx.turntable(m, { yaw: d }) });
  },
};
