## perfbench 1920x1080 High, quiet machine, two passes (same build; ≈1650 Ti = est × 9.58)
| stage | phase | GPU 5070 ms p1/p2 | ≈1650 Ti ms p1/p2 | Δ% | clean n | JS p50 / p99 / max ms raw (p1/p2) | JS max laptop-norm | >50 raw | calls | tris k | passPx | od mean/p95 | alloc KB/f | new prog |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | reveal | 0.78/0.79 | 7.47/7.57 | 1.3 | clean20/clean20 | 1.2/1.3 / 6.1/6 / 6.4/6.2 | 6.4/6.2 | 0/0 | 133 | 576 | 8.94 | 2.55/6 | 206.2/205.8 | 0 |
| 1 | combat | 0.84/0.84 | 8.04/8.04 | 0.0 | clean20/clean20 | 5.6/6.5 / 37.3/35.9 / 38.7/43 | 38.7/44.6 | 0/0 | 141 | 620 | 8.94 | 2.65/6 | 149.2/154.8 | 0 |
| 1 | cast | 0.87/0.86 | 8.33/8.24 | 1.1 | clean20/clean20 | 1.2/1.3 / 26.6/25.9 / 26.6/25.9 | 26.6/25.9 | 0/0 | 155 | 678 | 8.94 | 2.93/7 | 163.4/154 | 0 |
| 1 | boss | 0.94/0.94 | 9/9 | 0.0 | clean20/clean20 | 5.7/5.9 / 36.6/20.3 / 41.9/21.8 | 43.5/21.8 | 0/0 | 151 | 676 | 8.94 | 2.93/6 | 183.8/173.1 | 0 |
| 2 | reveal | 0.83/0.83 | 7.95/7.95 | 0.0 | clean20/clean20 | 1.7/1.7 / 16.9/16.1 / 17.4/18.4 | 17.4/18.4 | 0/0 | 124 | 586 | 8.94 | 2.19/4 | 236.2/252.2 | 0 |
| 2 | combat | 0.89/0.89 | 8.52/8.52 | 0.0 | clean20/clean20 | 8.9/8.7 / 27.3/32.9 / 113/114 | 117.2/114 | 1/1 | 139 | 617 | 8.94 | 1.9/4 | 248.4/266.2 | 0 |
| 2 | cast | 1.15/1.15 | 11.01/11.01 | 0.0 | clean20/clean20 | 11.4/11.4 / 108.8/106.7 / 108.8/106.7 | 112.8/110.7 | 1/1 | 157 | 690 | 8.94 | 2.7/6 | 292.4/302.7 | 0 |
| 2 | boss | 0.98/0.98 | 9.38/9.38 | 0.0 | clean20/clean20 | 6.2/5.9 / 22.1/30.1 / 33.8/31.4 | 33.8/31.4 | 0/0 | 151 | 684 | 8.94 | 2.48/5 | 210.2/233.2 | 0 |
| 3 | reveal | 0.97/0.97 | 9.29/9.29 | 0.0 | clean20/clean20 | 1/1.1 / 11.3/10.9 / 15.8/10.9 | 15.8/10.9 | 0/0 | 62 | 313 | 7.94 | 2.74/6 | 159.6/161.1 | 0 |
| 3 | combat | 0.94/0.89 | 9/8.52 | 5.5 | clean20/clean20 | 5.1/5.2 / 22.6/24.2 / 29.3/36.2 | 29.3/37.5 | 0/0 | 75 | 367 | 7.94 | 2.65/5 | 172.2/197.8 | 0 |
| 3 | cast | 1.04/1.01 | 9.96/9.67 | 3.0 | clean20/clean20 | 1.1/1.1 / 24.5/30.2 / 24.5/30.2 | 24.5/30.2 | 0/0 | 83 | 435 | 7.94 | 3.18/6 | 184.3/157.1 | 0 |
| 3 | boss | 0.79/0.9 | 7.57/8.62 | 13.0 | clean20/clean20 | 5.4/5.6 / 22.2/16 / 22.5/18.4 | 22.5/18.4 | 0/0 | 71 | 367 | 8.94 | 2.46/5 | 142.4/160.2 | 0 |
| 4 | reveal | 0.79/0.8 | 7.57/7.66 | 1.2 | clean20/clean20 | 1.2/1.2 / 15.3/18.4 / 15.9/18.8 | 15.9/19.5 | 0/0 | 104 | 1261 | 8.94 | 2.26/5 | 191.7/200.1 | 0 |
| 4 | combat | 0.9/0.9 | 8.62/8.62 | 0.0 | clean20/clean20 | 8.1/8.1 / 44.6/41.7 / 45.6/55.9 | 47.3/55.9 | 0/1 | 139 | 1400 | 8.94 | 2.25/5 | 837.7/867.5 | 0 |
| 4 | cast | 0.89/0.89 | 8.52/8.52 | 0.0 | clean20/clean20 | 2/2.1 / 33.2/36.9 / 33.2/36.9 | 33.2/38.3 | 0/0 | 126 | 1323 | 8.94 | 2.37/5 | 835.3/800.3 | 0 |
| 4 | boss | 1/1 | 9.58/9.58 | 0.0 | clean20/clean20 | 5.7/5.3 / 19.1/21.1 / 20.1/22.7 | 20.8/23.5 | 0/0 | 122 | 1440 | 8.94 | 2.26/5 | 760.8/742.5 | 0 |
| 5 | reveal | 0.87/0.88 | 8.33/8.43 | 1.2 | clean20/clean20 | 1.2/1.2 / 5/4.9 / 5.4/5.4 | 5.2/5.6 | 0/0 | 104 | 789 | 8.94 | 1.64/3 | 203.7/199.4 | 0 |
| 5 | combat | 0.94/0.94 | 9/9 | 0.0 | clean20/clean20 | 5.4/5.2 / 20.4/31.2 / 31.8/35.5 | 31.8/35.5 | 0/0 | 129 | 907 | 9.94 | 1.7/4 | 205.3/204 | 0 |
| 5 | cast | 1/1.01 | 9.58/9.67 | 0.9 | clean20/clean20 | 1.4/1.4 / 20.2/20.8 / 20.2/20.8 | 20.2/20.8 | 0/0 | 140 | 962 | 9.94 | 1.86/4 | 215.5/228.3 | 0 |
| 5 | boss | 1.08/1.09 | 10.34/10.44 | 1.0 | clean20/clean20 | 6.7/9.5 / 31.8/20.5 / 35.4/24.7 | 35.4/24.7 | 0/0 | 133 | 984 | 8.94 | 2.24/5 | 196.8/243.6 | 0 |

