#!/bin/bash
ROOT=/home/knotz2/code/KnotzCopperAx; NODE=/home/knotz2/.local/share/fnm/aliases/default/bin/node; OUT=$ROOT/progress/qa/c2-wrap/perf; cd $ROOT
while ! grep -q CHAIN7_DONE $OUT/chain_conditions.txt 2>/dev/null; do sleep 10; done
echo "=== S3 boss GPU-process trace start $(date -Is) load $(cut -d' ' -f1-3 /proc/loadavg)" >> $OUT/chain_conditions.txt
BI_TRACE=1 BI_PROF=0 BI_STAGE=3 $NODE tools/capture.mjs --realtime --url "/?mode=title" --scenario tools/scenarios/bossintro.mjs --out $OUT/bi/s3_trace --timeout 400000 > $OUT/bi_s3_trace.log 2>&1; echo "exit $?" >> $OUT/bi_s3_trace.log
echo "=== S3 trace end $(date -Is)" >> $OUT/chain_conditions.txt
echo CHAIN8_DONE >> $OUT/chain_conditions.txt
