"""Numbers for the people described in round 1, from their task doc ids in profiles.json (no text in the repo).

    python -I research/how_people_use_it/profiles.py research/sources/firestore/data/export-2026-12-03.json

profiles.json was built once, by hand-checked selections over people.py's sessions (their own words, so the selectors
aren't kept). Each profile is one person as far as reading can tell; the round says where that's unsure.
"""
import sys, json, os, collections, statistics, re
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -I drops it
import people as P
import signals as S

here = os.path.dirname(os.path.abspath(__file__))


def main():
    tasks = {x["docId"]: x for x in P.load(sys.argv[1])}
    prof = json.load(open(os.path.join(here, "profiles.json")))
    for name, ids in prof.items():
        xs = sorted((tasks[i] for i in ids if i in tasks), key=lambda x: x["t"])
        days = sorted({x["t"].date() for x in xs})
        # Sittings: tasks no more than 20 minutes apart.
        sit = [[xs[0]]]
        for a, b in zip(xs, xs[1:]):
            if (b["t"] - a["t"]).total_seconds() > 1200:
                sit.append([])
            sit[-1].append(b)
        months = collections.Counter(x["t"].strftime("%Y-%m") for x in xs)
        hours = collections.Counter(x["t"].hour for x in xs)
        gaps = [(b - a).days for a, b in zip(days, days[1:])]
        print(f"\n{name}: {len(xs)} tasks, {len(days)} days, {days[0]} -> {days[-1]} "
              f"({(days[-1] - days[0]).days + 1} days), {len(sit)} sittings")
        print(f"  tasks per sitting median {statistics.median(len(s) for s in sit)}, max {max(len(s) for s in sit)}; "
              f"days between visits median {statistics.median(gaps) if gaps else '-'}, max {max(gaps) if gaps else '-'}")
        print(f"  #group {sum(1 for x in xs if x.get('group'))}, !urgent {sum(1 for x in xs if x.get('category') == 'urgent')}, "
              f"date/time in text {sum(1 for x in xs if S.WHEN.search(x.get('text') or ''))}, "
              f"hierarchy marks {sum(1 for x in xs if S.HIER.search(x.get('text') or ''))}, "
              f"80+ chars {sum(1 for x in xs if len(x.get('text') or '') >= 80)}, "
              f"quantity {sum(1 for x in xs if S.QTY.search(x.get('text') or ''))}, "
              f"[BLANK] {sum(1 for x in xs if x.get('text') == '[BLANK]')}, "
              f"noise {sum(1 for x in xs if S.noise(x.get('text') or ''))}")
        print(f"  busiest hours UTC {[h for h, _ in hours.most_common(5)]}; tasks by month {dict(sorted(months.items()))}")


if __name__ == "__main__":
    main()
