import fs from 'node:fs';
import path from 'node:path';
export default async api => {
  await api.evalGame(() => {
    const K = window.__KCA, g = K.game; K.debug.god(true); K.input.releaseAll();
    for (const h of g.world.query({kind:'hero'})) { g.bots.detach(h); h.fsm.go('idle'); }
    for (const e of g.world.query({team:'enemies'})) { e.brain = null; e.hp = e.maxHp = 1000; }
    window.__tierHits = [];
    g.bus.on('hit', e => { if (e.moveId?.startsWith('magic_t')) window.__tierHits.push({tier:window.__testedTier, target:e.target.id, damage:e.damage}); });
  });
  const evidence = [];
  const coverage = await api.evalGame(async () => {
    const source=performance.getEntriesByType('resource').map(r=>r.name).find(n=>/\/three\.js|three\.module\.js|deps\/three/.test(n));
    const T=await import(source), M=await import('/src/magic/_earthStone.js');
    const R=window.__KCA.game.renderer.webgl, target=new T.WebGLRenderTarget(512,512);
    const geo=new T.PlaneGeometry(2,2);
    geo.setAttribute('color',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
    geo.setAttribute('aStoneHeat',new T.BufferAttribute(new Float32Array(geo.attributes.position.count),1));
    geo.setAttribute('aStoneEnergy',new T.InstancedBufferAttribute(new Float32Array([0]),1));
    const opacity=new T.InstancedBufferAttribute(new Float32Array([.025]),1); geo.setAttribute('aStoneOpacity',opacity);
    const masks=[new Float32Array([-.4,-.7,.4,.7]),...Array.from({length:3},()=>new Float32Array(4))];
    masks.forEach((a,i)=>geo.setAttribute('aStoneProtect'+(i||''),new T.InstancedBufferAttribute(a,4)));
    const mat=M.stoneMaterial('#ffffff','#ff9922',null,true,true);mat.toneMapped=false;
    const patch=mat.onBeforeCompile; mat.onBeforeCompile=shader=>{patch(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','gl_FragColor=vec4(1.0);');};
    mat.customProgramCacheKey=()=> 'earth_dither_gpu_probe';
    const mesh=new T.InstancedMesh(geo,mat,1);mesh.setMatrixAt(0,new T.Matrix4());mesh.frustumCulled=false;
    const scene=new T.Scene();scene.background=new T.Color(0);scene.add(mesh);
    const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);camera.position.z=2;camera.updateMatrixWorld();
    const pixels=new Uint8Array(512*512*4), old=R.getRenderTarget();
    R.setRenderTarget(target);R.render(scene,camera);R.readRenderTargetPixels(target,0,0,512,512,pixels);
    const zones={core:[-.15,.15,-.2,.2],feather:[.64,.68,-.1,.1],exposed:[.88,.96,-.1,.1]};
    const rows=[];
    for(const [name,[x0,x1,y0,y1]] of Object.entries(zones)){let actual=0,expected=0,n=0;for(let y=0;y<512;y++)for(let x=0;x<512;x++){const nx=(x+.5)/256-1,ny=(y+.5)/256-1;if(nx<x0||nx>x1||ny<y0||ny>y1)continue;n++;actual+=pixels[(y*512+x)*4]>128?1:0;expected+=M.stonePixelCoverage(masks,0,nx,ny,.025);}rows.push({name,actual:actual/n,expected:expected/n,n});}
    opacity.setX(0,1);opacity.needsUpdate=true;R.render(scene,camera);R.readRenderTargetPixels(target,0,0,512,512,pixels);
    const negativeCoverage=pixels.filter((v,i)=>i%4===0&&v>128).length/(512*512);
    R.setRenderTarget(old);target.dispose();geo.dispose();mat.dispose();
    return {rows,negativeCoverage,pass:rows.every(r=>Math.abs(r.actual-r.expected)<.035)&&negativeCoverage>.999};
  });
  fs.writeFileSync(path.join(api.outDir,'dither-gpu.json'),JSON.stringify(coverage,null,2));
  if(!coverage.pass)throw new Error('Dither CPU/GPU mismatch '+JSON.stringify(coverage));
  await api.evalGame(() => { window.__tierCensus = {}; const g=window.__KCA.game; g.addSystem({name:'earth_tier_census',order:99,render(){ const t=window.__testedTier, r=g.renderer.webgl.info.render, row=window.__tierCensus[t] ||= {calls:0,triangles:0}; row.calls=Math.max(row.calls,r.calls);row.triangles=Math.max(row.triangles,r.triangles); }}); });
  for (const tier of [1,3,4]) {
    await api.evalGame(tier => {
      const K = window.__KCA, g = K.game, h = g.world.query({kind:'hero'})[0];
      window.__testedTier = tier;
      h.fsm.go('idle'); h.invuln = 0;
      g.world.query({team:'enemies'}).forEach((e,i) => { e.brain=null; e.fsm.go('idle'); e.pos.x=h.pos.x+2+i*1.8; e.pos.z=(i%3-1)*.7; e.pos.y=0; e.vel.set?.(0,0,0); e.invuln=0; });
      K.debug.cast(1,tier);
    }, tier);
    for(let frame=0;frame<42;frame++) { if([9,15,22,32].includes(frame)) await api.frames(1,100,`tier${tier}`); else await api.advance(100); }
    await api.advance(3500);
    const row = await api.evalGame(tier => {
      const g=window.__KCA.game, gl=g.renderer.webgl.getContext();
      const hits=window.__tierHits.filter(h=>h.tier===tier), totals={};
      for(const h of hits) totals[h.target]=(totals[h.target]||0)+h.damage;
      return {tier,hits,totals,census:window.__tierCensus[tier],errors:window.__KCA.info().errors,badPrograms:g.renderer.webgl.info.programs.filter(p=>!gl.getProgramParameter(p.program,gl.LINK_STATUS)).map(p=>p.name)};
    }, tier);
    const expected=[0,4,8,16,24][tier];
    row.pass=Object.keys(row.totals).length>0 && Object.values(row.totals).every(v=>Math.abs(v-expected)<.001) && !row.errors.length && !row.badPrograms.length && row.census.triangles <= 1500000;
    evidence.push(row);
  }
  fs.writeFileSync(path.join(api.outDir,'all-tiers.json'),JSON.stringify(evidence,null,2));
  if(evidence.some(e=>!e.pass)) throw new Error('Tier validation failed: '+JSON.stringify(evidence));
};
