// QA r1: independent diagnosis of public/assets/models/hero_brann.glb in the running engine.
//   node tools/capture.mjs --url "/?mode=showcase&what=hero&id=brann&spin=0&yaw=35" --scenario progress/qa/qa_glb.mjs --sheet --out ...
import fs from 'node:fs';
import path from 'node:path';
export default async (api) => {
  const out = {};
  out.source = await api.evalGame(() => window.__KCA.showcase.source());
  // Fresh, never-animated instance: bind pose vs node rest pose, and where hand-weighted vertices really are.
  out.fresh = await api.evalGame(async () => {
    const k = window.__KCA, g = k.game;
    const { registries } = await import('/src/core/registries.js');
    const def = await registries.heroes.load('brann');
    const m = await g.assets.character(def);
    const root = m.root; root.updateMatrixWorld(true);
    let mesh = null; root.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
    const sk = mesh.skeleton;
    const THREE = await import('three');
    // rest == bind?  bindMatrixInverse · bone.matrixWorld · boneInverse ≈ identity (relative to mesh world)
    let worstBind = 0, worstBone = null;
    const I = new THREE.Matrix4(), M = new THREE.Matrix4(), meshInv = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
    sk.bones.forEach((b, i) => {
      M.multiplyMatrices(meshInv, b.matrixWorld).multiply(sk.boneInverses[i]);
      M.premultiply(mesh.bindMatrixInverse).premultiply(mesh.bindMatrix); // bindMatrix is usually mesh-local identity
      let e = 0; for (let j = 0; j < 16; j++) e = Math.max(e, Math.abs(M.elements[j] - I.elements[j]));
      if (e > worstBind) { worstBind = e; worstBone = b.name; }
    });
    // per top-bone vertex bounding boxes (mesh space) for hand bones + bone positions
    const pos = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight;
    const boxes = {}; const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      let kk = 0, w = -1; for (let j = 0; j < 4; j++) { const ww = sw.getComponent(i, j); if (ww > w) { w = ww; kk = si.getComponent(i, j); } }
      const name = sk.bones[kk].name;
      if (!/hand|thigh|shin|foot|toe/.test(name)) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
      const b = boxes[name] || (boxes[name] = { n: 0, min: [9, 9, 9], max: [-9, -9, -9], farFromJoint: 0 });
      b.n++; for (let c = 0; c < 3; c++) { b.min[c] = Math.min(b.min[c], v.getComponent(c)); b.max[c] = Math.max(b.max[c], v.getComponent(c)); }
      const jp = new THREE.Vector3().setFromMatrixPosition(sk.bones[kk].matrixWorld).applyMatrix4(meshInv);
      if (jp.distanceTo(v) > 0.6) b.farFromJoint++;
    }
    const joints = {};
    for (const n of ['hand_L', 'hand_R', 'thigh_L', 'shin_L', 'foot_L']) { const b = sk.bones.find((x) => x.name === n); const p = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(meshInv); joints[n] = p.toArray().map((x) => +x.toFixed(3)); }
    for (const b of Object.values(boxes)) { b.min = b.min.map((x) => +x.toFixed(2)); b.max = b.max.map((x) => +x.toFixed(2)); }
    return { mesh: mesh.name, verts: pos.count, bones: sk.bones.length, worstBindErr: +worstBind.toFixed(5), worstBone, boxes, joints };
  });
  api.log(JSON.stringify(out.fresh));
  out.skin = {};
  for (const clip of ['idle', 'walk', 'light_1', 'run', 'taunt']) {
    await api.evalGame((c) => window.__KCA.showcase.play(c, { fade: 0 }), clip);
    await api.advance(300);
    out.skin[clip] = await api.evalGame(() => window.__KCA.debug.skinCheck(window.__KCA.showcase.actor));
    await api.frames(1, 16, 'glb_' + clip);
  }
  api.log(JSON.stringify(out.skin));
  fs.writeFileSync(path.join(api.outDir, 'glb.json'), JSON.stringify(out, null, 1));
};
