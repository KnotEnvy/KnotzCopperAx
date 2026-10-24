# Wave C2 — critic board procedure

Three critics from three model families judge the SAME evidence pack, blind to who built the item and blind to each
other. Seats in C2 (no model judges its own team's item): Claude (Opus 5.5 medium, or Fable 5.1 when Opus's team built
the item), OpenAI (GPT-6.1 Sol medium, or GPT-6 Astra when Sol's team built it), and **Muse Spark 1.3** (high; Gemini
Argon is out of quota). Verdict = per-axis median of the three; PASS needs at least 2 of 3 seats at PASS plus blind
parity. The AI concept sheets in docs/refs/ are builder references only — never put them in a pack or blind pair
(blind refs stay shipped games from refs/REFERENCES.md). The orchestrator computes the board result
and updates the progress page — critics do NOT run `tools/progress.mjs`.

Project root: `/home/knotz2/code/KnotzCopperAx`. Dev server `http://127.0.0.1:5190` only. Never modify `src/`,
`blender/`, `public/` or another team's notes; never run Blender; kill only processes you start.

## 1. Evidence pack (QA runner, Haiku)
For each item, into `progress/qa/board-c2/<item>-r<N>/`:
- FRESH captures from the real game (never reuse builder images): the item-specific list in the runner's brief. Stills at
  1600x900; motion as `--frames 60 --step 33 --sheet --mp4` unless told otherwise. Read every `report.json`:
  `gpu` must be the RTX 5070; list any `pageErrors`/`consoleErrors`.
- `node tools/clipcheck.mjs <dir>` on every clip; keep the summary.
- Close-up crops (sharp, 2× nearest) of the exact region the item's last largest gap names, so critics who can't zoom
  can still judge detail.
- A blind comparison: `node tools/blindpair.mjs --ours <best still> --ref <ref1> --ref <ref2> --out
  progress/qa/board-c2/<item>-r<N>/blind` (refs from `refs/REFERENCES.md`: one modern-polish, one Golden Axe where
  relevant). Do NOT open key.json.
- Any numeric probe the brief names (run it, keep the JSON).
- `pack.json`: `{"item","round","images":[{"path","what"}] (≤ 8, most important first, PNG/JPG ≤ 9 MB, include
  blind/blind.png), "clips":[{"path","clipcheck":"freeze n · spike n · flash n · blank n"}], "probes":[{"name","path",
  "headline"}], "errors":[...], "key":"blind/key.json"}`. Describe in `what` only what the capture IS (URL, time,
  subject), never a judgement.

## 2. Critic (each seat)
Read `docs/CRITIC_PROTOCOL.md` (rubric, anti-leniency rules, PASS rule) and the item's design spec in
`docs/DESIGN.md`. Judge the pack. Seats that can run tools may take extra captures of their own (save under
`progress/qa/board-c2/<item>-r<N>/seat-<name>/`). For the blind comparison, write a 1–2 line judgement and a 1–10
polish score per tile (A, B, C…) BEFORE knowing which is ours; seats that can open files then read key.json and state
the result; the Gemini seat reports tile scores only and the orchestrator maps them.

