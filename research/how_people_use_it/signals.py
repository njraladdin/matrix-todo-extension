"""Desire-path signals in the community `tasks` collection: counts of tasks and of likely people (people.py).

Read-only over the cached export. Prints counts only, never task text.

    python -I research/how_people_use_it/signals.py research/sources/firestore/data/export-2026-12-03.json

The founder's own tasks are left out: `task-<uuid>` ids, and any person (people.py) with a task naming his own work
(Upwork, Matrix Todo, Memory Vault, screen demo) or a CYCLE group, which only he used. Tasks typed on his released
build before 2026-03 that match none of these can't be told apart.
"""
import sys, re, collections, difflib, statistics
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -I drops it
import people as P

FOUNDER_TEXT = re.compile(r"UPWORK|MATRIX TODO|MEMORY VAULT|MEMO VAULT|SCREEN ?DEMO|SCREENSTUDIO")
FOUNDER_GROUP = re.compile(r"^(CYC|CY$|C$|GR$|GROUPED$|WHAT2?$)", re.I)

MONTHS = r"JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|SEPT|OCT|NOV|DEC|JANUARY|FEBRUARY|MARCH|APRIL|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER"
DAYS = (r"MON|TUE|TUES|WED|THU|THUR|THURS|FRI|SAT|SUN|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY|"
        r"SEGUNDA|TERÇA|QUARTA|QUINTA|SEXTA|SÁBADO|DOMINGO|LUNES|MARTES|MIÉRCOLES|JUEVES|VIERNES|LUNDI|MARDI|MERCREDI|JEUDI|VENDREDI")
WHEN = re.compile(
    rf"\b\d{{1,2}}[/.]\d{{1,2}}([/.]\d{{2,4}})?\b|\b({MONTHS})\.? ?\d{{1,2}}\b|\b\d{{1,2}}(ST|ND|RD|TH)?( OF)? ({MONTHS})\b|"
    rf"\b({DAYS})\b|\bDUE\b|\bDEADLINE\b|\bPRAZO\b|\bTOMORROW\b|\bAMANHÃ\b|\bMAÑANA\b|\bDEMAIN\b|\bTONIGHT\b|\bNEXT WEEK\b|"
    r"\b\d{1,2}(:\d{2})? ?(AM|PM)\b|\b\d{1,2}:\d{2}\b|@ ?\d{1,2}\b|\b\d{1,2}H\d{0,2}\b")
CLOCK = re.compile(r"\b\d{1,2}(:\d{2})? ?(AM|PM)\b|\b\d{1,2}:\d{2}\b|@ ?\d{1,2}\b|\b\d{1,2}H\d{0,2}\b")
HIER = re.compile(r"^\s*(-|—|–|\*|•|>|\.|=|\+|\|)|\s\|\s|^[A-Z0-9 &/-]{2,20}\s?:\s|^[A-Z0-9&/]{2,12} - ")
QTY = re.compile(r"\(\d+\)|^\d+\s*[Xx]?\s+[A-Z]|\bX\s?\d+\b|\b\d+\s?X\b")
URL = re.compile(r"HTTPS?://|WWW\.|\.(COM|ORG|NET|IO|BR|DE)\b")
FAILED_TAG = re.compile(r"!\s?(URGENT|UR|URG|IMPORTANT|HIGH)\b|#")


def noise(text):
    t = P.norm(text)
    if len(t) <= 2 or t in {"TEST", "TESTE", "TESTING", "HI", "HELLO", "HEY"} or re.fullmatch(r"TEST\s?\d*", t):
        return True
    letters = re.sub(r"[^A-Z]", "", t)
    if len(letters) >= 5 and not re.search(r"[AEIOUY]", letters):
        return True
    if re.fullmatch(r"[01 ]{4,}", t) or re.search(r"(.)\1{5,}", t):
        return True
    if len(letters) >= 6 and len(set(letters)) <= 3:
        return True
    return False


