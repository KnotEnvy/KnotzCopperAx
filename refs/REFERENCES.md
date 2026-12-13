# KnotzCopperAx — Reference Library

> The images themselves are third-party screenshots (Sega and other studios). They stay local and on the D backup
> (`D:\Projects\CopperAx\private-refs`) and are git-ignored, so they never reach the public repository.

These are real screenshots, official art and live real-time captures that critics use for blind comparisons (`tools/blindpair.mjs`).

> **Internal comparison only.** Every image here belongs to its rights holder (SEGA, Dotemu/Lizardcube/Guard Crush, Supamonks, Tribute, Frozenbyte, Modus/Secret Base, Supergiant, Stoic, Echtra, Sloclap, Tango, Playground, Hi-Rez, Valve). Never ship, publish, bundle, texture-trace or commit them into `public/`. The page and asset pipeline must never reference `refs/`.

- `refs/golden-axe/`: 82 images covering the arcade game (1989), the Mega Drive port, Golden Axe II, Revenge of Death Adder (1992 arcade) and Golden Axe III.
- `refs/modern/`: 49 images of the modern quality bar, mostly 1920×1080.
- Native arcade and console frames are **320×224**, which is the real hardware resolution. `blindpair.mjs` upscales anything under 400 px tall with nearest-neighbour so it is judged crisp. Judge those frames on art direction, composition, readability and feature DNA, not on pixel count.
- **Arcade stage numbering.** The 1989 arcade HUD counts the night camp as its own stage: **1** Wilderness → 2 camp → **3** Turtle Village → 4 camp → **5** mainland town → 6 camp → **7** Fiend's Path (the eagle's back) → 8 camp → **9** Eagle's Head, the castle and Death Adder. The end-of-game tally groups stages the same way (1-2, 3-4, 5-6, 7-8, 9). File prefixes `s1…s9` use the arcade number.
- Sources: Hardcore Gaming 101 series articles, StrategyWiki, the Golden Axe Wiki (Fandom) public API, the Killer List of Videogames (arcade-museum.com), LaunchBox Games DB, the Arcade Database (adb.arcadeitalia.net), VGMaps (Genesis stage maps), and Steam store screenshots and library art. The three `threejs_*` frames were captured live from threejs.org examples in headless Edge on this machine's GPU at 1600×900 and cropped to 1440×810.

Our stages map to Golden Axe as follows. **stage-1** is Ashen Wilds (GA stage 1, wilderness at dusk). **stage-2** is Shellback Crossing (GA Turtle Village). **stage-3** is Eaglespine Skies (GA Fiend's Path, on the eagle's back). **stage-4** is Serpent Keep Gates (GA castle approach and ramparts). **stage-5** is Throne of Coils (GA throne room and Death Adder). **stage-bonus** is Thieves' Night (GA camp).

## Index — Golden Axe series (`refs/golden-axe/`)