worst ≈1650 Ti cell 11.01 ms · pass-to-pass |Δ| median 0.0 % max 13.0 % over 20 cells

### JS frames > 50 ms raw (attribution: top systems · rsub = patch/freeze/guard/scans/draw ms)
- S2 combat: 113 ms (sim 0.3 render 112.7) frame 16 · renderer.render 112 world.render 0 input.update 0 · rsub 0/0.1/0/0/112.3
- S2 combat: 114 ms (sim 0.3 render 113.7) frame 16 · renderer.render 113 world.render 0 ai.update 0 · rsub 0/0/0/0/113.3
- S2 cast: 108.8 ms (sim 0 render 108.8) frame 18 · magic.render 94 renderer.render 14 world.render 0 · rsub 0/0.1/0/0/13.7
- S2 cast: 106.7 ms (sim 0 render 106.7) frame 18 · magic.render 93 renderer.render 13 world.render 0 · rsub 0/0.1/0/0/13.3
- S4 combat: 55.9 ms (sim 0.3 render 55.6) frame 31 · renderer.render 55 world.render 1 vfx.render 0 · rsub 0/0/0/0/54.6

## realtime bench (/?mode=bench, 1600x900 High, DRS on) — median / 1%-low / worst ms
### rt_bench1: exclusive=True error=None
- S1 combat 16.7/29.2/w33 js1.7 | cast 16.7/16.8/w17 js1.8 | boss 16.7/16.8/w17 js2.1 | drs [1, 1] | cpu× {'combat': 2.14, 'cast': 2.14, 'boss': 2.14}
- S2 combat 16.7/20.9/w33 js1.7 | cast 16.7/16.8/w17 js1.9 | boss 16.7/16.8/w17 js2.8 | drs [1, 1] | cpu× {'combat': 2.14, 'cast': 2.22, 'boss': 2.14}
- S3 combat 16.7/16.8/w17 js1.4 | cast 16.7/16.8/w17 js1.4 | boss 16.7/16.8/w17 js2.2 | drs [1, 1] | cpu× {'combat': 2.22, 'cast': 2.14, 'boss': 2.14}
    spike between 418 ms prog+0 drs  
    spike between 444 ms prog+0 drs  
