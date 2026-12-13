#!/usr/bin/env python3
"""KnotzCopperAx project dashboard — data collector (private; not published to GitHub).

Reads local logs only and writes aggregates (no prompts, no file contents, no secrets):
  dashboard/data.js            window.KCA_DATA = {...}   (used by dashboard/index.html via the dev server)
  dashboard/kca-dashboard.html one self-contained file with the data inlined (to share)

Sources: Claude Code transcripts (~/.claude/projects/<KCA>), Codex rollouts (~/.codex/sessions, cwd = KCA), Muse sessions
(via T3's usage-scan cache), T3's orchestration database (threads, runs, sub-agents), git history, progress/items +
critic-board verdicts, public/assets GLBs, progress/locks/blender-peaks.json, and a machine snapshot.
Costs are API LIST-PRICE EQUIVALENTS from T3's model-rate table (what the tokens would cost on the public API), not bills.

Run: python3 dashboard/collect.py   (takes a few minutes: it streams ~20 GB of logs)
"""
import glob, json, os, re, sqlite3, struct, subprocess, sys, time
from collections import Counter, defaultdict
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME = os.path.expanduser('~')
KCA = '/home/knotz2/code/KnotzCopperAx'
CLAUDE_DIR = f'{HOME}/.claude/projects/-home-knotz2-code-KnotzCopperAx'
CODEX_DIR = f'{HOME}/.codex/sessions'
T3 = f'{HOME}/.t3/userdata'
TZ_OFFSET = -4  # America/New_York (EDT during the project)
t0 = time.time()

def log(*a):
    print(f'[{time.time()-t0:6.1f}s]', *a, file=sys.stderr, flush=True)

def day_of(ms):
    return datetime.fromtimestamp(ms / 1000, timezone(timedelta(hours=TZ_OFFSET))).strftime('%Y-%m-%d')

def local_dt(ms):
    return datetime.fromtimestamp(ms / 1000, timezone(timedelta(hours=TZ_OFFSET)))

def iso_ms(s):
    if not s: return None
    try: return datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp() * 1000
    except Exception: return None

def sh(cmd):
    try: return subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=120).stdout.strip()
    except Exception: return ''

# ---------------------------------------------------------------- prices (T3's litellm-style table)
RATES = json.load(open(f'{T3}/usage-model-rates.json'))['document']
def rate(model):
    for k in (f'anthropic.claude-{model.replace("claude-", "")}', f'azure/{model}', f'azure_ai/{model}', model, f'openai/{model}'):
        if k in RATES and RATES[k].get('input_cost_per_token') is not None: return RATES[k]
    return None

def cost(model, inp, cread, cwrite, out, cwrite_1h=0):
    r = rate(model)
    if not r: return None
    big = inp + cread > 272000 and 'input_cost_per_token_above_272k_tokens' in r
    g = lambda k: r.get(k + ('_above_272k_tokens' if big else ''), r.get(k)) or 0
    cw5 = cwrite - cwrite_1h
    return (inp * g('input_cost_per_token') + cread * g('cache_read_input_token_cost')
            + cw5 * (r.get('cache_creation_input_token_cost') or g('input_cost_per_token'))
            + cwrite_1h * (r.get('cache_creation_input_token_cost_above_1hr') or r.get('cache_creation_input_token_cost') or 0)
            + out * g('output_cost_per_token'))

# ---------------------------------------------------------------- token ledger
FAMILY = lambda m: 'Claude' if m.startswith('claude') else ('OpenAI' if m.startswith('gpt') else ('Muse' if 'muse' in m else 'Other'))
NICE = {'claude-opus-5-5': 'Opus 5.5', 'claude-fable-5-1': 'Fable 5.1', 'claude-sonnet-5-5': 'Sonnet 5.5', 'claude-haiku-5-5': 'Haiku 5.5',
        'gpt-6-astra': 'GPT-6 Astra', 'gpt-6.1-sol': 'GPT-6.1 Sol', 'gpt-6.1-terra': 'GPT-6.1 Terra', 'gpt-6-luna': 'GPT-6 Luna',
        'muse-spark-1.3-contributor': 'Muse Spark 1.3', 'codex-auto-review': 'Codex auto-review', 'gemini-4-argon-high': 'Gemini 4 Argon', 'gemini-3.8-flash-medium': 'Gemini 3.8 Flash', 'gemini-3.8-flash-high': 'Gemini 3.8 Flash'}
