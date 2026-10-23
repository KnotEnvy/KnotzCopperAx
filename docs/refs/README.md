# Concept reference images (AI-generated, reference only)

Since Wave C2 the orchestrator generates concept reference sheets with **GPT-6.1 Sol (reasoning low) and its built-in
image generator**, saved under `docs/refs/<wave>/<group>/<id>.png` next to an `<id>.prompt.txt` holding the exact
prompt. The orchestrator reviews every image before builders see it; images that contradict DESIGN.md go to
`_rejected/`.

Rules for builders:
- **Reference only.** Never ship these images or paste them into textures, decals or UI. Build the asset in Blender /
  shaders / code as usual. They show what the board means by shape language, proportions, materials and value
  separation.
- DESIGN.md wins over a reference when they disagree (e.g. names, colours, hero heights). Don't copy text, logos or
  watermark-like artefacts.
- Match the reference at **game-camera distance first** (silhouette, value groups, big forms), then the close-up.
- Mention the reference you used in your notes section and in the final JSON (`refs_used`), so the board can be told.
- Need a different angle or a new subject? List it in your final JSON as `refs_wanted` (subject + what it should show);
  the orchestrator generates it for the next round.

The manifest of every generated sheet is `docs/refs/<wave>/manifest.json`.