- S4 combat 16.7/16.8/w17 js1.6 | cast 16.7/16.8/w17 js1.6 | boss 16.7/20.9/w33 js2.2 | drs [1, 1] | cpu× {'combat': 2.22, 'cast': 2.14, 'boss': 2.22}
- S5 combat 16.7/16.8/w17 js1.9 | cast 16.7/16.8/w17 js1.6 | boss 16.7/16.8/w17 js2 | drs [1, 1] | cpu× {'combat': 2.22, 'cast': 2.22, 'boss': 2.22}
### rt_bench2: exclusive=True error=None
- S1 combat 16.7/16.8/w17 js1.8 | cast 16.7/16.8/w17 js1.9 | boss 16.7/16.8/w17 js1.9 | drs [1, 1] | cpu× {'combat': 2.14, 'cast': 2.22, 'boss': 2.14}
- S2 combat 16.7/20.9/w33 js1.9 | cast 16.7/25/w33 js2 | boss 16.7/16.8/w17 js2.5 | drs [1, 1] | cpu× {'combat': 2.22, 'cast': 2.14, 'boss': 2.14}
- S3 combat 16.7/16.8/w17 js1.5 | cast 16.7/16.8/w17 js1.5 | boss 16.7/16.8/w17 js2.1 | drs [1, 1] | cpu× {'combat': 2.14, 'cast': 2.14, 'boss': 2.14}
    spike between 432 ms prog+0 drs  
    spike between 444 ms prog+0 drs  
- S4 combat 16.7/16.8/w17 js1.7 | cast 16.7/16.8/w17 js1.5 | boss 16.7/33.4/w67 js2 | drs [1, 1] | cpu× {'combat': 2.22, 'cast': 2.14, 'boss': 2.14}
- S5 combat 16.7/18.9/w33 js1.9 | cast 16.7/16.8/w17 js2 | boss 16.7/16.8/w17 js2.1 | drs [1, 1] | cpu× {'combat': 2.22, 'cast': 2.14, 'boss': 2.22}

## boss appearance + reveal (bossintro.mjs, realtime arcade entry) — worst rAF gap / min fps / longtask max
- S1 boss None intro 2080 ms after jump · reveal10s: worst 83 ms minFps 52 lt 0 · bossSpawn: worst 17 ms minFps 60 lt 0 · bossIntro: worst 17 ms minFps 60 lt 0 · bossAll: worst 67 ms minFps 48 lt 0
- S2 boss None intro 2467 ms after jump · reveal10s: worst 83 ms minFps 52 lt 0 · bossSpawn: worst 33 ms minFps 58 lt 0 · bossIntro: worst 50 ms minFps 48 lt 0 · bossAll: worst 50 ms minFps 48 lt 0
- S3 boss None intro 3171 ms after jump · reveal10s: worst 50 ms minFps 48 lt 0 · bossSpawn: worst 433 ms minFps 2 lt 0 · bossIntro: worst 17 ms minFps 60 lt 0 · bossAll: worst 433 ms minFps 2 lt 0
- S4 boss boss_varkhul intro 1281 ms after jump · reveal10s: worst 50 ms minFps 48 lt 0 · bossSpawn: worst 67 ms minFps 54 lt 0 · bossIntro: worst 17 ms minFps 60 lt 0 · bossAll: worst 67 ms minFps 54 lt 0
- S5 boss boss_morvane intro 2522 ms after jump · reveal10s: worst 100 ms minFps 48 lt 0 · bossSpawn: worst 17 ms minFps 60 lt 0 · bossIntro: worst 17 ms minFps 60 lt 0 · bossAll: worst 17 ms minFps 60 lt 0

## WebGL context loss: {"blankAfter": 0, "maxAdvanceMs": 9, "warnings": 4, "errors": []}
- {"at": "before", "mean": 64.3, "range": 253, "ctx": {"state": "ok", "losses": 0, "restores": 0, "restoreMs": 0, "programs": 115, "note": null, "lostGL": false}}
- {"at": "lost", "mean": 0.18, "range": 221, "ctx": {"state": "lost", "losses": 1, "restores": 0, "restoreMs": 0, "lostAt": 45553.20000000298, "programs": 115, "note": "Restoring graphics\u2026", "lostGL": true}}
- {"at": "restored", "ctx": {"state": "ok", "losses": 1, "restores": 1, "restoreMs": 10113, "lostAt": 45553.20000000298, "programs": 50, "note": null, "lostGL": false}, "restoreWallMs": 10207}
- {"at": "after", "mean": 63.9, "range": 255, "ctx": {"state": "ok", "losses": 1, "restores": 1, "restoreMs": 10113, "lostAt": 45553.20000000298, "programs": 50, "note": null, "lostGL": false}}