ledger = defaultdict(lambda: Counter())          # model -> counters
by_day = defaultdict(lambda: defaultdict(Counter))  # day -> model -> counters
by_effort = defaultdict(Counter)                 # "model|effort" -> counters
heat = Counter()                                 # (weekday, hour) -> requests
sessions_tokens = Counter()                      # session -> total tokens
sessions_model = {}
first_ms, last_ms = [1e18], [0]

def book(model, effort, ms, inp, cread, cwrite, out, reason, sess, cw1h=0):
    if not model or model.startswith('<'): return
    c = cost(model, inp, cread, cwrite, out, cw1h) or 0.0
    tot = inp + cread + cwrite + out
    for C in (ledger[model], by_day[day_of(ms)][model]):
        C['requests'] += 1; C['input'] += inp; C['cache_read'] += cread; C['cache_write'] += cwrite
        C['output'] += out; C['reasoning'] += reason; C['total'] += tot; C['cost'] += c
    e = by_effort[f'{model}|{effort or "default"}']; e['requests'] += 1; e['total'] += tot; e['cost'] += c; e['output'] += out
    d = local_dt(ms); heat[(d.weekday(), d.hour)] += 1
    sessions_tokens[sess] += tot; sessions_model[sess] = model
    first_ms[0] = min(first_ms[0], ms); last_ms[0] = max(last_ms[0], ms)

# tool mining (both providers)
tool_counts = Counter()
cmd_counts = Counter()
CMD_PATTERNS = {
    'Blender jobs (blender-run)': r'blender-run\.mjs', 'Game captures (capture.mjs)': r'capture\.mjs',
    'Perf benchmarks (perfbench)': r'perfbench', 'GLB validations': r'validate-glb', 'Model QA (qa_model.py)': r'qa_model\.py',
    'Git commits': r'git (-C \S+ )?commit\b', 'Critic prompts': r'critic_prompt\.mjs', 'Board medians': r'board_median\.mjs',
    'Image views (Read .png)': r'__READPNG__',
}
def mine_cmd(s):
    for k, p in CMD_PATTERNS.items():
        if re.search(p, s): cmd_counts[k] += 1

# ---- Claude transcripts
log('claude transcripts …')
seen = set(); n_files = 0; claude_bytes = 0
for f in glob.glob(f'{CLAUDE_DIR}/**/*.jsonl', recursive=True):
    n_files += 1; claude_bytes += os.path.getsize(f)
    sess = os.path.basename(f)[:-6]
    with open(f, errors='replace') as fh:
        for line in fh:
            if '"assistant"' not in line: continue
            try: d = json.loads(line)
            except Exception: continue
            if d.get('type') != 'assistant': continue
            m = d.get('message') or {}
            ts = iso_ms(d.get('timestamp')) or 0
            for b in m.get('content') or []:
                if isinstance(b, dict) and b.get('type') == 'tool_use':
                    key = ('t', b.get('id'))
                    if key in seen: continue
                    seen.add(key); name = b.get('name', '?'); tool_counts[f'Claude · {name}'] += 1
                    inp = b.get('input') or {}
                    if name == 'Bash': mine_cmd(str(inp.get('command', '')))
                    if name == 'Read' and str(inp.get('file_path', '')).lower().endswith(('.png', '.jpg')): cmd_counts['Image views (Read .png)'] += 1
            u = m.get('usage')
            if not u: continue
            key = (d.get('requestId'), m.get('id'))
            if key in seen: continue
            seen.add(key)
            cw = u.get('cache_creation_input_tokens') or 0
            cw1h = ((u.get('cache_creation') or {}).get('ephemeral_1h_input_tokens') or 0)
            reason = ((u.get('output_tokens_details') or {}).get('thinking_tokens') or 0)
            book(m.get('model') or '?', d.get('effort'), ts, u.get('input_tokens') or 0, u.get('cache_read_input_tokens') or 0,
                 cw, u.get('output_tokens') or 0, reason, 'c:' + sess, cw1h)
log('claude files', n_files)