def main():
    tasks = P.load(sys.argv[1])
    sessions = P.sessionize(tasks)
    ppl = P.people(sessions)
    founder = [p for p in ppl if any(FOUNDER_TEXT.search(x.get("text") or "") or
                                     FOUNDER_GROUP.search(x.get("group") or "") for s in p for x in s)]
    ppl = [p for p in ppl if p not in founder]
    allt = [x for p in ppl for s in p for x in s]
    print(f"non-founder tasks {len(allt)} in {sum(len(p) for p in ppl)} sessions, {len(ppl)} likely people "
          f"(left out as founder: {sum(len(s) for p in founder for s in p)} tasks, {len(founder)} people, "
          f"plus {sum(r['founder'] for r in tasks)} task- ids)")

    # Who comes back: people by number of distinct days with a task.
    def days(p):
        return len({x["t"].date() for s in p for x in s})
    dd = collections.Counter(min(days(p), 10) for p in ppl)
    print("\npeople by days with a new task (10 = 10+):", dict(sorted(dd.items())))
    spans = [((max(x['t'] for s in p for x in s) - min(x['t'] for s in p for x in s)).days) for p in ppl if days(p) >= 2]
    print(f"of {len(spans)} people with 2+ days: span median {statistics.median(spans)} days, "
          f"30+ days {sum(1 for d in spans if d >= 30)}, 90+ days {sum(1 for d in spans if d >= 90)}")

    # Noise: tests and keyboard mashing.
    sess = [s for p in ppl for s in p]
    nz = sum(1 for x in allt if noise(x.get("text") or ""))
    nzs = sum(1 for s in sess if sum(noise(x.get("text") or "") for x in s) * 2 >= len(s))
    print(f"\nnoise tasks (tests, mashing, 1-2 chars) {nz} ({nz*100//len(allt)}%); sessions mostly noise {nzs} of {len(sess)}")
    onlynoise = sum(1 for p in ppl if all(noise(x.get("text") or "") for s in p for x in s))
    print(f"people whose every task is noise {onlynoise} of {len(ppl)}")

    real = [p for p in ppl if not all(noise(x.get("text") or "") for s in p for x in s)]
    print(f"\nbelow: {len(real)} people with at least one real task")
    sizes = [len(s) for p in real for s in p]
    print(f"tasks per session: median {statistics.median(sizes)}, sessions of 1: {sum(1 for n in sizes if n == 1)}, "
          f"5+: {sum(1 for n in sizes if n >= 5)}, of {len(sizes)}")
    first = [len(p[0]) for p in real]
    print(f"first session size: median {statistics.median(first)}; people whose first session had 5+ tasks: "
          f"{sum(1 for n in first if n >= 5)}")

    def count(name, pred):
        hits = [(x, p) for p in real for s in p for x in s if pred(x, s)]
        who = {id(p) for _, p in hits}
        print(f"  {name:62s} tasks {len(hits):4d}   people {len(who):3d}")
        return who

    rt = [x for p in real for s in p for x in s]
    print(f"\nsignals over {len(rt)} tasks of {len(real)} people (a person counts once):")
    count("has a #group", lambda x, s: x.get("group"))
    count("!urgent", lambda x, s: x.get("category") == "urgent")
    count("a date, weekday, time or 'due' in the text", lambda x, s: WHEN.search(x.get("text") or ""))
    count("  of which a clock time", lambda x, s: CLOCK.search(x.get("text") or ""))
    count("[BLANK]: typed only a #group (made the group first)", lambda x, s: x.get("text") == "[BLANK]")
    count("group is the placeholder (GROUP_NAME, NAME) or NORMAL/URGENT",
          lambda x, s: (x.get("group") or "").upper() in {"GROUP_NAME", "NAME", "NORMAL", "URGENT", "GROUP"})
    count("a tag that didn't work (!URGENT etc. or # left in text)", lambda x, s: FAILED_TAG.search(x.get("text") or ""))
    count("  !urgent typed but not recognised (capitals, !UR...)",
          lambda x, s: re.search(r"!\s?(URGENT|UR|URG|IMPORTANT|HIGH)\b", x.get("text") or ""))
    count("  # left in text, next char '<' (copied the #<group_name> hint)", lambda x, s: re.search(r"#<", x.get("text") or ""))
    count("  # left in text, next char non-ASCII (accented or non-Latin name)",
          lambda x, s: re.search(r"#[^\x00-\x7F]", x.get("text") or ""))
    count("  group cut at an accent (text starts with the rest of the word)",
          lambda x, s: x.get("group") and re.match(r"^[^\x00-\x7F][^\s]", x.get("text") or "")
          and not re.match(r"^[\u3000-\u9FFF\uAC00-\uD7AF\u0400-\u04FF\u0600-\u06FF]", x.get("text") or ""))
    count("group is a number (a '#2' in the text taken as group)", lambda x, s: re.fullmatch(r"\d+", x.get("group") or ""))
    count("hierarchy marks (leading -, *, >, ' | ', 'PROJECT: ...')", lambda x, s: HIER.search(x.get("text") or ""))
    count("quantity or count (2), 20 X, 3X", lambda x, s: QTY.search(x.get("text") or ""))
    count("80+ characters (note-like)", lambda x, s: len(x.get("text") or "") >= 80)
    count("link or domain", lambda x, s: URL.search(x.get("text") or ""))

    # Retyping: the next task in the same session within 3 minutes, nearly the same text.
    edits = collections.Counter()
    ewho = collections.defaultdict(set)
    for p in real:
        for s in p:
            for a, b in zip(s, s[1:]):
                if (b["t"] - a["t"]).total_seconds() > 180:
                    continue
                ta, tb = P.norm(a.get("text") or ""), P.norm(b.get("text") or "")
                if not ta or not tb or a.get("text") == "[BLANK]" or b.get("text") == "[BLANK]":
                    continue
                r = difflib.SequenceMatcher(None, ta, tb).ratio()
                if r < 0.75:
                    continue
                if ta == tb and (a.get("group") or "") != (b.get("group") or ""):
                    k = "same text, group changed (re-filed)"
                elif ta == tb and a.get("category") != b.get("category"):
                    k = "same text, urgency changed"
                elif ta == tb:
                    k = "same text again"
                else:
                    k = "text changed slightly (edit or typo fix)"
                edits[k] += 1
                ewho[k].add(id(p))
    print("\nretyped within 3 minutes (pairs):")
    for k, n in edits.most_common():
        print(f"  {k:62s} pairs {n:4d}   people {len(ewho[k]):3d}")
    print(f"  any retype: people {len(set().union(*ewho.values()))}")

    # Recurring: the same text on 3+ different days by one person.
    rec = 0
    recwho = 0
    for p in real:
        byt = collections.defaultdict(set)
        for s in p:
            for x in s:
                k = P.norm(x.get("text") or "")
                if k and x.get("text") != "[BLANK]" and not noise(x.get("text") or ""):
                    byt[k].add(x["t"].date())
        r = [k for k, d in byt.items() if len(d) >= 3]
        rec += len(r)
        recwho += bool(r)
    print(f"\nsame task typed again on 3+ different days: {rec} texts, {recwho} people")

    # Groups among people who wrote 10+ real tasks.
    big = [p for p in real if sum(len(s) for s in p) >= 10]
    g = sum(1 for p in big if any(x.get("group") for s in p for x in s))
    print(f"people with 10+ tasks: {len(big)}, of whom used a #group: {g}")

    # What groups are used for.
    TIME = re.compile(r"^(TODAY|HOJE|HOY|AMANH|TOMORROW|DAILY|WEEK|WEEKLY|BACKLOG|LATER|NOW|NEXT|ASAP|MORNING|EVENING|"
                      r"NIGHT|MON|TUE|WED|THU|FRI|SAT|SUN|MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY|"
                      r"THIS-?WEEK|\d+|DONE|DOING|IN-?PROGRESS|WAITING|SOMEDAY|POSSIBLE|MAIN|FUTURE|LONG-?TERM|SHORT-?TERM)$")
    PRI = re.compile(r"^(URGENT|IMPORTANT|HIGH|LOW|MEDIUM|NORMAL|P\d|PRIORITY|TOP)$")
    LIFE = re.compile(r"^(WORK|PERSONAL|SCHOOL|HOME|HW|CLASS|CLASSWORK|STUDY|ESTUDAR|LIFE|HEALTH|GYM|CHORES|FINANCE|"
                      r"SHOPPING|FAMILY|JOB|COLLEGE|UNI|TO-?DO|TASKS|MISC|OTHER)$")
    kinds = collections.Counter()
    kwho = collections.defaultdict(set)
    for p in real:
        for s in p:
            for x in s:
                g = (x.get("group") or "").upper()
                if g:
                    k = ("time or status bucket (today, backlog, a number)" if TIME.match(g) else "priority word"
                         if PRI.match(g) else "life area (work, personal, school)" if LIFE.match(g)
                         else "a project or subject name")
                    kinds[k] += 1
                    kwho[k].add(id(p))
    print("\nwhat #groups name:")
    for k, n in kinds.most_common():
        print(f"  {k:62s} tasks {n:4d}   people {len(kwho[k]):3d}")

    # Scripts other than Latin (people, not tasks).
    scripts = {"Cyrillic": r"[\u0400-\u04FF]", "Arabic": r"[\u0600-\u06FF]", "CJK": r"[\u4E00-\u9FFF\u3040-\u30FF]",
               "Hangul": r"[\uAC00-\uD7AF]", "Greek": r"[\u0370-\u03FF]", "Georgian": r"[\u10A0-\u10FF]",
               "Thai": r"[\u0E00-\u0E7F]", "Hebrew": r"[\u0590-\u05FF]", "Devanagari": r"[\u0900-\u097F]"}
    print("\npeople writing in a non-Latin script:",
          {k: sum(1 for p in real if any(re.search(v, x.get("text") or "") for s in p for x in s))
           for k, v in scripts.items()})


if __name__ == "__main__":
    main()
