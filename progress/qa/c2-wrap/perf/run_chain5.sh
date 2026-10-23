#!/bin/bash
ROOT=/home/knotz2/code/KnotzCopperAx; NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node; OUT=$ROOT/progress/qa/c2-wrap/perf; cd $ROOT
while ! grep -q CHAIN4_DONE $OUT/chain_conditions.txt 2>/dev/null; do sleep 10; done
echo "=== select hands rerun start $(date -Is) load $(cut -d' ' -f1-3 /proc/loadavg)" >> $OUT/chain_conditions.txt
$NODE tools/capture.mjs --url "/?mode=title&quality=high" --size 1920x1080 --scenario tools/scenarios/select_hands_perf.mjs --out $OUT/select_hands2 --timeout 300000 > $OUT/select_hands2.log 2>&1; echo "exit $?" >> $OUT/select_hands2.log
echo "=== select hands rerun end $(date -Is)" >> $OUT/chain_conditions.txt
echo CHAIN5_DONE >> $OUT/chain_conditions.txt