## select_hands2: {"fonts": {"status": "loaded", "readyAlready": true, "waitedMs": 0.1, "kcaReadyAt": 6246, "now": 6259, "faces": ["EB Garamond 400 normal: loaded", "EB Garamond 500 normal: loaded", "EB Garamond 700 normal: loaded", "EB Garamond 400 italic: unloaded"], "check700": true, "check400": true}, "js": {"frames": 60, "p50": 1, "max": 182.20000000298023, "p50Laptop": 5, "maxLaptop": 917.7, "cpuCal": 2.7000000029802322, "big": [{"ms": 182.2, "sim": 0, "render": 182.2, "frame": 52, "top": ["renderer.render 182", "world.render 0", "bots.update 0", "input.update 0", "timers.update 0", "ai.update 0", "world.update 0", "mounts.update 0"], "rsub": "0/0/0/0.2/181.8"}], "second": {"p50": 0.9000000059604645, "max": 9.399999991059303, "big": []}, "newProgAfterFirstDrive": ["kca-prepass{5:uv>false 52:8389635>8520707}"]}, "gpu": {"full": {"n": 20, "est5070": 0.958, "est1650": 9.17}, "nohands": {"n": 20, "est5070": 0.788, "est1650": 7.55}, "attempts": 20, "rejected": 0, "notClean": 0, "handsMs1650": 1.62}, "newProg": [], "errors": [], "census": {"calls": 66, "triangles": 521110, "passPixels1080": 7.94}, "hands": [{"name": "Mesh", "tris": 50128, "visible": true, "skinned": false, "mat": "MeshStandardMaterial", "castShadow": true}, {"name": "Mesh", "tris": 50128, "visible": true, "skinned": false, "mat": "MeshStandardMaterial", "castShadow": true}, {"name": "Mesh", "tris": 50128, "visible": true, "skinned": false, "mat": "MeshStandardMaterial", "castShadow": true}], "totalTris": 179276}

## s4_flash2: {"sameFrame": {"on": {"n": 20, "attempts": 20, "rejected": 0, "notClean": 0, "est5070": 0.848, "est1650": 8.12}, "off": {"n": 20, "attempts": 20, "rejected": 0, "notClean": 0, "est5070": 0.83, "est1650": 7.95}, "onAgain": {"n": 20, "attempts": 20, "rejected": 0, "notClean": 0, "est5070": 0.847, "est1650": 8.11}, "censusOff": {"calls": 113, "triangles": 1313824}, "lumaOff": {"mean": 47.3, "whitePct": 0.14}, "deltaMs1650": 0.16}, "flash0": 0, "flash1": 0.8333333333333333, "deltaMs1650": -2.16, "strikeJs": {"ms": 2.7, "sim": 0, "render": 2.7, "laptopMs": 13.6}, "envJsMax": 2.9, "envJsMaxLaptop": 14.6, "newProg": [], "errors": [], "base": {"n": 20, "attempts": 20, "rejected": 0, "notClean": 0, "est5070": 1.073, "est1650": 10.28}, "flashPeak": {"n": 20, "attempts": 20, "rejected": 0, "notClean": 0, "est5070": 0.848, "est1650": 8.12}, "lumaBase": {"mean": 46.5, "whitePct": 0.15}, "lumaFlash": {"mean": 85.2, "whitePct": 0.35}}

## nanguard_mat2: {"pooled": {"A_est1650": 7.81, "B_est1650": 7.74, "ratio": 1.01, "deltaMs1650": 0.08}, "errors": []}

## nanguard_ab
# perfbench 2026-10-23T02:47:53.026Z · git d5e779da · 1920x1080 · brann+seraphine · 20×2 GPU samples

