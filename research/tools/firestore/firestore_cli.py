#!/usr/bin/env python3
"""Firestore for Matrix Todo Tab research. Read-only.

    python research/tools/firestore/firestore_cli.py export            pull Auth users + users/ docs + global tasks into one JSON file
    python research/tools/firestore/firestore_cli.py overview          signups, activity, retention, feature use (from the newest export)
    python research/tools/firestore/firestore_cli.py users             one row per account: what they have and when they last touched it
    python research/tools/firestore/firestore_cli.py user WHO [--show] one account in detail (--show prints their task texts)
    python research/tools/firestore/firestore_cli.py tasks [--text]    the global "community" tasks collection: volume per day (--text prints them)
    python research/tools/firestore/firestore_cli.py doc PATH          one document's raw fields (live read)

WHO: an email, a uid, or the first characters of a uid.
Everything except `export` and `doc` reads the newest research/sources/firestore/data/export-YYYY-MM-DD.json, so
analysis costs no Firestore reads. `export` costs one read per users/ doc + one per global task.
Users' own words: print only what the question needs. The data folder is gitignored.

What the extension writes (chrome-extension/js/cloud.js; before 1.3.0, js/sandbox.js):
  tasks/{auto}   one doc per task added while "community tasks" is on: {id,text,completed,category,group,timestamp}.
                 Append-only: updates/deletes are sent but never handled, so `completed` is always the value at creation.
                 No uid is stored, so these can't be tied to a person.
  users/{uid}    the signed-in backup. Written with set({'data.KEY': value}, merge) which Firestore stores as a
                 top-level field literally named "data.KEY" (set() doesn't expand dots), so both that shape and a
                 nested `data` map are read here.
  Firebase Auth  every Google sign-in: email, created, last sign-in.

Credentials, first found: FIREBASE_SERVICE_ACCOUNT (JSON) or FIREBASE_SERVICE_ACCOUNT_FILE (a path) in the environment
or research/tools/.env; else research/tools/firestore/serviceAccountKey.json; else Application Default Credentials
(`gcloud auth application-default login` with an account that can read project matrix-todo-landing-page).
Needs `pip install -r research/tools/firestore/requirements.txt`.
"""
import collections, datetime as dt, json, os, re, sys
from pathlib import Path

import warnings
warnings.filterwarnings('ignore')

try:
    import firebase_admin
    from firebase_admin import auth, credentials, firestore
except ImportError:
    sys.exit('firestore_cli.py needs firebase-admin: pip install -r research/tools/firestore/requirements.txt')

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
DATA = ROOT / 'research' / 'sources' / 'firestore' / 'data'
PROJECT = 'matrix-todo-landing-page'
OWN = {'aladynjr@gmail.com', 'njraladdin@gmail.com', 'njraladdinbackup@gmail.com'}

# localStorage keys the extension syncs (chrome-extension/js/storage.js saveData)
KEYS = ['matrix-tasks', 'matrix-activity-log', 'matrix-tasks-history', 'matrix-notes', 'matrix-documents',
        'matrix-diagram-entities', 'matrix-diagram-connections', 'matrix-current-task', 'matrix-bg',
        'matrix-rain-active', 'matrix-todo-seen-updates']


# ---------------------------------------------------------------- setup

def load_env(path):
    if not path.exists():
        return
    for line in path.read_text(encoding='utf-8').splitlines():
        key, eq, value = line.strip().partition('=')
        if eq and key and not key.startswith('#') and key.strip() not in os.environ:
            os.environ[key.strip()] = value.strip().strip('"').strip("'")


def connect():
    load_env(HERE.parent / '.env')
    load_env(HERE / '.env')
    if os.environ.get('FIREBASE_SERVICE_ACCOUNT'):
        info = json.loads(os.environ['FIREBASE_SERVICE_ACCOUNT'])
        info['private_key'] = info['private_key'].replace('\\n', '\n')
        cred = credentials.Certificate(info)
    elif os.environ.get('FIREBASE_SERVICE_ACCOUNT_FILE') or (HERE / 'serviceAccountKey.json').exists():
        cred = credentials.Certificate(str(os.environ.get('FIREBASE_SERVICE_ACCOUNT_FILE') or HERE / 'serviceAccountKey.json'))
    else:
        os.environ.setdefault('GOOGLE_CLOUD_QUOTA_PROJECT', PROJECT)  # the Auth API refuses user ADC without one
        cred = credentials.ApplicationDefault()
    firebase_admin.initialize_app(cred, {'projectId': PROJECT})
    return firestore.client()