# ---- Codex rollouts
log('codex rollouts …')
codex_files = 0; codex_bytes = 0
for f in glob.glob(f'{CODEX_DIR}/**/*.jsonl', recursive=True):
    with open(f, errors='replace') as fh:
        first = fh.readline()
        if KCA not in first: continue
        codex_files += 1; codex_bytes += os.path.getsize(f)
        model = None; effort = None; sess = 'x:' + os.path.basename(f)
        rseen = set()
        for line in fh:
            if '"turn_context"' in line or '"thread_settings_applied"' in line:
                try: d = json.loads(line)
                except Exception: continue
                p = d.get('payload') or {}
                ts_ = p.get('thread_settings') or p
                model = ts_.get('model') or model
                effort = ts_.get('reasoning_effort') or ts_.get('effort') or effort
            elif '"token_usage_record"' in line:
                try: d = json.loads(line)
                except Exception: continue
                p = d.get('payload') or {}
                rid = p.get('response_id')
                if rid in rseen: continue
                rseen.add(rid)
                u = p.get('usage') or {}
                inp_all = u.get('input_tokens') or 0; cached = u.get('cached_input_tokens') or 0
                book(model or '?', effort, iso_ms(d.get('timestamp')) or 0, max(inp_all - cached, 0), cached,
                     u.get('cache_write_input_tokens') or 0, u.get('output_tokens') or 0, u.get('reasoning_output_tokens') or 0, sess)
            elif '"custom_tool_call"' in line or '"function_call"' in line:
                try: d = json.loads(line)
                except Exception: continue
                p = d.get('payload') or {}
                if p.get('type') in ('custom_tool_call', 'function_call'):
                    tool_counts[f'Codex · {p.get("name", "?")}'] += 1
                    mine_cmd(str(p.get('input') or p.get('arguments') or ''))
log('codex files', codex_files)

# ---- Muse (critic seat) via T3's usage cache
log('muse …')
muse_sessions = 0
try:
    cache = json.load(open(f'{T3}/usage-scan-cache-v9.json'))
    mlist = cache['models']
    for path, v in cache['files'].items():
        if v.get('p') != 'muse' or not os.path.exists(path): continue
        if sh(f'grep -c -m1 KnotzCopperAx "{path}"') in ('', '0'): continue
        muse_sessions += 1
        for r in v.get('r', []):
            book(mlist[r[1]] if r[1] < len(mlist) else 'muse-spark-1.3-contributor', None, r[0], r[3], r[4], r[5], r[6], r[7], 'm:' + path)
except Exception as e:
    log('muse skipped', e)

# ---------------------------------------------------------------- T3 orchestration: threads, runs, agents
log('t3 database …')
db = sqlite3.connect(f'file:{T3}/statev2.sqlite?mode=ro', uri=True)
PID = db.execute("select project_id from projection_projects where workspace_root=?", (KCA,)).fetchone()[0]
threads = {r[0]: {'title': r[1], 'created': r[2], 'payload': r[3]} for r in db.execute(
    "select thread_id,title,created_at,payload_json from orchestration_v2_projection_threads where project_id=?", (PID,))}
def role_of(title):
    t = (title or '').lower()
    for k, ws in [('Critic seat', ['critic', 'seat', 'board r', 'verdict', 'judge']), ('Committer', ['commit']), ('Board pack', ['pack']),
                  ('Fixer', ['fix']), ('Orchestrator', ['orchestr']), ('Repo / publish', ['publish', 'clean', 'merge', 'github']),
                  ('QA / gates', ['qa', 'gate', 'perf', 'bench', 'check', 'audit', 'verify', 'probe', 'clipcheck']),
                  ('Reference art', ['ref', 'concept', 'image']), ('Builder', ['build', 'rebuild', 'release', 'integrat', 'team', 'body', 'armour', 'hair', 'anim', 'stage', 'kit', 'scene', 'sculpt', 'texture',
                  'ui', 'weapon', 'marauder', ' ai', 'seraphine', 'brann', 'gorrim', 'fire', 'hit fx', 'boss', 'viper', 'earth', 'magic',
                  'enemy', 'combat', 'mane', 'mount', 'camp', 'skill test', 'finish', 'resume', 'lookdev', 'ogre', 'skeleton', 'knight'])]:
        if any(w in t for w in ws): return k
    return 'Other'
runs = []
for r in db.execute("select thread_id,status,requested_at,completed_at,payload_json from orchestration_v2_projection_runs"):
    if r[0] not in threads: continue
    try: p = json.loads(r[4] or '{}')
    except Exception: p = {}
    ms = p.get('modelSelection') or {}
    opts = {o.get('id'): o.get('value') for o in (ms.get('options') or []) if isinstance(o, dict)} if isinstance(ms.get('options'), list) else (ms.get('options') or {})
    a, b = iso_ms(r[2]), iso_ms(r[3])
    runs.append({'thread': r[0], 'status': r[1], 'start': a, 'end': b, 'model': ms.get('model') or '?',
                 'effort': opts.get('effort') or opts.get('reasoningEffort') or 'default',
                 'top': not r[0].startswith('thread:delegated-task'), 'title': threads[r[0]]['title']})