| file | game | what it shows | use-for |
|---|---|---|---|
| ga-arc_title.png | Golden Axe (arcade 1989) | Title: 3D-rendered kanji 戦斧 logo with a blood splat over a blue sky | ui-menus |
| ga-arc_select-player.png | GA arcade | "SELECT PLAYER" screen: the three heroes stand in the palms of a giant blue skeleton's hands | ui-menus, hero-art |
| ga-arc_intro-death-adder.png | GA arcade | Attract-mode pencil portrait "DEATH=ADDER" (horned mask, giant axe) | boss-art, ui-menus |
| ga-arc_intro-hero-bios.png | GA arcade | Composite of the three attract bios (Ax "his mother was killed", Tyris "father and mother", Gilius "his brother") | hero-art, ui-menus |
| ga-arc_s1_opening-grab.png | GA arcade | Stage 1 opening: Ax in a close grapple (pommel beat) with a Heninger among dead forest trees | stage-1, combat-feel |
| ga-arc_s1_forest-2p.png | GA arcade | Stage 1, 2P Ax + Tyris vs Heninger/Longmoan; HUD shows per-player MAGIC boxes, 3 blue life bars, lives | stage-1, ui-hud, combat-feel |
| ga-arc_s1_chickenleg-rider.png | GA arcade | Stage 1: Tyris and Gilius vs a Longmoan riding a Chicken Leg; 2P HUD | mount-art, stage-1, ui-hud |
| ga-arc_s1_amazon-chickenleg.jpg | GA arcade | Stage 1: Gilius, a riderless Chicken Leg and a Storchinaya amazon | mount-art, enemy-art, stage-1 |
| ga-arc_s1_boss-bad-brothers.png | GA arcade | Stage 1 boss arena at blood-orange dusk: the two hammer giants (Bad Brothers), a Chicken Leg, Heningers | boss-art, stage-1, lighting |
| ga-arc_s1_boss-bad-brothers-2.png | GA arcade | Same fight: bodies on the ground, Chicken Leg knocked over, dusk sky | boss-art, stage-1 |
| ga-arc_bonus-camp-night-thief.png | GA arcade | "STAGE 2" night camp by the Turtle Village sign: campfire, Tyris kicking a blue thief, pot flying, stars | stage-bonus, lighting |
| ga-arc_night-decapitation.png | GA arcade (JP demo) | Night: Ax lops a head off (it flies at the screen) with a blood spray, the brutal-juice DNA | combat-feel, vfx |
| ga-arc_s3_turtle-village-villagers.png | GA arcade | Turtle Village: villagers flee past Ax, Turtle Village stone sign | stage-2 |
| ga-arc_s3_tyris-magic-eruption.jpg | GA arcade | Tyris fire magic (Eruption tier): a volcano ring engulfs the screen in the village | magic, vfx, stage-2 |
| ga-arc_s3_gilius-blue-dragon-vs-thief.jpg | GA arcade | Gilius riding a Blue Dragon, fire-breath stream hits a thief whose sack pops; pots on the ground | mount-art, magic, stage-2 |
| ga-arc_s3_ax-blue-dragon-firebreath.png | GA arcade | Ax riding a Blue Dragon breathing a flame cone on the shoreline; water at the bottom edge | mount-art, stage-2, combat-feel |
| ga-arc_s3_cliff-throw.png | GA arcade | Ax throwing an enemy overhead on rocky root cliffs above water | combat-feel, stage-2 |
| ga-arc_s3_cliff-2p-hud.png | GA arcade | Gilius + Tyris vs red Heninger on root cliffs; 2P HUD with pots in the magic boxes | ui-hud, stage-2 |
| ga-arc_s5_town-red-dragon-rider.png | GA arcade | Mainland town: Ax vs a Longmoan riding a Red Dragon (fireball spitter) | mount-art, enemy-art |
| ga-arc_s5_beer-garden-doors-red-dragon.jpg | GA arcade | Gilius on a Red Dragon firing a fireball at a hammer giant emerging from the "beer garden" doors | mount-art, boss-art |
| ga-arc_s5_gilius-magic-lightning.jpg | GA arcade | Gilius lightning magic: bolts rain on every enemy across the screen | magic, vfx |
| ga-arc_s5_tyris-magic-fire-dragon.png | GA arcade | Tyris max-tier magic: a huge white fire dragon head fills the screen, breathing an inferno | magic, vfx |
| ga-arc_s7_stone-town.png | GA arcade | Stage 7 start: stone houses and cobbles, Ax vs a crouching red soldier | stage-4 |
| ga-arc_s7_fiends-path-eagle-back.jpg | GA arcade | Fiend's Path: fighting a skeleton on the eagle's feathered back, sky beyond | stage-3, enemy-art |
| ga-arc_s7_tyris-magic-fire.png | GA arcade | Tyris mid-tier fire magic: a flaming spirit face engulfs foes | magic, vfx, stage-3 |
| ga-arc_s9_eagle-head-continue.png | GA arcade | Eagle's Head: the eagle's giant eye and feathers, skeletons, and the HUD "CONTINUE? 6" countdown | stage-3, ui-hud, enemy-art |
| ga-arc_s9_castle-tower-sea.png | GA arcade | Castle rampart and round tower over the sea; Ax riding a Blue Dragon | stage-4, mount-art |
| ga-arc_s9_ramparts-dragon-vs-knight.jpg | GA arcade | Gilius on a Blue Dragon flaming a heavy knight on the sea ramparts | stage-4, enemy-art, mount-art |
| ga-arc_s9_throne-room-captives.jpg | GA arcade | Throne room: King and Princess hang in chains from the ceiling, corpses on the floor | stage-5 |
| ga-arc_s9_death-adder-snakes-form.jpg | GA arcade | Death Adder's entrance: snakes swarm his helmet on a pile of corpses; a red-armoured hammer giant guards him; a hero rides a Blue Dragon | boss-art, stage-5 |
| ga-arc_s9_death-adder-fight.jpg | GA arcade | Death Adder (red armour, axe) with a skeleton minion vs Gilius on a Blue Dragon | boss-art, stage-5 |
| ga-arc_ending-real-world-arcade.png | GA arcade | Ending: game characters spill out into a real-world arcade | ui-menus |
| ga-arc_ending-map-fin.jpg | GA arcade | Ending map scroll "Fin" + "CONGRATULATIONS !!" | ui-menus |
| ga-arc_ranking-your-strength-class.png | GA arcade | End tally: per stage-pair score/deaths, "YOUR STRENGTH 261.5", CLASS ladder A+++…F with % of players | ui-menus |
| ga-arc_game-over.png | GA arcade | "GAME OVER" gold lettering over the stage 1 forest | ui-menus, ui-hud |
| ga-arc_sprite-roster-x4.png | GA arcade | Native sprites ×4 on grey: 3 heroes, Heninger, Longmoan, Amazon, Skeleton, Knight, Bad Brother, Death Adder, Death Bringer, both thieves, Chicken Leg, Blue and Red Dragon | hero-art, enemy-art, mount-art, boss-art |
| ga-art_arcade-flyer.jpg | GA arcade | Japanese arcade flyer with the painted heroic key art | hero-art, ui-menus |
| ga-art_vallejo-cover-ga3.jpg | Golden Axe III (unused US cover) | Boris Vallejo's painted cover (barbarian, amazon, dragon, fire), the painted-myth art-direction target | hero-art, lighting |
| ga-art_bizarrians-official.png | GA (official art) | Chicken Leg (beaked, club tail), Blue Dragon, Red Dragon with saddles | mount-art |
| ga-art_enemies-official.png | GA (official art) | Heninger, Longmoan, Amazon, Skeleton, Knight, Bad Brother, Death Adder | enemy-art, boss-art |
| ga-art_thieves-and-pot-official.png | GA (official art) | Blue thief with sack, green thief, blue magic pot | enemy-art |
| ga-md_s1_2p.png | GA Mega Drive | Stage 1, 2P co-op: Ax + Tyris vs soldiers; MD HUD | stage-1, ui-hud |
| ga-md_s1_hd-steam.jpg | GA Mega Drive (Steam, HD) | Stage 1 at 1420×1000 (CRT-curved crop): dead forest, rock wall, Ax vs Heningers | stage-1, ui-hud |
| ga-md_s1_turtle-sign-chickenleg.png | GA Mega Drive | Turtle Village sign, Heningers and a riderless Chicken Leg | stage-1, mount-art |
| ga-md_map_turtle-village.png | GA Mega Drive (VGMaps) | Map crop: shoreline village of thatched huts on the turtle's shell; water below | stage-2 |
| ga-md_map_eagles-head.png | GA Mega Drive (VGMaps) | Map crop: the giant eagle's head and beak docked at a stone pier; feathered back behind | stage-3 |
| ga-md_s7_dungeon-statues-skeletons.png | GA Mega Drive | Castle dungeon: statues of monsters, Gilius vs skeletons, pits | stage-5, enemy-art |
| ga-md_s8_death-bringer.png | GA Mega Drive | Death Bringer (pink/green) on the throne floor with two skeletons | boss-art, stage-5 |
| ga-md-manual_magic-ax-L1-L4.png | GA Mega Drive manual | Ax EARTH ladder: Crack, Large Crack, Explosion, Big Bang (printed colours) | magic |
| ga-md-manual_magic-tyris-L1-L6.png | GA Mega Drive manual | Tyris FIRE ladder: Fire Spark, Pillar of Fire, Fire Ghost, Running Flames, Eruption, Dragon's Breath | magic |
| ga-md-manual_magic-gilius-L1-L3.png | GA Mega Drive manual | Gilius THUNDER ladder: Thunder Wave, Thunder Pole, Thunderbolt | magic |
| ga2_select-player.png | Golden Axe II | Character select on a crossed-axe emblem | ui-menus |
| ga2_s1_ravaged-village-back-attack.png | Golden Axe II | Ravaged village: GA2's 360° back attack (spin slash ring) | combat-feel |
| ga2_tyris-magic-phoenix.png | Golden Axe II | Tyris top-tier magic: a screen-filling fire phoenix | magic, vfx |
| ga2_golden-dragon-fire.png | Golden Axe II | Full-screen golden dragon breathing fire down onto the floor | magic, vfx |
| ga2_dragons-throat-lava.png | Golden Axe II | Dragon's Throat cave: lava lake, skeletons, book pickup | stage-5, lighting |
| ga2_dark-guld-chamber.png | Golden Axe II | Dark Guld's chamber: armoured boss with a golden axe, serpent pillars | boss-art, stage-5 |
| roda_title.png | Revenge of Death Adder (arcade 1992) | Title with painted "The Revenge of DEATH★ADDER" banner | ui-menus |
| roda_select-goah-gilius.png | RoDA | Player select: hanging gold cage (Goah with Gilius on his back) in front of giant skulls | ui-menus, hero-art |
| roda_s1_cage-cart-rescue.png | RoDA | Freeing villagers from a cage cart on a forest road | stage-1 |
| roda_dora-magic-earth-lightning.png | RoDA | Dora's earth magic: boulders plus lightning over an enemy | magic, vfx |
| roda_magic-cutin-closeup.png | RoDA | Magic cut-in: close-up of an enemy's face being incinerated | magic, camera |
| roda_goah-magic-skull.png | RoDA | Gilius and Goah death magic: a giant skull and smoke over the enemies | magic, vfx |
| roda_waterfall.png | RoDA | Waterfall and river stage | stage-2, lighting |
| roda_mushroom-forest-mount.png | RoDA | Giant red mushroom forest with tree-men; Dora (centaur) | stage-1, lighting |
| roda_burning-village.png | RoDA | Burning village: a hut ablaze, thatch, ambushers | stage-1, lighting |
| roda_treemen-forest.png | RoDA | Forest of gnarled roots with tree-men shattered around Goah | stage-1, enemy-art |
| roda_skeleton-horde-camp.png | RoDA | Night: a skeleton horde around a campfire and a hanging sack | enemy-art, stage-bonus |
| roda_gnome-village-campfire.png | RoDA | Night gnome/villager camp: campfire, meat, barrels, Goah | stage-bonus |
| roda_town-market.png | RoDA | Dense town market street full of crowds | stage-4 |
| roda_tavern-brawl.png | RoDA | Tavern brawl with many enemies, a big bruiser and hanging meats | combat-feel |
| roda_desert-siege-props.png | RoDA | Desert gate with posts, props and a centaur | combat-feel |
| roda_cave-throne-statues.png | RoDA | Cave hall of carved statues, torches, a chained boss seat | stage-5 |
| roda_map-branching.png | RoDA | Map hand-drawn over by a real hand: "villagers were captured…" (branching route) | ui-menus |
| roda_death-adder-battle.png | RoDA | Final battle: Death Adder unleashes a red fire-dragon blast at Goah; 4P HUD | boss-art, vfx, stage-5 |
| roda_stern-magic-fire.png | RoDA | Stern Blade's fire magic: the screen fills with flame around a green enemy | magic, vfx |
| roda_4p-coop.jpg | RoDA | 4-player co-op crowd fight on a skull-lined stage (Stern, Goah, Dora, Trix) | ui-hud, combat-feel |
| ga3_select-player.png | Golden Axe III | Select screen (Kain, Sarah, Proud Cragger, Chronos, Gilius NPC) | ui-menus, hero-art |
| ga3_forest-bizarrian.png | Golden Axe III | Forest: heroes vs soldiers riding GA3's snail-ostrich bizarrian | mount-art |
| ga3_griffin-eve.png | Golden Axe III | Griffin-man Eve (the cursed king) boss over a field | boss-art |
| ga3_boss-throne.png | Golden Axe III | Armoured boss with a golden axe before a demonic throne | boss-art, stage-5 |
| ga3_ship-dialogue.png | Golden Axe III | Ship deck with an in-game dialogue box | ui-hud |

