# Blueprint template

Copy into `docs/notes/blueprints/<asset>.md` before writing code. Keep it short: tables over prose. The orchestrator or
your teammates review it before the build starts.

## Character blueprint

```markdown
# <asset id> — blueprint (round, builder)
TARGET READ (one sentence, stage camera 1600x900): e.g. "a huge green ogre whose face, tusks and belly read before his gear".
IDENTITY KEEPS (owner): e.g. clean-shaven; long black mane; crimson tartan kilt. (Never change these without the owner.)
REFERENCES: docs/refs/c2/... (what each one is FOR: volume, face planes, palette; and what to IGNORE in it).
PREVIOUS FAILURES (from boards/owner): e.g. "mane = wax slab", "fur = popcorn pellets", "white rim halo".

GLOBAL: height <m> · facing +Z (glTF) · A-pose · rig = ARCHITECTURE §2 (+ optional chains: hair_/beard_/cape_/kilt_)
BUDGET: total <= <N> tris (hero/boss 75k; leave perf headroom; see engine-checks §Perf) · atlas 2048² ×3 (+ separate
card sheet if hair/fur cards)

| part | parent bone(s) | attach rule | method | tris | material / value group | notes |
|---|---|---|---|---|---|---|
| body | all | — | SDF sculpt → decimate LO | 22k | skin (L* ~50) | V-taper, hands 4.8k |
| head/face | head, jaw | joined to body | SDF + face chart 3× texel | 6k | skin | brow, eyes deep, scars painted |
| mane | head (+hair_1..N) | roots buried ≥ 5 mm in scalp shell | card/shell locks, 8-12 big locks | 10k | hair (L* ~20, rough .7) | no wax sheen |
| pauldron L/R | clavicle/upperarm | pelt sits ON the deltoid, 0 gap | layered tapered tufts | 5k each | fur (cream) | reads in SIDE view |
| ... |

FORM TARGETS (hair/fur/organic parts; measurable, checked on sheet_head/sheet_clay):
- crown clearance off the skull: <mm> (e.g. 15-30 mm at the crown, 0 at the hairline)
- lock width ratio widest:narrowest ≈ 3:1; lengths vary; count <N>; layered short-over-long
- visible scalp / under-shell from front, profile, back: none
- texels per lock at the atlas size: ≥ <N> px across (else a shared strand strip)
- UNDER-VOLUME (hidden support shell) listed separately from the VISIBLE locks
- rejection test: "reject if any of the failed-shell gallery shows (petals, tubes, hollow arches, scalp cap, equal curtains)"

SOCKETS: socket_hand_R (main grip), socket_hand_L, socket_back, any FX empties (SOCKET_<name>).
SPRINGS: which chains, which profile entries (src/anim/profiles.js), limits.
VALUE GROUPS (greyscale): >= 4 separated groups at game distance (ART_PIPELINE §4.1).
RISKS + CHECKS: e.g. "pauldron vs upper arm in run → skinCheck run + side capture", "mane vs sword carry → Duel idle".
```

## Gear / weapon / prop blueprint

```markdown
# <asset id> — blueprint
TARGET READ · REFERENCES · PREVIOUS FAILURES
GLOBAL: units m · grip at origin, blade/haft along +Y (weapons) · budget <N> tris · atlas 1024-2048

| part | parent | pivot / attach | method (primitives + modifiers / sculpt) | tris | material |
|---|---|---|---|---|---|
| head | haft | penetrates haft ≥ 5 mm | box → bevel (MITER_ARC, harden normals) + weighted normal | 3k | stone + iron bands |

NODES: grip_main (origin), grip_offhand, blade_tip / SOCKET_* empties the engine reads by name.
```

Rules of thumb for the attach column: a child part must touch or penetrate its parent (qa_model.py flags anything
farther than 3 mm). Cards and tufts root INSIDE the shell they grow from. Plates sit ON the surface with a thickness.
