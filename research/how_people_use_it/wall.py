"""The shared wall: did anyone play with other people's tasks, and was anyone else there to play with?

Read-only over the cached export (no Firestore reads). Prints counts only, unless --dump DIR is given: then it
writes the flagged tasks and pairs, with text, into DIR, which must be outside the repo or gitignored.

    python -I research/how_people_use_it/wall.py research/sources/firestore/data/export-2026-12-03.json
    python -I research/how_people_use_it/wall.py EXPORT --dump C:/path/outside/repo

What the wall is (code, 1.3.x): with the toggle on (default), each new task is copied to Firestore `tasks`; every
open new tab shows that day's tasks (local midnight to midnight) floating in the background, refreshed every 5
minutes. Shared at creation only: completes and deletes never reach it. No names, no replies, no reactions.

Three looks, people from people.py, founder left out as in signals.py:
1. Occupancy: how many other people's tasks a visitor would see, and whether anyone else was typing at the same time.
2. Audience: tasks written to whoever reads the wall (greetings, "you", questions, Matrix role play). Flagged by
   pattern, then read by hand (the round says how many held up).
3. Echoes: a task that repeats a rare word or the text of another person's task typed earlier the same day, i.e.
   a possible answer to something seen on the wall. Also read by hand.
"""
import sys, os, re, collections, statistics, datetime as dt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -I drops it
import people as P
import signals as S

AUDIENCE = re.compile(
    r"\b(ANYONE|ANYBODY|SOMEONE|SOMEBODY|EVERYONE|EVERYBODY|GUYS|PEOPLE|STRANGERS?|FRIENDS?|WORLD|HELLO|HI|HEY|HELLOO+|"
    r"YO|SUP|WHO|YOU|YOUR|YOU'RE|U|UR|WE|US|"
    r"NEO|MORPHEUS|TRINITY|SMITH|ORACLE|ZION|MATRIX|PILL|WAKE UP|FOLLOW THE WHITE RABBIT|KNOCK KNOCK|"
    r"OLÁ|OLA|OI|GENTE|ALGUÉM|HOLA|ALGUIEN|BONJOUR|SALUT|HALLO|CIAO|MERHABA|PRIVET|ПРИВЕТ)\b|\?\s*$")
WORD = re.compile(r"[^\W\d_]{4,}")
STOP = {"THAT", "THIS", "WITH", "FROM", "HAVE", "WILL", "WHAT", "YOUR", "THEY", "THEM", "THEN", "WHEN", "MAKE",
        "TAKE", "SOME", "JUST", "LIKE", "MORE", "ALSO", "BEEN", "INTO", "ONLY", "OVER", "PARA", "COMO", "PARA", "UMA",
        "DOING", "FINISH", "START", "WORK", "TODAY", "TOMORROW", "TASK", "TEST", "TESTE", "DONE", "READ", "CALL",
        "EMAIL", "STUDY", "CLEAN", "SEND", "WRITE", "CHECK", "BUY", "GYM", "HOMEWORK", "MEETING", "PROJECT"}
SITES = re.compile(r"^(GOOGLE|YOUTUBE|GMAIL|CHATGPT|CHAT GPT|X|X COM|TWITTER|REDDIT|NETFLIX|SPOTIFY|FACEBOOK|INSTAGRAM|"
                   r"DISCORD|WHATSAPP|AMAZON|GITHUB|NOTION|CLAUDE|GEMINI|GOOGLE GEMINI|LINKEDIN|OUTLOOK|DRIVE|CANVAS|"
                   r"TIKTOK)( COM)?$")
TOOL = re.compile(r"\b(PDF|PDFS|PNG|JPG|JPEG|IMAGE|IMAGES|PHOTO|PHOTOS|SCREENSHOT|CONVERT|RESIZE|COMPRESS|CROP|TRANSLATE|"
                  r"TRANSCRIBE|CSV|EXCEL|SPREADSHEET|SHEET|CALCULATE|CALCULATOR|TIMER|POMODORO|QR|MERGE|SIGN|SCAN|PRINT|"
                  r"DOWNLOAD|UPLOAD|FORMAT|ZIP)\b")