db = None


# ---------------------------------------------------------------- helpers

def iso(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):  # epoch ms
        v = dt.datetime.fromtimestamp(v / 1000, dt.timezone.utc)
    if hasattr(v, 'astimezone'):
        v = v.astimezone(dt.timezone.utc)
        return v.strftime('%Y-%m-%dT%H:%M:%S.') + f'{v.microsecond // 1000:03d}Z'
    return str(v)


def day(v):
    return (iso(v) or '')[:10]


def parse(v):
    try:
        return dt.datetime.fromisoformat(str(v).replace('Z', '+00:00'))
    except Exception:
        return None


def plain(v):
    if isinstance(v, dict):
        return {k: plain(x) for k, x in v.items()}
    if isinstance(v, list):
        return [plain(x) for x in v]
    if hasattr(v, 'astimezone'):
        return iso(v)
    if hasattr(v, 'path') and hasattr(v, 'id'):
        return v.path
    return v


def options(argv):
    out = {'_': []}
    i = 0
    while i < len(argv):
        a = argv[i]
        if a.startswith('--'):
            nxt = argv[i + 1] if i + 1 < len(argv) else None
            if nxt is None or nxt.startswith('--'):
                out[a[2:]] = True
            else:
                out[a[2:]] = nxt
                i += 1
        else:
            out['_'].append(a)
        i += 1
    return out


def user_data(raw):
    """users/{uid} -> {key: value}, from either the nested `data` map or literal 'data.KEY' fields"""
    out = dict(raw.get('data') or {}) if isinstance(raw.get('data'), dict) else {}
    for k, v in raw.items():
        if k.startswith('data.'):
            out.setdefault(k[5:], v)
    return out


def newest_export():
    files = sorted(DATA.glob('export-*.json'))
    if not files:
        sys.exit('no export yet: run `export` first')
    return json.loads(files[-1].read_text(encoding='utf-8')), files[-1]


def stamps(items, *fields):
    out = []
    for it in items or []:
        if isinstance(it, dict):
            for f in fields:
                t = parse(it.get(f))
                if t:
                    out.append(t)
    return out


def summarize(acct):
    """what one account's backup holds"""
    d = acct.get('data') or {}
    tasks = d.get('matrix-tasks') if isinstance(d.get('matrix-tasks'), list) else []
    log = d.get('matrix-activity-log') if isinstance(d.get('matrix-activity-log'), list) else []
    hist = d.get('matrix-tasks-history') if isinstance(d.get('matrix-tasks-history'), dict) else {}
    notes = d.get('matrix-notes') if isinstance(d.get('matrix-notes'), list) else []
    docs = d.get('matrix-documents') if isinstance(d.get('matrix-documents'), list) else []
    ents = d.get('matrix-diagram-entities') if isinstance(d.get('matrix-diagram-entities'), list) else []
    conns = d.get('matrix-diagram-connections') if isinstance(d.get('matrix-diagram-connections'), list) else []
    hist_tasks = [t for v in hist.values() if isinstance(v, list) for t in v]
    times = stamps(tasks, 'timestamp', 'completedAt') + stamps(log, 'timestamp') + stamps(hist_tasks, 'timestamp', 'completedAt') \
        + stamps(notes + docs + ents, 'timestamp', 'createdAt', 'updatedAt')
    active_days = {t.date().isoformat() for t in times}
    return {
        'tasks': len(tasks), 'done': sum(1 for t in tasks if isinstance(t, dict) and t.get('completed')),
        'urgent': sum(1 for t in tasks if isinstance(t, dict) and t.get('category') == 'urgent'),
        'groups': len({t.get('group') for t in tasks if isinstance(t, dict) and t.get('group')}),
        'history_days': len(hist), 'history_tasks': len(hist_tasks), 'log': len(log),
        'notes': len(notes), 'documents': len(docs), 'doc_chars': sum(len(str(x.get('content') or '')) for x in docs if isinstance(x, dict)),
        'diagram': len(ents), 'connections': len(conns),
        'first': min(times).date().isoformat() if times else None,
        'last': max(times).date().isoformat() if times else None,
        'active_days': len(active_days), 'keys': sorted(d.keys()),
    }


