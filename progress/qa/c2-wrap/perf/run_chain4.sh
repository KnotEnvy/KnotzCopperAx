#!/bin/bash
ROOT=/home/knotz2/code/KnotzCopperAx; NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node; OUT=$ROOT/progress/qa/c2-wrap/perf; cd $ROOT
while ! grep -q CHAIN3_DONE $OUT/chain_conditions.txt 2>/dev/null; do sleep 10; done
echo "=== S3 boss first-draw diagnostics start $(date -Is) load $(cut -d' ' -f1-3 /proc/loadavg)" >> $OUT/chain_conditions.txt
$NODE tools/fdaudit.mjs "/?mode=stage&stage=3&p1=brann&bot=1" 3000 --boss > $OUT/fdaudit_s3.log 2>&1; echo "exit $?" >> $OUT/fdaudit_s3.log
KCA_EXCLUSIVE=1 $NODE tools/capture.mjs --realtime --url "/?mode=bench&stages=3&fd=1" --scenario tools/scenarios/perf_bench.mjs --out $OUT/rt_bench_s3_fd --timeout 900000 > $OUT/rt_bench_s3_fd.log 2>&1; echo "exit $?" >> $OUT/rt_bench_s3_fd.log
echo "=== S3 diagnostics end $(date -Is)" >> $OUT/chain_conditions.txt
echo CHAIN4_DONE >> $OUT/chain_conditions.txt
