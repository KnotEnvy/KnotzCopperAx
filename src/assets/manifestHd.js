// HIGH-DETAIL stage assets (HD r34, docs/notes/hd-r34/foundation.md). ADDITIVE, ONE BLOCK PER STAGE: a stage team edits
// only its own `stageN` block. Everything here is loaded only when game.detail === 'high' (quality=high and the
// "Stage detail" option not set to Standard), only for the stage being played (fetch starts at the map interlude,
// the stage waits for it behind its black curtain), and it is evicted when another stage starts. On Low nothing in this
// file is ever fetched.
//
//   stageN: {
//     // HD VARIANT of an existing (Low) asset: on High, assets.gltf / instance / url(<assetId>) resolve to the HD file.
//     <assetId>: { hd: true,                  // → /assets/models/<assetId>.hd.glb   (or hd: '<same-origin url>')
//                  sidecars?: ['json'],       // tier-matched extra files → /assets/models/<assetId>.hd.json
//                                             //   (read with `await game.assets.sidecar(id, 'json')`)
//                  maxTexture?: 4096,         // texture cap for this HD file (default: the Low rule, 4096 for env_*)
//                  bytes?: N },               // optional size hint so the progress bar knows the total before headers
//     // HD-ONLY extra (set dressing that exists only on High): /assets/models/<assetId>.hd.glb (or only: '<url>').
//     // On Low, or when it fails, assets.gltf(<assetId>) resolves null WITHOUT a fetch (instance() → empty placeholder).
//     <assetId>: { only: true, maxTexture?, bytes? },
//   }
// A variant and its sidecars are all-or-nothing: if any HD file is missing, stalls or fails to parse, the Low files
// are used and ONE console warning is printed (never a console error). Every HD file name contains `.hd.` so the
// Low-unchanged proof (tools/hd/lowproof.mjs) can assert that Low never requests one.
export default {
  // stage1: { env_stage1_kit: { hd: true, sidecars: ['json'] } },
};
