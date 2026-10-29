# Environments r32 — completed after Stage3

One build and one fix per scene completed on environments-r32. No pushes or branch switches. Strict board PASS requires every axis≥8 plus the modern-reference blind gate; both scenes remain FAIL despite higher aggregate scores.

| Scene | Old board | Board1 | Final | Final Low max, ≈1650Ti | Native2560×1440 High, RTX5070 |
|---|---:|---:|---:|---:|---:|
| Stage5 Throne of Coils | 5.00 | 6.00 (r2) | 6.83 FAIL (r3) | 9.19ms | 1.89ms |
| Stage3 Eaglespine Skies | 5.75 | 6.38 (r3) | 6.54 FAIL (r4) | 8.24ms | 1.77ms |

Final all-stage Low maximum9.19ms; every required phase is below12ms. High values verify actual drawing-buffer resolution. Earlier Stage5 1.37ms used1967×1106 and is superseded by native1440p validation. Low uses shipped preset/render scale. Gates: progress/tmp/env-r32-stage3-fix-integration/evidence/perf-summary.json.

Stage5: replaced neon/mirror floor response with dark grout and rough stone, improved hall/throne lighting, added carved serpent modules and stage-local wear, restored readable crate/urn materials without changing loot or gameplay. Remaining: coarse block faces/straplike throne relief, repeated slabs/bays, dark niches, mottled procedural wear;14unchanged donor modules retain inherited QA defects. Both final five-seat board and full combined runtime/HDR/asset/perf gates complete.

Before/after: [throne](/home/knotz2/code/KnotzCopperAx/progress/shots/stage5-env/env-r32-fix-release/panels/throne.png), [crate](/home/knotz2/code/KnotzCopperAx/progress/shots/stage5-env/env-r32-fix-release/panels/crate.png). [Release handoff](/home/knotz2/code/KnotzCopperAx/progress/tmp/env-r32-stage5-fix-integration/HANDOFF.md).

Stage3: cool cloud/spire depth, darker grouped feather forms and vane/overlap response, a brighter spine through lighting, smoother weathered arch and a visible keep with connected foundation. Ground, actors, motion and92warninglipcard buffers preserved; atlas luminance bounds pass. Remaining: repeated rigid feather rows/comb-like wing, ringed neck and simple keep/arch forms. No second fix.

Before/after: [screens](/home/knotz2/code/KnotzCopperAx/progress/shots/stage3-env/env-r32-fix-release/panels/screens_2P_before_after.png), [keep foundation](/home/knotz2/code/KnotzCopperAx/progress/shots/stage3-env/env-r32-fix-release/panels/keep-foundation-refinement.png). [Release handoff](/home/knotz2/code/KnotzCopperAx/progress/tmp/env-r32-stage3-fix-integration/HANDOFF.md).

Stage3 used the same four critics on both boards: Sonnet,Opus,Sol,Terra, allmedium; PASS threshold3/4, actual0. Luna failed to complete r3 afterfourattempts. Perownerinstruction it received exactlyonefreshlean r4attempt, savedapartialvote but skippedrequiredLow/grayscaleimage after an incorrectmissingpathlookup; partialJSON preserved and excluded. No Astra critic or model substitution. Stage5 retainedallfivecritics,includingLuna.

Scores use board_median.mjs: per-axis medians, then mean ofsixaxis medians; forfourseats eachmedian averagesmiddletwo. Rawvotes unchanged. Motion evidence is sampled; some Stage3r4 MP4s accelerate sample timing, disclosed inpack. Archcropwasmispositioned; criticsreviewedcorrectfullframe. No continuous-motion certification.

## Live hashes

| File | SHA256 |
|---|---|
| Stage5 supplement | b5e9f4c612b3a4a712f6c22a4a07321687f518b661f0bdc314465275638d5496 |
| Stage5 unchanged donor | 9744a71bf38fc9ff85b34442ee71a33c9f1dc91dd200b7a07c599623ef9d944b |
| Stage3 unchanged eagle GLB | 7b9235f4d5b7dc4a8c2d89e89e071b1b69ca0870aa298ceb2dd0673010d9aac0 |
| Stage3 stage3.js | 4e1226018c0f8eba93e83600c26db4c19b72bba77980a067510a107c74babb87 |
| Stage3 sky.js | 1289da7b57be6e539d4c528fd7aa9053ca8df0e09117d813ccfe30a56719e926 |
| Stage3 feathers.js | 28c052e3c0f23105e456151b6328f6bfbfe93bc7db04106ce2ed211f09250a1c |
| Stage3 eagle.js | 1ad8fa06b20023527af0a32cc495553ea27f73806803bfb1aad902cf96e252cd |

FullStage5source hashes: progress/tmp/env-r32-stage5-fix-integration/release-live-manifest.json. FullStage3source hashes: progress/tmp/env-r32-stage3-fix-integration/release-source-manifest.json.

## Checkpoints

Stage5 build d58a78012c1de663bb7a584fe3411883639dcd47; firstboard fc7e49a65ca7efd48980369127bc19329714aba2; fix5a066d725522b826cb00d80aa6fe0b91ab2268d9; finalboardc88cac23f64ea4478f63b84627f3c62e97c9e3d7.

Stage3 build2d7c4dd1c8ea171733bbf0f1c82bb74e0e38742e; firstboarda1914bae466c9ad005176a79aa1be481dc16c123; fix935ae1e06a9aa50d81a886b8b6bfe2260d4d2c6d. Closingfinalboard/report checkpoint is the commit titled “Close environments r32 with Stage 3 final board at 6.54”, authored alongside this report; its SHA is returned in the final handback.

Every checkpoint ends with exact Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>.

## Scope and cleanup

Stage4,Stage2,bonus-camp: **not started (owner stopped the round after Stage3)**. No further work scheduled. No owner decision pending.

:5190 left running PID1031119; no listeners on5191–5193 and no owned capture/perf/Blender processes at closingaudit. All prior child tasks completed; closingcommitter is the final child, verified on its completion before finalhandback. QA/capture artifacts remainlocal; no large evidencepack committed. Repeated externalserver/GPU/network interruptions and retries remain documented inhandoffs. One early Sol doctor.mjs diagnostic directlyinvokedBlender, recorded as a process violation; no assetbuild resulted and subsequent briefs banneddoctor.