| q | stage | phase | tgt | est GPU ms (clean n) | ≈1650 Ti ms | ratio (CV) | calls | tris k | passPx 1080p | od mean/p95/max (T mean) | JS p50/max ms (1650-laptop CPU norm) | alloc KB/f | new prog | A/B cand/base [95% CI] |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| high | 1 | combat | cand | 0.99 20 | 9.48 | 6.874 | 172 | 751 | 8.94 | 2.94/6/18 (1.31) | 13/122 | 292 | 0 | 1.001 [0.998, 1.008] |
| high | 1 | combat | base | 0.99 20 | 9.48 | 6.832 | 172 | 751 | 8.94 | 2.94/6/18 (1.31) | 17.8/129 | 294 | 0 |  |
| high | 1 | cast | cand | 0.96 20 | 9.19 | 6.657 | 175 | 755 | 8.94 | 3.08/7/27 (1.5) | 1.9/8 | 255 | 0 | 1.001 [0.995, 1.003] |
| high | 1 | cast | base | 0.96 20 | 9.19 | 6.655 | 175 | 755 | 8.94 | 3.08/7/27 (1.5) | 2.1/198 | 251 | 0 |  |
| high | 2 | combat | cand | 0.97 20 | 9.29 | 6.711 | 144 | 599 | 9.94 | 2.34/5/30 (0.54) | 13.8/116 | 292 | 0 | 1.004 [0.995, 1.008] |
| high | 2 | combat | base | 0.97 20 | 9.29 | 6.705 | 144 | 599 | 9.94 | 2.34/5/30 (0.54) | 9.6/120 | 286 | 0 |  |
| high | 2 | cast | cand | 1.04 20 | 9.96 | 7.198 | 143 | 599 | 8.94 | 2.37/5/25 (0.71) | 10.8/25 | 289 | 0 | 0.996 [0.995, 1.003] |
| high | 2 | cast | base | 1.04 20 | 9.96 | 7.203 | 143 | 599 | 8.94 | 2.37/5/25 (0.71) | 15.7/184 | 286 | 0 |  |
| high | 4 | combat | cand | 0.99 20 | 9.48 | 6.882 | 143 | 1426 | 8.94 | 2.45/5/18 (0.68) | 9.8/48 | 301 | 0 | 1.005 [1.001, 1.012] |
| high | 4 | combat | base | 0.99 20 | 9.48 | 6.814 | 143 | 1426 | 8.94 | 2.45/5/18 (0.68) | 11/53 | 320 | 0 |  |
| high | 4 | cast | cand | 1.05 20 | 10.06 | 7.27 | 145 | 1437 | 8.94 | 2.76/6/36 (0.9) | 4/23 | 1185 | 0 | 1 [0.996, 1.007] |
| high | 4 | cast | base | 1.05 20 | 10.06 | 7.258 | 145 | 1437 | 8.94 | 2.76/6/35 (0.9) | 10.9/284 | 1138 | 0 |  |


## s1_odmats
# perfbench 2026-10-23T02:53:58.494Z · git d5e779da · 1920x1080 · brann+seraphine · 20×2 GPU samples

| q | stage | phase | tgt | est GPU ms (clean n) | ≈1650 Ti ms | ratio (CV) | calls | tris k | passPx 1080p | od mean/p95/max (T mean) | JS p50/max ms (1650-laptop CPU norm) | alloc KB/f | new prog | A/B cand/base [95% CI] |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| high | 1 | cast | cand | null - | null | null | 139 | 610 | 7.94 | 2.92/7/18 (1.34) | 1.4/7 | 330 | 0 |  |

```
[perfbench]     od by material cast#0 cand: hotMask 1.1% (sorted by hot) · ShaderMaterial@vfx_shape×1 0.09/3/24 hot 2.76 · ShaderMaterial@smoke×2 0.28/3/6 hot 1.92 · ShaderMaterial@fireGlow×2 0.88/3/4 hot 1.75 · ShaderMaterial@flames×2 0.02/1/9 hot 0.98 · ShaderMaterial@emblem_phoenix×1 0.03/1/1 hot 0.42 · ShaderMaterial@lightShafts×1 0.19/1/1 hot 0.38 · ShaderMaterial@vfx_alpha×1 0.01/0/5 hot 0.11 · ShaderMaterial@fireHeat×2 0.01/0/2 hot 0.09

[perfbench]     od by material cast#1 cand: hotMask 1.0% (sorted by hot) · ShaderMaterial@smoke×2 0.28/3/6 hot 2.28 · ShaderMaterial@fireGlow×2 0.88/3/4 hot 2.1 · ShaderMaterial@flames×2 0.02/1/9 hot 1.33 · ShaderMaterial@vfx_shape×1 0.09/3/15 hot 1.25 · ShaderMaterial@emblem_phoenix×1 0.06/1/1 hot 0.47 · ShaderMaterial@lightShafts×1 0.19/1/1 hot 0.18 · ShaderMaterial@fireHeat×2 0.01/0/2 hot 0.12 · ShaderMaterial@ambient:ember×1 0.01/1/2 hot 0.03

[perfbench]     od by material cast#2 cand: hotMask 1.0% (sorted by hot) · ShaderMaterial@vfx_alpha×1 0.14/3/7 hot 2.18 · ShaderMaterial@fireGlow×2 0.88/3/4 hot 1.98 · ShaderMaterial@smoke×2 0.28/3/5 hot 1.46 · ShaderMaterial@flames×2 0.02/1/9 hot 0.6 · ShaderMaterial@vfx_shape×1 0.1/3/8 hot 0.49 · ShaderMaterial@lightShafts×1 0.19/1/1 hot 0.37 · ShaderMaterial@fireHeat×2 0.01/0/2 hot 0.12 · ShaderMaterial@ambient:ember×1 0.01/1/3 hot 0.05
```