# ---------------------------------------------------------------- commands

def cmd_export(opts):
    out = {'exportedAt': iso(dt.datetime.now(dt.timezone.utc)), 'project': PROJECT, 'auth': [], 'users': [], 'tasks': []}
    try:
        for u in auth.list_users().iterate_all():
            m = u.user_metadata
            out['auth'].append({'uid': u.uid, 'email': u.email, 'name': u.display_name,
                                'providers': [p.provider_id for p in u.provider_data],
                                'created': iso(m.creation_timestamp), 'lastSignIn': iso(m.last_sign_in_timestamp),
                                'lastRefresh': iso(getattr(m, 'last_refresh_timestamp', None)), 'disabled': u.disabled})
    except Exception as e:
        print(f'auth: could not list users ({e.__class__.__name__}: {str(e)[:160]})')
    for d in db.collection('users').stream():
        raw = d.to_dict() or {}
        out['users'].append({'uid': d.id, 'data': plain(user_data(raw)),
                             'other': plain({k: v for k, v in raw.items() if k != 'data' and not k.startswith('data.')}),
                             'shape': 'nested' if isinstance(raw.get('data'), dict) else 'dotted'})
    for d in db.collection('tasks').stream():
        out['tasks'].append({'docId': d.id, **plain(d.to_dict() or {})})
    DATA.mkdir(parents=True, exist_ok=True)
    path = DATA / f"export-{out['exportedAt'][:10]}.json"
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"{path.relative_to(ROOT)}: {len(out['auth'])} auth users, {len(out['users'])} users/ docs, {len(out['tasks'])} global tasks")


def accounts(ex):
    """auth users and users/ docs joined by uid, own accounts dropped"""
    by = {}
    for a in ex['auth']:
        by[a['uid']] = {'uid': a['uid'], 'auth': a, 'data': None}
    for u in ex['users']:
        by.setdefault(u['uid'], {'uid': u['uid'], 'auth': None})['data'] = u['data']
    return [a for a in by.values() if ((a['auth'] or {}).get('email') or '') not in OWN]


def cmd_overview(opts):
    ex, path = newest_export()
    now = parse(ex['exportedAt'])
    accts = accounts(ex)
    print(f"{path.name}  (exported {ex['exportedAt'][:16]})\n")
    signed = [a for a in accts if a['auth']]
    print(f"Accounts (own excluded): {len(accts)}  · with sign-in: {len(signed)}  · with a backup doc: {sum(1 for a in accts if a['data'])}")
    by_month = collections.Counter(day(a['auth']['created'])[:7] for a in signed)
    print('Signups by month: ' + '  '.join(f'{m} {n}' for m, n in sorted(by_month.items())))
    gaps = []
    for a in signed:
        c, l = parse(a['auth']['created']), parse(a['auth']['lastRefresh'] or a['auth']['lastSignIn'])
        if c and l:
            gaps.append((l - c).days)
    if gaps:
        b = collections.Counter('same day' if g < 1 else '1-7d' if g <= 7 else '8-30d' if g <= 30 else '31-90d' if g <= 90 else '90d+' for g in gaps)
        print('Created -> last seen (Auth): ' + '  '.join(f'{k} {b[k]}' for k in ['same day', '1-7d', '8-30d', '31-90d', '90d+'] if b[k]))
        recent = sum(1 for a in signed if (l := parse(a['auth']['lastRefresh'] or a['auth']['lastSignIn'])) and (now - l).days <= 30)
        print(f'Seen by Auth in the last 30 days: {recent}')

    sums = [summarize(a) for a in accts if a['data']]
    if sums:
        print(f'\nBackups ({len(sums)})')
        for label, key in [('tasks', 'tasks'), ('notes', 'notes'), ('documents', 'documents'), ('diagram blocks', 'diagram'),
                           ('activity log events', 'log'), ('history days', 'history_days')]:
            vals = sorted(s[key] for s in sums)
            users_ = sum(1 for v in vals if v)
            print(f'  {label:<20} used by {users_:>3}/{len(sums)}   total {sum(vals):>6}   median (users) {vals[len(vals) // 2] if vals else 0:>4}   max {vals[-1] if vals else 0}')
        print(f"  urgent tasks used by {sum(1 for s in sums if s['urgent'])}, #groups by {sum(1 for s in sums if s['groups'])}")
        ad = collections.Counter('1 day' if s['active_days'] <= 1 else '2-7' if s['active_days'] <= 7 else '8-30' if s['active_days'] <= 30 else '30+' for s in sums)
        print('  active days (from item timestamps): ' + '  '.join(f'{k} {ad[k]}' for k in ['1 day', '2-7', '8-30', '30+'] if ad[k]))

    t = ex['tasks']
    if t:
        days = collections.Counter(day(x.get('timestamp')) for x in t)
        print(f"\nGlobal community tasks: {len(t)} over {len(days)} days, {days and min(days)} .. {days and max(days)}")
        months = collections.Counter(d[:7] for d in days.elements())
        print('  per month: ' + '  '.join(f'{m} {n}' for m, n in sorted(months.items())))


