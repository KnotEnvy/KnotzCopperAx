#!/bin/bash
# r30 body-armour release gates on the ONE release GLB: validate, pose probe + clearance, hero_views (full), evidence panels, perf A/B.
# (qa_model runs separately through blender-run.)  usage: release_gates.sh <glb>
cd /home/knotz2/code/KnotzCopperAx
NODE=/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node; PY=~/kca-assets/venv/bin/python
G=$1; R=progress/tmp/seraphine_r30/body-armour; S=progress/shots/hero-seraphine/r30-fix/body-armour; mkdir -p $S/release
$NODE tools/validate-glb.mjs $G --height 1.78 --height-tol 0.03 > $S/release/validate.txt 2>&1; echo "validate exit $?" >> $S/release/validate.txt
SC="/?mode=showcase&what=hero&id=seraphine&anim=idle&spin=0&nocache&mute&capture=1"
HERO_GLB=$G timeout 900 $NODE tools/capture.mjs --host http://127.0.0.1:5192 --url "$SC" --warm 0 --scenario $R/probe/pose_dump.mjs --out $R/probe/release > $R/probe/release.log 2>&1 &
HERO=seraphine HERO_GLB=$G timeout 1200 $NODE tools/capture.mjs --host http://127.0.0.1:5192 --url "/?mode=title&mute&capture=1&drs=0" --scenario tools/scenarios/team/hero_views.mjs --out $S/release/views > $S/release/views.log 2>&1 &
wait
$PY -I $R/probe/clearance.py $R/probe/release $R/team strap,top_frame,belt,buckles,top,pauldron,brief,medallion,boot_L,boot_R,bracer_L,bracer_R > $S/release/clearance.txt 2>&1
$PY -I $R/scripts/evidence_r30.py $S/release/views $S/release/sbs > /dev/null 2>&1
$NODE $R/perf/perf-build.mjs $G --nobuild > $R/perf/perf-assets.log 2>&1
bash $R/perf/run_perf.sh
echo "GATES DONE $(date +%H:%M:%S)"