ECHO_WINDOW_H = 6
RARE_DF = 12


def main():
    tasks = P.load(sys.argv[1])
    dump = sys.argv[sys.argv.index("--dump") + 1] if "--dump" in sys.argv else None
    ppl = P.people(P.sessionize(tasks))
    ppl = [p for p in ppl if not any(S.FOUNDER_TEXT.search(x.get("text") or "") or
                                     S.FOUNDER_GROUP.search(x.get("group") or "") for s in p for x in s)]
    rows = []
    for pi, p in enumerate(ppl):
        for si, s in enumerate(p):
            for x in s:
                rows.append(dict(x, pi=pi, sid=(pi, si)))
    rows.sort(key=lambda r: r["t"])
    print(f"non-founder tasks {len(rows)}, likely people {len(ppl)}")

    # 1. Occupancy. A visitor's wall on day D holds everything typed that day before they looked (UTC day here;
    # the wall uses local days, so this is rough by a few hours).
    by_day = collections.defaultdict(list)
    for r in rows:
        by_day[r["t"].date()].append(r)
    first, last = rows[0]["t"].date(), rows[-1]["t"].date()
    ndays = (last - first).days + 1
    active = len(by_day)
    print(f"\n1. OCCUPANCY  {first} .. {last}: {ndays} days, {active} with any task")
    per_month = collections.defaultdict(list)
    d = first
    while d <= last:
        day = by_day.get(d, [])
        per_month[d.strftime("%Y-%m")].append((len({r['pi'] for r in day}), len(day)))
        d += dt.timedelta(days=1)
    print("  month    days  median people/day  max  median tasks/day  days with 2+ people")
    for m, v in sorted(per_month.items()):
        ppl_d = [a for a, _ in v]
        print(f"  {m}  {len(v):4d}  {statistics.median(ppl_d):17.1f}  {max(ppl_d):3d}  "
              f"{statistics.median([b for _, b in v]):16.1f}  {sum(1 for a in ppl_d if a >= 2):4d}")
    # What each task's author saw: others' tasks already on the wall that day when they typed it.
    seen = []
    for day in by_day.values():
        for i, r in enumerate(day):
            seen.append(sum(1 for q in day[:i] if q["pi"] != r["pi"]))
    print(f"  others' tasks already on the wall when a task was typed: median {statistics.median(seen)}, "
          f"zero for {sum(1 for x in seen if x == 0)} of {len(seen)} tasks")
    # Co-presence: sittings with another person typing within 10 minutes either side.
    sittings = collections.defaultdict(list)
    for r in rows:
        sittings[r["sid"]].append(r)
    co = 0
    for sid, s in sittings.items():
        a, b = s[0]["t"] - dt.timedelta(minutes=10), s[-1]["t"] + dt.timedelta(minutes=10)
        if any(q["pi"] != sid[0] and a <= q["t"] <= b for q in by_day.get(s[0]["t"].date(), [])):
            co += 1
    print(f"  sittings with someone else typing within 10 min: {co} of {len(sittings)}")
    recent = [s for s in sittings.values() if s[0]["t"].date() >= dt.date(2026, 6, 1)]
    co_r = sum(1 for s in recent if any(q["pi"] != s[0]["pi"] and abs((q["t"] - s[0]["t"]).total_seconds()) <= 600
                                        for q in by_day.get(s[0]["t"].date(), [])))
    print(f"  same, since 2026-06-01: {co_r} of {len(recent)}")

    # 2. Audience-directed tasks.
    aud = [r for r in rows if AUDIENCE.search(P.norm(r.get("text") or "") + ("?" if (r.get("text") or "").rstrip().endswith("?") else ""))]
    aud_p = collections.Counter(r["pi"] for r in aud)
    print(f"\n2. AUDIENCE (pattern, before reading): {len(aud)} tasks by {len(aud_p)} people")

    def days(pi):
        return len({x["t"].date() for s in ppl[pi] for x in s})
    a_days = [days(pi) for pi in aud_p]
    o_days = [days(pi) for pi in range(len(ppl)) if pi not in aud_p]
    print(f"  people with a flagged task: share on 2+ days {sum(1 for x in a_days if x >= 2)}/{len(a_days)}; "
          f"others {sum(1 for x in o_days if x >= 2)}/{len(o_days)}")

    # 3. Echoes across people the same day.
    df = collections.Counter()
    for r in rows:
        for w in {w for w in WORD.findall(P.norm(r.get("text") or "")) if w not in STOP}:
            df[w] += 1
    echoes = []
    for day in by_day.values():
        for j, b in enumerate(day):
            nb = P.norm(b.get("text") or "")
            wb = {w for w in WORD.findall(nb) if w not in STOP and df[w] <= RARE_DF}
            for a in day[:j]:
                if a["pi"] == b["pi"] or (b["t"] - a["t"]).total_seconds() > ECHO_WINDOW_H * 3600:
                    continue
                na = P.norm(a.get("text") or "")
                shared = wb & {w for w in WORD.findall(na)}
                contains = len(na) >= 6 and na in nb and na != nb
                same = len(na) >= 6 and na == nb
                if shared or contains or same:
                    echoes.append((a, b, sorted(shared), "same" if same else "contains" if contains else "word"))
    kinds = collections.Counter(k for *_, k in echoes)
    print(f"\n3. ECHOES (pattern, before reading): {len(echoes)} pairs, by kind {dict(kinds)}; "
          f"people answering {len({b['pi'] for _, b, _, _ in echoes})}")

    # 4. What job people bring to the box (for round 3's "organize vs do" and toolkit hunches).
    first_sitting = {x["docId"] for p in ppl for x in p[0]}

    def job(name, pat, on=lambda t: t):
        hit = [r for r in rows if pat.search(on(r.get("text") or ""))]
        pp = {r["pi"] for r in hit}
        # Tasks queued offline and flushed together carry a clock offset of hours or days; one device then splits
        # into many "people" (2026-01-23: ~55 at the same second).
        flush = {r["pi"] for r in hit if r["skew"] is not None and abs(r["skew"]) > 3600 * 1000}
        first = {r["pi"] for r in hit if r["docId"] in first_sitting}
        print(f"  {name:26s} tasks {len(hit):4d}  people {len(pp):4d}  in their first sitting {len(first):4d}  "
              f"on 5+ days {sum(1 for pi in pp if days(pi) >= 5):3d}  (offline-flush devices {len(flush)})")
    print("\n4. JOBS")
    job("site name as the task", SITES, lambda t: P.norm(t))
    job("names a file/tool job", TOOL, str.upper)
    job("ends in a question mark", re.compile(r"\?\s*$"))
    job("focus/timer words", re.compile(r"\b(POMODORO|TIMER|FOCUS|DEEP WORK)\b"), str.upper)

    if dump:
        os.makedirs(dump, exist_ok=True)
        with open(os.path.join(dump, "wall_audience.txt"), "w", encoding="utf-8") as f:
            for r in aud:
                f.write(f"P{r['pi']:04d} days={days(r['pi'])} {r['t']:%Y-%m-%d %H:%M} | {r.get('text')}\n")
        with open(os.path.join(dump, "wall_echoes.txt"), "w", encoding="utf-8") as f:
            for a, b, sh, k in echoes:
                f.write(f"{k} {a['t']:%Y-%m-%d %H:%M}->{b['t']:%H:%M} P{a['pi']:04d}->P{b['pi']:04d} {sh}\n"
                        f"   A | {a.get('text')}\n   B | {b.get('text')}\n")


if __name__ == "__main__":
    main()
