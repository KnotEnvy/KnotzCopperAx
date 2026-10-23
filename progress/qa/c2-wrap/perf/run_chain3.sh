#!/bin/bash
ROOT=/home/knotz2/code/KnotzCopperAx; NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node; OUT=$ROOT/progress/qa/c2-wrap/perf; cd $ROOT
while ! grep -q CHAIN2_DONE $OUT/chain_conditions.txt 2>/dev/null; do sleep 10; done
echo "=== pb_js S2 cpuprof start $(date -Is) load $(cut -d' ' -f1-3 /proc/loadavg)" >> $OUT/chain_conditions.txt
$NODE tools/perfbench.mjs --stages 2 --phases combat,cast --no-gpu --no-overdraw --cpuprof --nominify --repeat 2 --out $OUT/pb_js_s2 > $OUT/pb_js_s2.log 2>&1; echo "exit $?" >> $OUT/pb_js_s2.log
echo "=== pb_js S2 end $(date -Is)" >> $OUT/chain_conditions.txt
echo CHAIN3_DONE >> $OUT/chain_conditions.txt
