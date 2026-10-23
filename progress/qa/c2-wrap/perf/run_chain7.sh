#!/bin/bash
ROOT=/home/knotz2/code/KnotzCopperAx; NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node; OUT=$ROOT/progress/qa/c2-wrap/perf; cd $ROOT
while ! grep -q CHAIN6_DONE $OUT/chain_conditions.txt 2>/dev/null; do sleep 10; done
echo "=== nanguard material A/B rerun start $(date -Is) load $(cut -d' ' -f1-3 /proc/loadavg)" >> $OUT/chain_conditions.txt
$NODE tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&p2=seraphine&bot=1&drs=0&quality=high&mute" --size 1920x1080 --warm 7000 --scenario tools/scenarios/nanguard_mat_ab.mjs --out $OUT/nanguard_mat2 --timeout 300000 > $OUT/nanguard_mat2.log 2>&1; echo "exit $?" >> $OUT/nanguard_mat2.log
echo "=== nanguard material A/B rerun end $(date -Is)" >> $OUT/chain_conditions.txt
echo CHAIN7_DONE >> $OUT/chain_conditions.txt