log('runs', len(runs))
agent_rows = defaultdict(Counter)
for x in runs:
    k = f"{x['model']}|{x['effort']}"
    agent_rows[k]['runs'] += 1
    if x['start'] and x['end'] and x['end'] > x['start']: agent_rows[k]['hours'] += (x['end'] - x['start']) / 3.6e6
delegated = [t for t in threads if t.startswith('thread:delegated-task')]
role_counter = Counter(role_of(threads[t]['title']) for t in delegated)
role_model = defaultdict(Counter)
first_run_model = {}
for x in sorted(runs, key=lambda x: x['start'] or 0):
    if not x['top'] and x['thread'] not in first_run_model: first_run_model[x['thread']] = x['model']
for t in delegated: role_model[role_of(threads[t]['title'])][NICE.get(first_run_model.get(t, '?'), first_run_model.get(t, '?'))] += 1
# concurrency timeline (agents running at once, sampled every 10 min) + per-day agent hours
events = []
for x in runs:
    if x['start'] and x['end'] and x['end'] > x['start']:
        events += [(x['start'], 1), (x['end'], -1)]
events.sort(); cur = 0; peak = (0, 0); conc = {}
for ts, dlt in events:
    cur += dlt
    if cur > peak[0]: peak = (cur, ts)
    slot = int(ts // 600000) * 600000; conc[slot] = max(conc.get(slot, 0), cur)
day_hours = defaultdict(lambda: Counter())
for x in runs:
    if x['start'] and x['end'] and x['end'] > x['start']:
        day_hours[day_of(x['start'])]['top' if x['top'] else 'agents'] += (x['end'] - x['start']) / 3.6e6
longest = sorted([x for x in runs if x['start'] and x['end'] and not x['top']], key=lambda x: x['start'] - x['end'])[:12]
owner_msgs = 0; owner_words = 0
for r in db.execute("select thread_id,payload_json from orchestration_v2_projection_messages where role='user'"):
    if r[0] in threads and not r[0].startswith('thread:delegated-task'):
        try: txt = json.loads(r[1] or '{}').get('text') or ''
        except Exception: txt = ''
        if txt.startswith('Delegated task') or txt.startswith('<'): continue
        owner_msgs += 1; owner_words += len(txt.split())

# ---------------------------------------------------------------- git
log('git …')
commits = []
out = sh(f'git -C {ROOT} log master --no-merges --format="@@%H|%ct|%s|%b" --numstat')
cur = None
for line in out.split('\n'):
    if line.startswith('@@'):
        h, ct, subj, *_ = line[2:].split('|', 3) + ['']
        cur = {'h': h[:8], 't': int(ct) * 1000, 's': subj, 'add': 0, 'del': 0, 'files': 0}; commits.append(cur)
    elif cur and re.match(r'^\d+\t\d+\t', line):
        a, d_, _ = line.split('\t', 2); cur['add'] += int(a); cur['del'] += int(d_); cur['files'] += 1
    elif cur and re.match(r'^-\t-\t', line):
        cur['files'] += 1
trailers = Counter(re.findall(r'Co-Authored-By: Claude ([A-Za-z]+ [\d.]+)', sh(f'git -C {ROOT} log master --format=%b')))
loc = Counter(); files_by_area = Counter()
for p in sh(f'git -C {ROOT} ls-files').split('\n'):
    ext = os.path.splitext(p)[1].lower(); area = p.split('/')[0] if '/' in p else '(root)'
    files_by_area[area] += 1
    if ext in ('.js', '.mjs', '.py', '.glsl', '.html', '.css', '.sh'):
        try:
            with open(os.path.join(ROOT, p), 'rb') as fh: loc[f'{ext[1:]}'] += sum(1 for _ in fh)
        except Exception: pass
src_loc = Counter()
for p in sh(f'git -C {ROOT} ls-files src').split('\n'):
    if p.endswith('.js'):
        try:
            with open(os.path.join(ROOT, p), 'rb') as fh: src_loc[p.split('/')[1] if p.count('/') > 1 else 'src'] += sum(1 for _ in fh)
        except Exception: pass
docs_words = 0
for p in glob.glob(f'{ROOT}/docs/**/*.md', recursive=True) + glob.glob(f'{ROOT}/docs/**/*.txt', recursive=True):
    try: docs_words += len(open(p, errors='replace').read().split())
    except Exception: pass

# ---------------------------------------------------------------- scores and critic boards
log('scores …')
items = []
for f in sorted(glob.glob(f'{ROOT}/progress/items/*.json')):
    j = json.load(open(f))
    hist = [{'t': iso_ms(h.get('t')), 'score': h.get('score'), 'iter': h.get('iter')} for h in j.get('history') or [] if h.get('score') is not None]
    items.append({'id': j.get('id'), 'title': j.get('title'), 'score': j.get('score'), 'status': j.get('status'), 'history': hist})
seat_stats = defaultdict(lambda: {'n': 0, 'sum': 0.0, 'pass': 0}); boards = 0
for f in glob.glob(f'{ROOT}/progress/qa/board-*/*/board.json'): boards += 1
for f in glob.glob(f'{ROOT}/progress/qa/board-*/*/seat-*.json'):
    try: j = json.load(open(f))
    except Exception: continue
    seat = os.path.basename(f)[5:-5]
    if isinstance(j.get('avg'), (int, float)):
        s = seat_stats[seat]; s['n'] += 1; s['sum'] += j['avg']; s['pass'] += j.get('verdict') == 'PASS'

# ---------------------------------------------------------------- assets
log('assets …')
def glb_info(path):
    try:
        with open(path, 'rb') as fh:
            hdr = fh.read(12); ln, typ = struct.unpack('<II', fh.read(8))
            j = json.loads(fh.read(ln))
        acc = j.get('accessors', []); tris = 0
        for m in j.get('meshes', []):
            for pr in m.get('primitives', []):
                if 'indices' in pr: tris += acc[pr['indices']]['count'] // 3
                elif 'POSITION' in pr.get('attributes', {}): tris += acc[pr['attributes']['POSITION']]['count'] // 3
        joints = sum(len(s.get('joints', [])) for s in j.get('skins', []))
        return tris, joints, len(j.get('materials', [])), len(j.get('images', []))
    except Exception:
        return None, None, None, None
assets = []
for p in sorted(glob.glob(f'{ROOT}/public/assets/models/*.glb')):
    tris, joints, mats, imgs = glb_info(p)
    n = os.path.basename(p)[:-4]
    kind = n.split('_')[0]
    assets.append({'name': n, 'kind': kind, 'mb': round(os.path.getsize(p) / 1e6, 2), 'tris': tris, 'joints': joints, 'materials': mats, 'images': imgs})
tex = glob.glob(f'{ROOT}/public/assets/textures/**/*.*', recursive=True)
tex_mb = sum(os.path.getsize(p) for p in tex) / 1e6

# ---------------------------------------------------------------- Blender + machine + disk
peaks = []
try:
    for r in json.load(open(f'{ROOT}/progress/locks/blender-peaks.json')).get('runs', []):
        peaks.append({'mb': r.get('peakMB'), 'what': (r.get('script') or '') + (f" ({r['mode']})" if r.get('mode') else ''), 'min': r.get('min'), 't': iso_ms(r.get('at'))})
except Exception as e:
    log('peaks', e)
machine = {
    'cpu': sh("lscpu | sed -n 's/^Model name: *//p' | head -1"), 'cores': sh('nproc'),
    'gpu': sh('nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>/dev/null | head -1'),
    'ram_gb': round(int(sh("awk '/MemTotal/{print $2}' /proc/meminfo") or 0) / 1048576, 1),
    'os': sh('. /etc/os-release; echo "$PRETTY_NAME"'), 'kernel': sh('uname -r'),
    'node': sh('/home/knotz2/.local/share/fnm/node-versions/v24.21.0/installation/bin/node -v'),
    'blender': sh("ls -d ~/blender* /opt/blender* 2>/dev/null | head -1 | xargs -r basename") or sh('grep -o "Blender [0-9.]*" -m1 ' + ROOT + '/docs/ART_PIPELINE.md'),
    'three': sh(f"node -e \"console.log(require('{ROOT}/node_modules/three/package.json').version)\" 2>/dev/null") or sh(f"grep -m1 '\"version\"' {ROOT}/node_modules/three/package.json | grep -o '[0-9][0-9.]*'"),
    'disk': sh("df -h / | tail -1 | awk '{print $3\" used of \"$2}'"),
}
def du(p):
    try: return round(int(sh(f'du -sb "{p}" 2>/dev/null | cut -f1') or 0) / 1e9, 2)
    except Exception: return None
disk = {'Game repo history (.git)': du(f'{ROOT}/.git'), 'Work in progress (progress/)': du(f'{ROOT}/progress'),
        'Shipped game assets (public/assets)': du(f'{ROOT}/public/assets'), 'Claude transcripts': round(claude_bytes / 1e9, 2),
        'Codex transcripts (KCA)': round(codex_bytes / 1e9, 2), 'Asset library (~/kca-assets)': du(f'{HOME}/kca-assets')}
gen_images = len(glob.glob(f'{HOME}/.codex/generated_images/**/*.png', recursive=True))
ref_sheets = len(glob.glob(f'{ROOT}/docs/refs/**/*.png', recursive=True))

# ---------------------------------------------------------------- assemble
models = []
for m, C in ledger.items():
    models.append({'model': m, 'name': NICE.get(m, m), 'family': FAMILY(m), **{k: round(v, 4) if k == 'cost' else int(v) for k, v in C.items()}})
models.sort(key=lambda x: -x['total'])
days = sorted(set(by_day) | set(day_hours) | {day_of(c['t']) for c in commits})
data = {
    'generated': datetime.now(timezone(timedelta(hours=TZ_OFFSET))).isoformat(timespec='minutes'),
    'span': {'project_start': min(c['t'] for c in commits) if commits else None, 'logs_start': first_ms[0], 'last': last_ms[0]},
    'machine': machine, 'disk': disk,
    'models': models,
    'daily': [{'day': d, 'models': {m: {'total': int(C['total']), 'cost': round(C['cost'], 4), 'output': int(C['output'])} for m, C in by_day[d].items()},
               'agent_hours': round(day_hours[d]['agents'], 2), 'lead_hours': round(day_hours[d]['top'], 2),
               'commits': sum(1 for c in commits if day_of(c['t']) == d)} for d in days],
    'effort': [{'model': k.split('|')[0], 'effort': k.split('|')[1], **{kk: round(vv, 4) for kk, vv in v.items()}} for k, v in by_effort.items()],
    'heat': [[wd, h, n] for (wd, h), n in heat.items()],
    'agents': {
        'threads': len(threads), 'delegated': len(delegated), 'top_level': len(threads) - len(delegated), 'runs': len(runs),
        'by_model_effort': [{'model': k.split('|')[0], 'effort': k.split('|')[1], 'runs': int(v['runs']), 'hours': round(v['hours'], 2)} for k, v in agent_rows.items()],
        'roles': dict(role_counter), 'role_models': {k: dict(v) for k, v in role_model.items()},
        'peak_concurrency': peak[0], 'peak_at': peak[1], 'concurrency': sorted([[k, v] for k, v in conc.items()]),
        'longest': [{'title': x['title'], 'model': x['model'], 'effort': x['effort'], 'hours': round((x['end'] - x['start']) / 3.6e6, 2), 'start': x['start']} for x in longest],
        'owner_messages': owner_msgs, 'owner_words': owner_words,
    },
    'tools': {'calls': dict(tool_counts.most_common(40)), 'commands': dict(cmd_counts)},
    'sessions': {'claude_files': n_files, 'codex_files': codex_files, 'muse_sessions': muse_sessions,
                 'biggest': [{'session': s.split(':', 1)[0], 'model': sessions_model[s], 'tokens': int(t)} for s, t in sessions_tokens.most_common(10)]},
    'git': {'commits': [{'t': c['t'], 's': c['s'][:110], 'add': c['add'], 'del': c['del'], 'files': c['files'], 'h': c['h']} for c in commits],
            'trailers': dict(trailers), 'loc': dict(loc), 'src_loc': dict(src_loc), 'files_by_area': dict(files_by_area.most_common(14)), 'docs_words': docs_words},
    'items': items, 'boards': boards,
    'seats': [{'seat': k, 'n': v['n'], 'avg': round(v['sum'] / v['n'], 2), 'pass': v['pass']} for k, v in seat_stats.items() if v['n']],
    'assets': assets, 'textures': {'files': len(tex), 'mb': round(tex_mb, 1)},
    'blender': {'peaks': peaks}, 'images': {'generated': gen_images, 'ref_sheets': ref_sheets},
}
js = 'window.KCA_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n'
open(f'{ROOT}/dashboard/data.js', 'w').write(js)
tpl = open(f'{ROOT}/dashboard/index.html').read()
open(f'{ROOT}/dashboard/kca-dashboard.html', 'w').write(tpl.replace('<script src="data.js"></script>', '<script>' + js.replace('</', '<\\/') + '</script>'))
log('done', len(models), 'models,', sum(m['requests'] for m in models), 'requests')
