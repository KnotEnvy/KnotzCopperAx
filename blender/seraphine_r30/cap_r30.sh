#!/bin/bash
# r30 (anim fix; copy of seraphine_r29/anim/cap_r29.sh, output under r30-fix/anim). r29 (Amazon rebuild, anim). usage: [H=http://127.0.0.1:<port>] [P2=<glb>] cap_r29.sh <tag> <job...>   (sequential; default P2 = the shipped public GLB)
#   jobs: gate skin drape knees (select) iknees (Duel idle/guard knees) arms35 arms90 (elbow/blade probe + idle/walk/run sheets at that yaw)
#         select (hero_views select only) views (hero_views without showcase/stage)
# Writes progress/shots/hero-seraphine/r29-amazon/anim/<tag>/<job>/ (+ <job>.log).
cd /home/knotz2/code/KnotzCopperAx
NODE=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node
O=progress/shots/hero-seraphine/r30-fix/anim/$1; shift
mkdir -p $O
H=${H:-http://127.0.0.1:5190}
P2=${P2:-public/assets/models/hero_seraphine.glb}
SC="/?mode=showcase&what=hero&id=seraphine&anim=idle&spin=0&nocache&mute&capture=1"
DU="/?mode=stage&stage=duel&p1=seraphine&mute&capture=1&drs=0"
A=progress/tmp/seraphine_team/anim
for j in "$@"; do case $j in
  gate) HERO=seraphine HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "$DU" --warm 0 --scenario tools/scenarios/team/blade_gate_dual.mjs --out $O/gate > $O/gate.log 2>&1 ;;
  skin) HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "$SC" --warm 0 --scenario progress/tmp/seraphine_r29/anim/skin_all.mjs --out $O/skin > $O/skin.log 2>&1 ;;
  drape) HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "$SC" --warm 0 --scenario $A/r25/drape_gate.mjs --out $O/drape > $O/drape.log 2>&1 ;;
  knees) HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "/?mode=title&mute&capture=1&drs=0" --scenario $A/r26/select_knees.mjs --out $O/knees > $O/knees.log 2>&1 ;;
  iknees) HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "$DU" --warm 0 --scenario $A/r27/idle_knees.mjs --out $O/iknees > $O/iknees.log 2>&1 ;;
  arms35) SHEET_CLIPS=idle,walk,run HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "/?mode=showcase&what=hero&id=seraphine&anim=idle&yaw=35&nocache&mute&capture=1" --warm 0 --scenario $A/r28/arms.mjs --out $O/arms_y35 > $O/arms_y35.log 2>&1 ;;
  arms0) SHEET_CLIPS=idle,walk,run HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "/?mode=showcase&what=hero&id=seraphine&anim=idle&yaw=0&nocache&mute&capture=1" --warm 0 --scenario $A/r28/arms.mjs --out $O/arms_y0 > $O/arms_y0.log 2>&1 ;;
  arms90) SHEET_CLIPS=idle,walk,run HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "/?mode=showcase&what=hero&id=seraphine&anim=idle&yaw=90&nocache&mute&capture=1" --warm 0 --scenario $A/r28/arms.mjs --out $O/arms_y90 > $O/arms_y90.log 2>&1 ;;
  select) HERO=seraphine HERO_GLB=$P2 SKIP=showcase,strips,stage,duel $NODE tools/capture.mjs --host $H --url "/?mode=title&mute&capture=1&drs=0" --scenario tools/scenarios/team/hero_views.mjs --out $O/select > $O/select.log 2>&1 ;;
  hands) HERO_GLB=$P2 $NODE tools/capture.mjs --host $H --url "$SC" --warm 0 --scenario progress/tmp/seraphine_r30/anim/hands_close.mjs --out $O/hands > $O/hands.log 2>&1 ;;
  views) HERO=seraphine HERO_GLB=$P2 SKIP=showcase,stage $NODE tools/capture.mjs --host $H --url "/?mode=title&mute&capture=1&drs=0" --scenario tools/scenarios/team/hero_views.mjs --out $O/views > $O/views.log 2>&1 ;;
esac; done
echo done