## Index — modern quality bar (`refs/modern/`)

| file | game | what it shows | use-for |
|---|---|---|---|
| sor4_special-beam-juice.jpg | Streets of Rage 4 | Pink energy-beam special tearing through a foe; big bright shapes with smear | vfx, combat-feel |
| sor4_crowd-brawl.jpg | Streets of Rage 4 | Alley crowd brawl: green/yellow star-burst hit sparks on a special | combat-feel, vfx |
| sor4_neon-stage-juggle.jpg | Streets of Rage 4 | Neon concert stage: juggle and launch arcs, bright rim light on the characters | combat-feel, lighting |
| sor4_night-bridge-hit.jpg | Streets of Rage 4 | Night bridge over the city skyline: hit flash, fire, foreground girders | combat-feel, lighting, camera |
| sor4_alley-neon-lighting.jpg | Streets of Rage 4 | Dark alley with neon-sign pools of light: painterly lighting over hand-drawn scenery | lighting, stage-4 |
| sor4_rain-dusk-atmosphere.jpg | Streets of Rage 4 | Wet dusk rooftop: reflections and a warm-sky palette | lighting, stage-4, stage-1 |
| sor4_boss-fire-arena.jpg | SoR4: Mr. X Nightmare | Boss arena engulfed in fire: burning floor, dramatic red-orange lighting | boss-art, stage-5, lighting |
| sor4_comic-cutscene.jpg | Streets of Rage 4 | Comic-panel intro cutscene | ui-menus, camera |
| absolum_key-art.jpg | Absolum | Painted key art (hero cast, bold graphic shapes) | hero-art |
| absolum_campfire-select.jpg | Absolum | Campfire co-op character select at night (P1/P2 around the fire) | stage-bonus, ui-menus, lighting |
| absolum_combo-slash-vfx-hud.jpg | Absolum | 23-hit combo: purple crescent slash VFX, crit popups, HUD | vfx, combat-feel, ui-hud |
| absolum_combo-crit-hud.jpg | Absolum | 24-hit combo with a cyan magic surge and "Critical" popups; HUD plates | ui-hud, vfx, combat-feel |
| absolum_magic-beam.jpg | Absolum | Cyan magic beam through enemies in a blue night ruin | magic, vfx |
| absolum_magic-green-crowd.jpg | Absolum | Green lightning spell hitting a crowd of plant brutes on a candy-coloured stage | magic, enemy-art |
| absolum_boss-underking.jpg | Absolum | Boss "The Underking": red-orange arena, impact star, boss bar | boss-art, vfx, stage-5 |
| absolum_sunlit-stage.jpg | Absolum | Harbour stage with hard sunlight and long shadows, strong value design | lighting, stage-4 |
| absolum_stage-title-card.jpg | Absolum | Stage title card "The Aurora — The Narrow Sea" over gameplay (a ship stage) | ui-menus, stage-3 |
| absolum_ui-skill-menu.jpg | Absolum | Skill/upgrade tree with a painted character portrait | ui-menus |
| tmnt_2p-coop-hud.jpg | TMNT: Shredder's Revenge | 2P co-op: clean per-player HUD, combo counter, readable sprites | ui-hud, combat-feel |
| tmnt_6p-coop-readability.jpg | TMNT: Shredder's Revenge | 6-player co-op chaos that stays readable; per-player colour coding | ui-hud, combat-feel |
| tmnt_hit-impact.jpg | TMNT: Shredder's Revenge | Big comic hit-impact star with shards and debris on a flying kick | combat-feel, vfx |
| tmnt_boss-lightning.jpg | TMNT: Shredder's Revenge | Boss casting twin lightning bolts in a lab | boss-art, magic |
| tmnt_sky-stage-clouds.jpg | TMNT: Shredder's Revenge | Sky stage: fighting on hover-craft among clouds and blimps (a moving-platform set piece) | stage-3, camera |
| trine5_autumn-forest-lighting.jpg | Trine 5 | Blazing autumn forest vista: painterly depth and warm backlight | lighting, stage-1 |
| trine5_blossom-village.jpg | Trine 5 | Cherry-blossom village and stone chapel: soft atmospheric perspective | stage-2, lighting |
| trine5_castle-hall.jpg | Trine 5 | Grand castle hall with sunbeams through tall windows | stage-4, stage-5, lighting |
| trine5_cave-magic-light.jpg | Trine 5 | Cave with glowing crystals and magical rim light | lighting, magic |
| trine5_dusk-fires.jpg | Trine 5 | Dusk town square with fires and violet haze | lighting, stage-1, stage-4 |
| trine5_boss-arena.jpg | Trine 5 | Clockwork boss arena with a glowing central machine | boss-art, stage-5, lighting |
| ddg_combo-hud.jpg | Double Dragon Gaiden | HUD with combo counter, cash and special meter; chunky hit words | ui-hud, combat-feel |
| ddg_combo-chain-hits.jpg | Double Dragon Gaiden | 36-hit combo with 4 chains: burst VFX and crowd control | combat-feel, vfx, ui-hud |
| ddg_ui-mission-select.jpg | Double Dragon Gaiden | Mission-select screen with boss portrait and bounties | ui-menus |
| hades2_vfx-cast.jpg | Hades II | Bright crystalline beam and ring VFX, spell shape language | vfx, magic |
| hades2_vfx-burst.jpg | Hades II | Radial burst: white-hot core, coloured falloff and a floor-lit glow | vfx, magic, lighting |
| hades2_ui-dialogue-portrait.jpg | Hades II | Dialogue UI with a large painted character portrait | ui-menus, hero-art |
| hades2_ui-dialogue-melinoe.jpg | Hades II | Dialogue UI and painted portrait (Melinoë) | ui-menus, hero-art |
| smite2_3d-stylized-hero-lineup.jpg | SMITE 2 (UE5) | Lineup of stylized-PBR 3D fantasy heroes (barbarian with lion pelt, amazon, dark knight…), heroic proportions and trim-sheet detail | hero-art, enemy-art, boss-art |
| smite2_3d-hero-lightning-magic.jpg | SMITE 2 (UE5) | Stylized 3D hammer god calling violet lightning over foes, a close match for Gorrim's storm magic | hero-art, magic, vfx |
| dota2_3d-hero-turntable.jpg | Dota 2 | Stylized 3D hero on a plinth (the showcase or character-select target): clean hand-painted materials | hero-art, ui-menus |
| torchlight3_3d-stylized-heroes.jpg | Torchlight III | Stylized 3D fantasy characters and a mech in combat, chunky readable shapes | hero-art, enemy-art |
| torchlight3_3d-magic-circle.jpg | Torchlight III | Golden rune magic circle on the ground with purple bolts (3D VFX) | magic, vfx |
| towerborne_3d-boss.jpg | Towerborne | Stylized 3D side-view brawler: a giant boss swipes over the heroes, with a dust trail | boss-art, combat-feel, camera |
| towerborne_3d-spin-vfx.jpg | Towerborne | 3D brawler spin-slash ring VFX in a sunny meadow | vfx, combat-feel |
| towerborne_3d-coast.jpg | Towerborne | 3D coastal stage with crescent slash VFX; painterly 3D environment | stage-2, lighting, vfx |
| sifu_3d-melee-impact.jpg | Sifu | 3D melee kick impact with a strong pose and cinematic lighting | combat-feel, camera |
| hifirush_3d-stylized-juice.jpg | Hi-Fi RUSH | Stylized 3D hit with comic burst shapes, rings and a combo HUD | vfx, combat-feel, ui-hud |
| threejs_animation_keyframes.png | three.js example (live capture) | "Littlest Tokyo" animated diorama: stylized baked-lit GLB in real-time WebGL | lighting, camera |
| threejs_loader_gltf.png | three.js example (live capture) | DamagedHelmet PBR with HDR environment reflections | lighting |
| threejs_volume_lighting.png | three.js example (live capture, WebGPU) | Volumetric spotlight shafts, fog and shadows | lighting, vfx |