def cmd_users(opts):
    ex, _ = newest_export()
    rows = []
    for a in accounts(ex):
        s = summarize({'data': a['data']}) if a['data'] else None
        au = a['auth'] or {}
        rows.append((day(au.get('created')) or '-', a['uid'][:8], (au.get('email') or '-')[:30],
                     day(au.get('lastRefresh') or au.get('lastSignIn')) or '-', s))
    rows.sort()
    print(f"{'created':<11} {'uid':<9}{'email':<31}{'last seen':<11} tasks done notes docs diag  log  days  first      last")
    for c, u, e, l, s in rows:
        if s:
            print(f"{c:<11} {u:<9}{e:<31}{l:<11} {s['tasks']:>5} {s['done']:>4} {s['notes']:>5} {s['documents']:>4} {s['diagram']:>4} {s['log']:>4} {s['active_days']:>5}  {s['first'] or '-':<10} {s['last'] or '-'}")
        else:
            print(f'{c:<11} {u:<9}{e:<31}{l:<11}  (no backup doc)')


def cmd_user(opts):
    if not opts['_']:
        sys.exit('user needs WHO (email, uid or uid prefix)')
    who = opts['_'][0]
    ex, _ = newest_export()
    hits = [a for a in accounts(ex) if a['uid'].startswith(who) or ((a['auth'] or {}).get('email') == who)]
    if len(hits) != 1:
        sys.exit(f'{len(hits)} accounts match {who}')
    a = hits[0]
    print(json.dumps(a['auth'], indent=1, ensure_ascii=False))
    if not a['data']:
        print('no backup doc')
        return
    print(json.dumps(summarize({'data': a['data']}), indent=1))
    if opts.get('show'):
        for t in a['data'].get('matrix-tasks') or []:
            print(f"  {'x' if t.get('completed') else ' '} {day(t.get('timestamp'))} {t.get('category', ''):<7} {t.get('group') or '':<10} {t.get('text')}")


def cmd_tasks(opts):
    ex, _ = newest_export()
    t = sorted(ex['tasks'], key=lambda x: iso(x.get('timestamp')) or '')
    days = collections.Counter(day(x.get('timestamp')) for x in t)
    for d, n in sorted(days.items()):
        print(f'{d}  {n:>4}  {"#" * min(n, 80)}')
    if opts.get('text'):
        print()
        for x in t:
            print(f"{iso(x.get('timestamp'))[:16]}  {x.get('category') or '':<7} {x.get('group') or '':<10} {x.get('text')}")


def cmd_doc(opts):
    if not opts['_']:
        sys.exit('doc needs PATH, e.g. users/UID')
    snap = db.document(opts['_'][0]).get()
    print(json.dumps(plain(snap.to_dict()), indent=1, ensure_ascii=False) if snap.exists else 'no such document')


COMMANDS = {'export': cmd_export, 'overview': cmd_overview, 'users': cmd_users, 'user': cmd_user,
            'tasks': cmd_tasks, 'doc': cmd_doc}
LIVE = {'export', 'doc'}

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in COMMANDS:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf-8')
    if sys.argv[1] in LIVE:
        db = connect()
    COMMANDS[sys.argv[1]](options(sys.argv[2:]))
