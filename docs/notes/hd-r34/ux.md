# HD r34 — Options "Stage detail" row + HD loading bar (UX child)

Files: `src/ui/screens/options.js`, `src/ui/hdLoading.js` (new), `src/ui/UI.js` (mounts `new HdLoading(game)`), `src/ui/styles.js` (locked-row rule).

## Options row
- "Stage detail" under "Graphics": High / Standard (`Settings.detail` 'high' | 'low'; a missing value is treated as 'high').
- Graphics = Low → row shows "Standard", greyed, arrows hidden, ◂▸ ignored (soft "back" click). The saved `detail` is untouched, so switching Graphics back to High restores it.
- " · on reload" when the saved *effective* detail (low if quality low or detail low) differs from the value at screen open.
- close(): if quality or effective detail changed (and not capture mode) → `location.replace` with `?quality=` and, when detail changed, `&detail=` — same mechanism as Graphics.
- Keyboard/gamepad unchanged (▴▾ rows, ◂▸ change, LIGHT/JUMP cycles, HEAVY/DODGE/START back).

## HD loading bar (`src/ui/hdLoading.js`)
- Listens to `game.bus` `assets:progress` only when the effective tier is high (`game.detail`, falling back to `game.quality.name`). On Low: no listener, no DOM, no `<style>`.
- Appears only after 400 ms of loading; DOM + style are created on first show, on `document.body` (z-index 41, above `#kca-warm-curtain` at 40; the UI root is z-index 5 so it cannot live inside it). Removed ~380 ms after done/error. `error` is silent. 90 s stale timer hides it if the engine never sends done.
- Label "Loading high-detail stage", "35 / 118 MB"; indeterminate shimmer when `total` is 0 (shows `NN MB` if loaded > 0). Scales with the UI zoom (≥ 1600x900 → 1440p).

## Test hook (inert unless called)
`__KCA.debug.fakeHdProgress(ms = 6000 | { ms, hold, total, stage })` runs a synthetic 0→100 % through the bus with the black curtain up (`warmCurtain`). `hold: 0.3` parks at 30 %; `fakeHdProgress(false)` emits `done` and lifts the curtain. `total: 0` → indeterminate. URL `&fakehd=<ms>` starts one ~1.2 s after UI mount. On Low nothing listens, so it shows nothing.

Capture example: `--url "/?mode=stage&stage=1&p1=brann&quality=high" --eval "(async()=>{await __KCA.debug.fakeHdProgress({ms:1500,hold:0.3}); await new Promise(r=>setTimeout(r,2400));})()"`.

## NEEDS FROM ENGINE
none (relies on `game.detail` when present; falls back to quality otherwise).