## Recommended comparison sets

Feed 2–4 of these per run: `node tools/blindpair.mjs --ours <our.png> --ref <a> --ref <b> [--ref <c>] --out progress/compare/<item>-r<N>`. Each set has at least one modern-polish reference and the Golden Axe equivalent where one exists. Paths are relative to the project root.

| tag | best files |
|---|---|
| hero-art | `refs/modern/smite2_3d-stylized-hero-lineup.jpg`, `refs/modern/dota2_3d-hero-turntable.jpg`, `refs/golden-axe/ga-art_vallejo-cover-ga3.jpg`, `refs/golden-axe/ga-arc_select-player.png` |
| enemy-art | `refs/modern/torchlight3_3d-stylized-heroes.jpg`, `refs/modern/absolum_magic-green-crowd.jpg`, `refs/golden-axe/ga-art_enemies-official.png`, `refs/golden-axe/ga-arc_s9_eagle-head-continue.png` |
| boss-art | `refs/modern/towerborne_3d-boss.jpg`, `refs/modern/absolum_boss-underking.jpg`, `refs/golden-axe/ga-arc_s9_death-adder-fight.jpg`, `refs/golden-axe/ga-arc_s1_boss-bad-brothers.png` |
| mount-art | `refs/golden-axe/ga-art_bizarrians-official.png`, `refs/golden-axe/ga-arc_s3_gilius-blue-dragon-vs-thief.jpg`, `refs/modern/smite2_3d-stylized-hero-lineup.jpg` (creature/material bar), `refs/golden-axe/ga-arc_s1_chickenleg-rider.png` |
| stage-1 (Ashen Wilds) | `refs/modern/trine5_autumn-forest-lighting.jpg`, `refs/modern/trine5_dusk-fires.jpg`, `refs/golden-axe/ga-arc_s1_boss-bad-brothers.png`, `refs/golden-axe/roda_burning-village.png` |
| stage-2 (Shellback Crossing) | `refs/modern/trine5_blossom-village.jpg`, `refs/modern/towerborne_3d-coast.jpg`, `refs/golden-axe/ga-md_map_turtle-village.png`, `refs/golden-axe/ga-arc_s3_turtle-village-villagers.png` |
| stage-3 (Eaglespine Skies) | `refs/modern/tmnt_sky-stage-clouds.jpg`, `refs/modern/absolum_stage-title-card.jpg`, `refs/golden-axe/ga-arc_s7_fiends-path-eagle-back.jpg`, `refs/golden-axe/ga-md_map_eagles-head.png` |
| stage-4 (Serpent Keep Gates) | `refs/modern/sor4_rain-dusk-atmosphere.jpg`, `refs/modern/trine5_castle-hall.jpg`, `refs/golden-axe/ga-arc_s9_ramparts-dragon-vs-knight.jpg`, `refs/golden-axe/ga-arc_s9_castle-tower-sea.png` |
| stage-5 (Throne of Coils) | `refs/modern/trine5_boss-arena.jpg`, `refs/modern/sor4_boss-fire-arena.jpg`, `refs/golden-axe/ga-arc_s9_throne-room-captives.jpg`, `refs/golden-axe/ga-md_s8_death-bringer.png` |
| stage-bonus (Thieves' Night) | `refs/modern/absolum_campfire-select.jpg`, `refs/golden-axe/ga-arc_bonus-camp-night-thief.png`, `refs/golden-axe/roda_gnome-village-campfire.png` |
| magic | `refs/modern/smite2_3d-hero-lightning-magic.jpg`, `refs/modern/absolum_magic-beam.jpg`, `refs/golden-axe/ga-arc_s5_tyris-magic-fire-dragon.png`, `refs/golden-axe/ga-arc_s5_gilius-magic-lightning.jpg` (for Brann EARTH also `refs/golden-axe/ga-md-manual_magic-ax-L1-L4.png`) |
| vfx | `refs/modern/hades2_vfx-burst.jpg`, `refs/modern/sor4_special-beam-juice.jpg`, `refs/modern/towerborne_3d-spin-vfx.jpg`, `refs/golden-axe/ga-arc_s3_tyris-magic-eruption.jpg` |
| combat-feel | `refs/modern/sor4_crowd-brawl.jpg`, `refs/modern/tmnt_hit-impact.jpg`, `refs/modern/ddg_combo-chain-hits.jpg`, `refs/golden-axe/ga-arc_s3_cliff-throw.png` |
| ui-hud | `refs/modern/absolum_combo-crit-hud.jpg`, `refs/modern/tmnt_2p-coop-hud.jpg`, `refs/golden-axe/ga-arc_s1_forest-2p.png`, `refs/golden-axe/ga-arc_s9_eagle-head-continue.png` |
| ui-menus | `refs/modern/absolum_ui-skill-menu.jpg`, `refs/modern/ddg_ui-mission-select.jpg`, `refs/golden-axe/ga-arc_select-player.png`, `refs/golden-axe/ga-arc_ranking-your-strength-class.png` |
| lighting | `refs/modern/trine5_castle-hall.jpg`, `refs/modern/sor4_alley-neon-lighting.jpg`, `refs/modern/threejs_volume_lighting.png`, `refs/golden-axe/ga-arc_s1_boss-bad-brothers.png` |
| camera | `refs/modern/towerborne_3d-boss.jpg`, `refs/modern/sor4_night-bridge-hit.jpg`, `refs/golden-axe/roda_magic-cutin-closeup.png`, `refs/golden-axe/ga-arc_s1_forest-2p.png` |

Notes for critics:
- SoR4's marketing screenshots are HUD-less. For HUD polish, use Absolum, TMNT or DDG.
- The Mega Drive manual magic scans (`ga-md-manual_*`) have washed-out print colours. Use them to check **spell shape and tier escalation**, never colour.
- `ga-arc_sprite-roster-x4.png` is the fastest proportion and silhouette check for enemies and mounts. Compare it against our lineup at the same scale.