Return ONE fenced ```json block:
`{"seat":"opus|astra|argon","item":"…","round":N,"verdict":"PASS|FAIL","scores":{"craft":n,"lighting_render":n,
"readability":n,"juice_feel":n,"fidelity_to_brief":n,"innovation":n},"avg":n,"blind_tiles":{"A":{"score":n,"note":"…"},…},
"blind_result":"ours below/equal/above each ref (if known)","largest_gap":"ONE concrete, actionable, verifiable problem",
"secondary_notes":["≤ 3"],"evidence":["paths you relied on"]}`
Ground every claim in a specific image/clip/probe. If you can't read small detail (text, fine texture) in an image,
say so instead of guessing.

## Seat swaps (no model judges its own team's work)
LLM judges tend to favour output from their own model. When a board seat's model built the item, that seat goes to
another strong model of the same family: Astra-built (stages) → GPT-6.1 Sol seat; Opus-built (enemy art, perf) →
Claude Fable 5.1 seat; Argon-built (bosses, AI) keeps Argon (no other strong Gemini) and the orchestrator notes it.

## Third seat while Gemini is out of quota (from 2026-10-20 ~22:00 UTC, ~4 days)
Gemini Argon hit its usage quota. The third seat is **Muse Code (muse-spark-1.3-contributor, reasoning high)**, a separate
model family. It reads evidence from disk, so it gets the normal file-path brief (`critic_prompt.mjs <item> <round> muse`).
Calibrated on ui-flow r5: Muse 7.0 vs board median 7.0 (Opus 7.17 / Astra 6.92 / Argon 7.0), same largest gap.
Combat items (bosses, enemies-ai) are now Opus-built → Fable seat replaces Opus there. Backup: gemini-3.8-flash-high.

## Pack lessons (round 1)
- Motion clips must show the thing being judged: warm past the stage intro banner (≈ --warm 8000) and use a scenario
  where attacks actually connect. A clip of the intro walk-in proves nothing about hit feel.
- Impact effects: capture from the moment of contact (0 ms) in 33 ms steps; the first 2–4 frames are where cores and
  flashes live. Use the builder's notes for the exact scenario/timing.
- Earth-magic pillars (hero spell) are not stage props — label them as such in `what` if they appear.
- Waiting for capture slots can take 20+ minutes when the machine is busy. Run captures in the FOREGROUND (Bash timeout up to
  600000 ms; re-run the wait if needed) and keep working until pack.json exists — never end the session while captures are
  queued or running in the background.
- In agent shells plain `node` can fail with an "fnm env" error. Use the absolute path
  `/home/knotz2/.local/share/fnm/aliases/default/bin/node` for every node command (capture, blindpair, crops via sharp).
- Never rerun a capture just to get a passing gate number. If a gate fails, keep the failing run in the pack (or its numbers in
  `notes`) next to any rerun, so seats see the spread. (mounts r11: in-stage smoke ratio 0.508 fail, rerun 0.489 pass.)
- Blind tiles from in-game frames must crop out the HUD (names, health bars, score) and any debug labels before compositing,
  or a seat can tell which tile is ours (enemies-art-3 r4: the Brann HUD gave it away).
- The blind tile for "ours" must not also appear unmodified elsewhere in the pack (as a still or inside a contact sheet).
  Use a different frame of the same capture for the blind tile, or leave that frame out of the pack (enemies-ai r9 and r10).
- Weapon/character packs: include frames where the item is NOT covered by hit flashes (wind-up, follow-through, idle at the
  game camera) as well as the contact frame; a still where the impact flash swallows the blade proves nothing about the
  blade (hero-weapons r2: all three seats lost Brann's blade under the flash).
- Hit-effect packs: the blind "ours" tile must be a light or heavy CONTACT frame from the real brawl (the item's main subject),
  not a magic or fire motif frame (vfx-hitfx r9 used a magic_fire +165 ms puff for the blind tile).
- Pack lesson (hitfx r12): the runner left the blind source folder inside the pack dir and wrote "the core-light frame is the
  blind source" in pack.json notes — critics read pack.json. Blind sources live outside the pack dir; pack.json never names them.
- Pack lessons (r13, 2026-10-24):
  - UI: a "both READY" select frame must show BOTH READY plaques and no leftover toast (ui r13's flow frame showed 1P only
    plus the duplicate-pick toast) — check the frame before listing it.
  - AI: crowd-AI clips must use MELEE-ONLY hero bots and 4 s windows (r12 clips were half hero spell spam, ~1 s of foe melee),
    and include a deliberate pinned-hero sequence so the outer-side veto is exercised.
  - Characters: every "profile"/"back" view must be verified to have actually rotated (seraphine r10's yaw/spin params did not
    apply, so the pack hid the worst angles; `yaw=90&spin=0` worked for the Opus seat). Compare silhouettes before listing.
