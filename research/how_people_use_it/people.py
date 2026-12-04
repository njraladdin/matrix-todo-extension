"""Split the community `tasks` collection into sessions and likely people.

Read-only over the cached export (no Firestore reads). Prints counts only, unless --dump DIR is given: then it
writes one text file per person (their tasks, with text) into DIR, which must be outside the repo or gitignored.

    python -I research/how_people_use_it/people.py research/sources/firestore/data/export-2026-12-03.json
    python -I research/how_people_use_it/people.py EXPORT --dump C:/path/outside/repo

How people are told apart (there is no uid):
- `id` is the client's Date.now() when the task was typed; `timestamp` is Firestore's serverTimestamp. So
  timestamp - id = the device's clock offset + write latency. Offsets differ by seconds between machines and move
  slowly on one machine, so it works as a rough device fingerprint ("skew").
- A session: tasks in time order, each within GAP minutes of the previous one of the same session, with skew within
  SKEW_TOL ms of that session's running median. Two people typing at once land in different sessions when their
  clocks differ.
- Sessions are joined into people by shared custom #group names (a group used in two sessions = same person), and
  by the same task text (12+ characters) typed again in another session (at most 6 sessions), and by 2+
  shared rare words (4+ letters, in at most 4 sessions), then by hand in the round file (language, hours, skew) where groups don't reach.
"""
import json, sys, datetime as dt, statistics, collections, os, re

GAP_MIN = 20
SKEW_TOL = 1500
# Groups too generic to prove two sessions are one person.
GENERIC = {"TODAY", "WORK", "PERSONAL", "TO-DO", "TODO", "NORMAL", "1", "2", "3", "BACKLOG", "SCHOOL", "HOME",
           "URGENT", "IMPORTANT", "DAILY", "TASKS", "MISC", "OTHER", "STUDY", "HW", "CLASS", "GROUP_NAME",
           "<GROUP_NAME>", "PROJECT", "PROJECTS", "LIFE", "HEALTH", "FINANCE", "GYM", "SHOPPING", "MORNING",
           "TOMORROW", "WEEK", "LATER", "NOW", "IDEAS", "JOB", "CHORES"}


def load(path):
    d = json.load(open(path, encoding="utf-8"))
    out = []
    for x in d["tasks"]:
        t = dt.datetime.fromisoformat(x["timestamp"].replace("Z", "+00:00"))
        i = x.get("id") or ""
        founder = i.startswith("task-")
        skew = (t.timestamp() * 1000 - int(i)) if i.isdigit() else None
        out.append(dict(x, t=t, skew=skew, founder=founder))
    out.sort(key=lambda r: r["t"])
    return out


def sessionize(tasks):
    sessions = []  # each: list of tasks
    open_ = []
    for r in tasks:
        if r["founder"]:
            continue
        best = None
        for s in open_:
            last = s[-1]
            if (r["t"] - last["t"]).total_seconds() > GAP_MIN * 60:
                continue
            sk = [x["skew"] for x in s[-8:] if x["skew"] is not None]
            if r["skew"] is None or not sk:
                d = 0
            else:
                d = abs(r["skew"] - statistics.median(sk))
            if d <= SKEW_TOL and (best is None or d < best[0]):
                best = (d, s)
        if best:
            best[1].append(r)
        else:
            s = [r]
            sessions.append(s)
            open_.append(s)
        open_ = [s for s in open_ if (r["t"] - s[-1]["t"]).total_seconds() <= GAP_MIN * 60]
    return sessions


TEXT_MIN = 12
TEXT_MAX_SESSIONS = 6
RARE_MAX = 4


def norm(text):
    return re.sub(r"[^\w]+", " ", text.upper()).strip()


