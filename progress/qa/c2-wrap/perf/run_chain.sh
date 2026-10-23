#!/bin/bash
# C2 wrap perf QA chain: runs strictly sequentially after perfbench pass 1 (GPU measurements must never overlap).
ROOT=/home/knotz2/code/KnotzCopperAx
NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node
OUT=$ROOT/progress/qa/c2-wrap/perf
cd $ROOT
mark() { echo "=== $1 $(date -Is) load $(cut -d' ' -f1-3 /proc/loadavg) gpu $(nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader 2>/dev/null)" | tee -a $OUT/chain_conditions.txt; }
# wait for pass 1
while ! grep -q '^exit ' $OUT/pass1.log 2>/dev/null; do sleep 10; done
mark "pass2 start"
$NODE tools/perfbench.mjs --quality high --nobuild --out $OUT/pass2 > $OUT/pass2.log 2>&1; echo "exit $?" >> $OUT/pass2.log
mark "pass2 end / nanguard A/B start"
$NODE tools/perfbench.mjs --nobuild --baseline self --base-extra "&nanguard=0" --stages 1,2,4 --phases combat,cast --out $OUT/nanguard_ab > $OUT/nanguard_ab.log 2>&1; echo "exit $?" >> $OUT/nanguard_ab.log
mark "nanguard end / s1 od-mats start"
$NODE tools/perfbench.mjs --nobuild --stages 1 --phases cast --no-gpu --od-mats cast --out $OUT/s1_odmats > $OUT/s1_odmats.log 2>&1; echo "exit $?" >> $OUT/s1_odmats.log
mark "od-mats end / realtime bench 1 start"
KCA_EXCLUSIVE=1 $NODE tools/capture.mjs --realtime --url "/?mode=bench&stages=1,2,3,4,5" --scenario tools/scenarios/perf_bench.mjs --out $OUT/rt_bench1 --timeout 2400000 > $OUT/rt_bench1.log 2>&1; echo "exit $?" >> $OUT/rt_bench1.log
mark "rt bench 1 end / 2 start"
KCA_EXCLUSIVE=1 $NODE tools/capture.mjs --realtime --url "/?mode=bench&stages=1,2,3,4,5" --scenario tools/scenarios/perf_bench.mjs --out $OUT/rt_bench2 --timeout 2400000 > $OUT/rt_bench2.log 2>&1; echo "exit $?" >> $OUT/rt_bench2.log
mark "rt bench 2 end / bossintro start"
for N in 1 2 3 4 5; do
  BI_STAGE=$N $NODE tools/capture.mjs --realtime --url "/?mode=title" --scenario tools/scenarios/bossintro.mjs --out $OUT/bi/s$N --timeout 300000 > $OUT/bi_s$N.log 2>&1; echo "exit $?" >> $OUT/bi_s$N.log
  mark "bossintro s$N end"
done
mark "context loss start"
FRAMES=30 $NODE tools/capture.mjs --url "/?mode=stage&stage=1&p1=brann&bot=1&seed=3" --warm 9000 --scenario tools/scenarios/context_loss.mjs --out $OUT/ctxloss --timeout 300000 > $OUT/ctxloss.log 2>&1; echo "exit $?" >> $OUT/ctxloss.log
mark "ctxloss end / select hands start"
$NODE tools/capture.mjs --url "/?mode=title&quality=high" --size 1920x1080 --scenario tools/scenarios/select_hands_perf.mjs --out $OUT/select_hands --timeout 300000 > $OUT/select_hands.log 2>&1; echo "exit $?" >> $OUT/select_hands.log
mark "select hands end / s4 flash start"
$NODE tools/capture.mjs --url "/?mode=stage&stage=4&p1=brann&p2=seraphine&bot=1&drs=0&quality=high&mute" --size 1920x1080 --warm 7000 --scenario tools/scenarios/s4_flash_perf.mjs --out $OUT/s4_flash --timeout 300000 > $OUT/s4_flash.log 2>&1; echo "exit $?" >> $OUT/s4_flash.log
mark "s4 flash end — CHAIN DONE"
echo CHAIN_DONE >> $OUT/chain_conditions.txt
