// Stage-scoped teardown for boss encounters (private helper; catch-up r35).
// An encounter's helper systems, bus scopes and combat hooks used to end only on their own happy path (last KO, finale
// done, rider removed). A quit or stage change mid-fight never reaches it — world.clear() detaches the actors without
// marking them removed, and game.clearTimers() drops the game.wait() the intro / finale was sitting on — so they kept
// running against dead actors (and the next boss inherited a stale camera mode, pre-hit hook or magic lock).
//   const off = onStageReset(game, fn)   fn runs once at the next StageRunner.resetStage(); off() when the encounter
//                                        ended by itself (then fn is not called).
// The list lives on the game object (game._stageTeardown, drained by resetStage) so game/StageRunner.js needs no import
// from enemies/** (a broken boss file must only break boss waves).
export function onStageReset(game, fn) {
  if (!game || typeof fn !== 'function') return () => {};
  const set = game._stageTeardown || (game._stageTeardown = new Set());
  set.add(fn);
  return () => { set.delete(fn); };
}