def people(sessions, rare=True):
    parent = list(range(len(sessions)))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    by_group = collections.defaultdict(list)
    for i, s in enumerate(sessions):
        for g in {x.get("group") for x in s if x.get("group")}:
            if g.upper() not in GENERIC:
                by_group[g].append(i)
    for g, idx in by_group.items():
        for j in idx[1:]:
            parent[find(j)] = find(idx[0])
    # The same task text typed again in another session (a recurring or carried-over task) = same person, when the
    # text is long enough to be personal and isn't typed in many sessions (which would make it generic).
    by_text = collections.defaultdict(set)
    for i, s in enumerate(sessions):
        for x in s:
            k = norm(x.get("text") or "")
            if len(k) >= TEXT_MIN:
                by_text[k].add(i)
    for k, idx in by_text.items():
        idx = sorted(idx)
        if 2 <= len(idx) <= TEXT_MAX_SESSIONS:
            for j in idx[1:]:
                parent[find(j)] = find(idx[0])
    # Two sessions that share 2+ rare words (4+ letters, in at most RARE_MAX sessions overall) = same person: names
    # of projects, clients, colleagues, games. Checked by hand on the people the round describes.
    words = [{w for x in s for w in norm(x.get("text") or "").split() if len(w) >= 4 and not w.isdigit()}
             for s in sessions]
    df = collections.Counter(w for ws in words for w in ws)
    by_word = collections.defaultdict(list)
    for i, ws in enumerate(words):
        for w in ws:
            if df[w] <= RARE_MAX:
                by_word[w].append(i)
    pair = collections.Counter()
    for w, idx in by_word.items():
        for a in range(len(idx)):
            for b in range(a + 1, len(idx)):
                pair[(idx[a], idx[b])] += 1
    for (a, b), n in pair.items():
        if rare and n >= 2:
            parent[find(b)] = find(a)
    groups = collections.defaultdict(list)
    for i in range(len(sessions)):
        groups[find(i)].append(i)
    ppl = []
    for idx in groups.values():
        ss = [sessions[i] for i in sorted(idx, key=lambda i: sessions[i][0]["t"])]
        ppl.append(ss)
    ppl.sort(key=lambda ss: -sum(len(s) for s in ss))
    return ppl


def describe(ss):
    tasks = [x for s in ss for x in s]
    days = sorted({x["t"].date() for x in tasks})
    sk = [x["skew"] for x in tasks if x["skew"] is not None]
    hours = collections.Counter(x["t"].hour for x in tasks)
    grp = collections.Counter(x.get("group") for x in tasks if x.get("group"))
    return dict(
        n=len(tasks), sessions=len(ss), days=len(days), first=str(days[0]), last=str(days[-1]),
        span_days=(days[-1] - days[0]).days + 1,
        skew_med=round(statistics.median(sk)) if sk else None,
        urgent=sum(1 for x in tasks if x.get("category") == "urgent"),
        grouped=sum(1 for x in tasks if x.get("group")),
        top_groups=[g for g, _ in grp.most_common(6)],
        hours_utc=sorted(hours, key=lambda h: -hours[h])[:6],
    )


def main():
    path = sys.argv[1]
    dump = sys.argv[sys.argv.index("--dump") + 1] if "--dump" in sys.argv else None
    tasks = load(path)
    sessions = sessionize(tasks)
    ppl = people(sessions)
    print(f"tasks {len(tasks)} (founder task- ids {sum(r['founder'] for r in tasks)}), sessions {len(sessions)}, "
          f"people after group linking {len(ppl)}")
    multi = [p for p in ppl if len(p) > 1]
    print(f"people with 2+ sessions {len(multi)}, holding {sum(len(x) for p in multi for x in p)} tasks")
    print("\nlargest by tasks (P# is rank in this run):")
    for k, p in enumerate(ppl[:40]):
        print(f"P{k+1:02d}", describe(p))
    if dump:
        os.makedirs(dump, exist_ok=True)
        with open(os.path.join(dump, "sessions.txt"), "w", encoding="utf-8") as f:
            for k, p in enumerate(ppl):
                f.write(f"\n===== P{k+1:03d} {describe(p)}\n")
                for s in p:
                    f.write(f"  -- session {s[0]['t']:%Y-%m-%d %a %H:%M}Z  n={len(s)}\n")
                    for x in s:
                        f.write(f"     {x['t']:%H:%M:%S} sk={x['skew'] if x['skew'] is None else round(x['skew'])}"
                                f" {x.get('category','')[:1]} #{x.get('group') or ''} | {x.get('text','')}\n")


if __name__ == "__main__":
    main()
