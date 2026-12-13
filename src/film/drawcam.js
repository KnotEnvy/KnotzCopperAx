// film/trailer-v1 — the camera a frame is DRAWN with (H1's director camera), rebuilt from cameraRig.filmCam so that code
// running before CameraRig.render (vfx at order 60, the sim's own ticks) can face or project with it. null off-film or
// with no director camera set. Visual only.
import * as THREE from 'three';
import { FILM } from './flags.js';

const cam = new THREE.PerspectiveCamera();
export function filmDrawCam(game) {
  if (!FILM.on || !game) return null;
  const rig = game.cameraRig, f = rig && rig.filmCam, gc = game.camera;
  if (!f || !f.pos || !f.look || !gc) return null;
  cam.fov = f.fov ?? gc.fov; cam.near = f.near ?? gc.near; cam.far = gc.far; cam.aspect = gc.aspect; cam.updateProjectionMatrix();
  cam.position.set(f.pos[0], f.pos[1], f.pos[2]); cam.up.set(0, 1, 0); cam.lookAt(f.look[0], f.look[1], f.look[2]);
  if (f.roll) cam.rotateZ(f.roll * Math.PI / 180);
  cam.updateMatrixWorld(true);
  return cam;
}
