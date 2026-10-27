---
name: kca-model-builder
description: KnotzCopperAx workflow for building or improving a 3D game model in Blender (heroes, bosses, enemies, weapons, gear, props) — blueprint first, parametric bpy build script, automated Blender QA (qa_model.py: floating parts, normals, UV padding, tris per part, picture sheets), then in-engine checks (validate-glb, skinCheck, Duel/stage captures, perf tiers). Use whenever an agent plans, scripts, bakes, reviews or fixes a KCA model or a part of one.
---
# KCA model builder

The house method for 3D models on KnotzCopperAx. It combines what 18 rounds of building taught us (`docs/notes/*.md`,
critic boards) with a blueprint → script → automated QA loop. Read `docs/ART_PIPELINE.md` (commands, budgets, library
map, value blocking, weighting rules, new-character recipe) and `docs/ARCHITECTURE.md` §1-§3 (world axes, rig contract,
animation contract): they are the source of truth. This skill tells you how to WORK.

## The loop (do the stages in order; each has an exit check)

**1. Blueprint** (before any code) → write `docs/notes/blueprints/<asset>.md` from `references/blueprint-template.md`.
Name the target read (one sentence: what a player must see at the stage camera), the references, the parts list with
attachments, per-part triangle budget, material/value groups, sockets, and the failure modes from earlier boards.
*Exit:* every part has a parent, an attachment rule, a budget and a construction method. The method is chosen from the
lessons, e.g. hair, fur and beards are cards or shells, never SDF clumps.

**2. Build script** → follow `references/build-script-rules.md`: one `CONFIG` dict at the top, one function per part,
deterministic (seeded), `--preview`/`--fast`/`--release` modes, only additive opt-in changes in shared `blender/lib/**`.
*Exit:* a `--preview` run produces geometry with no Python errors, through `tools/blender-run.mjs` only.

**3. Blender QA loop** (minutes, not hours). Export a preview GLB (or the release GLB), then run:
```
node tools/blender-run.mjs --what "qa <asset> preview" --owner <item> --mem-mb 6000 -- \
  -b --factory-startup -P .claude/skills/kca-model-builder/scripts/qa_model.py -- \
  --glb <file.glb> --out progress/qa/model/<asset>[/<iter>] [--max-tris N] [--tex 2048]
```
It writes `qa.json` (PASS/WARN/FAIL checks; Blender exits 1 on FAIL) and `sheet_tex.png`, `sheet_clay.png` (floating parts in red), `sheet_head.png`
and `uv_padding.png`. LOOK at the sheets. *Exit:* no FAIL. Every WARN is fixed or explained in your notes. The head and
clay sheets match the blueprint's target read. Fix with small CONFIG diffs, not rewrites. Read `references/qa-guide.md`
for what each check means and which warnings are expected (for example, hair-card sheets stack UVs on purpose).

**Part edits** (changing ONE part of a shipped model, e.g. a mane or pauldrons): snapshot the donor GLB + master
textures first (`progress/tmp/<asset>_<round>/baseline/`), build ONLY the owned part (`--base-glb <donor> --base-textures
<dir> --out <scratch>`, the pattern in build_hero_brann.py), keep every other triangle, weight and normal, and audit it
(every surviving triangle matches the donor; max position delta ≈ 0). The preview must contain the part you are changing
(Brann's `--preview head` shows only the SDF scalp, not the groom). Promote to public/ only if it is clearly better in the
game; otherwise keep the candidate in scratch and report.

**4. Release bake** — ONE release per round. Validate: `node tools/validate-glb.mjs <glb>` (heroes/bosses ≤ 75k tris,
weapons 3k unless the brief says otherwise). Re-run qa_model.py on the release GLB.

**5. In-engine checks** (the only judgement that counts: in-game light, rim and tonemap differ from Blender) →
`references/engine-checks.md`: showcase sheets, `__KCA.debug.skinCheck()` over the gameplay clips, Duel for heroes,
the stage camera at 1600x900, the select/intro screen, and a perf A/B against the right tier.

**6. Hand-off** → notes section in the item's notes file (what changed, why, QA numbers, before/after panel paths, known
issues), progress update, kill your processes, and the json block your brief asks for.

## Hard rules
- Blender ONLY through `tools/blender-run.mjs` (3-slot cap, memory gate, GPU turn-taking with captures). Never call
  `blender` directly, never bypass a "waiting"/"queued" state. ONE Blender job of your own at a time.
- Captures ONLY through `tools/capture.mjs` (shared Xvfb, real GPU). At most 2 of your own at a time.
- Keep the rig contract (bone names/hierarchy, A-pose, facing +Z in glTF, sockets, grip nodes, spring chains): every
  clip in `src/anim/clips` and the mount/ride clips depend on it. Clips are code, not baked into the GLB.
- Shared code (`blender/lib/**`, `src/anim/*`, `src/render/characterLook.js`): additive and opt-in only, with the old
  default unchanged. Note every such change in your notes.
- Don't edit files outside your brief's ownership list. Git: hands off unless your brief says otherwise.
- Perf tiers (owner, 2026-10-26): **Low** = GTX 1650 Ti, ≤ 12 ms per stage × phase (achieved; must stay). **High** = RTX 4080
  class baseline. See `references/engine-checks.md` §Perf.

## What the first test showed (2026-10-26, Brann mane)
The loop made builds cleaner, faster and safer: 0 debris/degenerate/floating, 20 s targeted builds, body untouched, and
the in-engine gate stopped a non-improvement from shipping. It did NOT by itself make the hair look better. Visual design
is the bottleneck: plan forms against the failure gallery in character-lessons.md, and use specialists and reference
images for the hard parts.

## References
- `references/blueprint-template.md`: the blueprint (character and gear/prop variants).
- `references/build-script-rules.md`: script structure, transform hygiene, sockets, Blender 5.2 API notes.
- `references/character-lessons.md`: what failed and what worked on our heroes and bosses (read before planning hair,
  fur, faces, skin weights, materials).
- `references/qa-guide.md`: qa_model.py checks, thresholds, expected warnings, how to read the sheets.
- `references/engine-checks.md`: validate, skinCheck, capture URLs, Duel, perf tiers, evidence panels.
