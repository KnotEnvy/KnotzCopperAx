# Shared-file changelog

- 2026-09-22 foundation-engine: `tools/progress.mjs` computed its root with `new URL(import.meta.url).pathname`, which keeps `%20`, so every agent's progress JSON went to `D:\JavaScript%20Games\KnotzCopperAx\progress\` instead of the real folder. Switched to `fileURLToPath`. I copied the misplaced items/manifest/log into `progress/`. The stray `D:\JavaScript%20Games` folder is still there (left in place, not deleted).
