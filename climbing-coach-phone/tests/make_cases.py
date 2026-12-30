"""Random cases answered by the laptop app. The phone app must give the same answers."""
import json
import random
import sys
from datetime import date, timedelta
from itertools import combinations
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "climbing-finger-coach"))
from core import config as c, finger_progression as fp, planner as p, strength_progression as sp  # noqa: E402

R = random.Random(7)
D0 = date(2027, 1, 4)
pain = lambda: R.choices(range(8), [30, 12, 8, 3, 2, 2, 1, 1])[0]
cases = []


def add(fn, args, want):
    cases.append({"fn": fn, "args": args, "want": want})


def finger(day):
    s = dict(date=str(day), completed=R.random() < .93, easy_week=R.random() < .1)
    for h in fp.HANDS:
        load = R.choice([5, 8, 10, 12, 40])
        pre = R.choice([0, 0, 0, 1, 2])
        s.update({f"pre_{h}": pre, f"during_{h}": pain(), f"after_{h}": pain(), f"load_{h}": load,
                  f"morning_{h}": R.choices([None, pre, pain()], [1, 12, 2])[0],
                  f"target_{h}": R.choice([load, load, load, load + 1]), f"effort_{h}": R.randint(2, 7)})
    return s


for i in range(1500):
    calm = i % 2 == 0
    ss = [finger(D0 + timedelta(days=3 * j)) for j in range(R.randint(0, 16))]
    if calm:
        for s in ss:
            for h in fp.HANDS:
                s[f"during_{h}"] = s[f"after_{h}"] = 0
                s[f"effort_{h}"] = 3
    base = {"left": R.choice([4, 5.5, 10]), "right": R.choice([4, 7, 12.5])}
    st = fp.replay(base, ss)
    add("fingerState", [base, ss], dict(stage=st.stage, good=st.good_sessions, loads=st.loads,
                                        streaks=st.streaks, note=st.note))
    today = D0 + timedelta(days=R.randint(0, 50))
    hard = [D0 + timedelta(days=R.randint(0, 50)) for _ in range(4)]
    ck = R.choice([None, dict(pain_left=pain(), pain_right=pain())])
    add("gateStatus", [str(today), R.random() < .05, ck and dict(left=ck["pain_left"], right=ck["pain_right"]),
                       ss, [str(x) for x in hard]], None)
    cases[-1]["want"] = fp.gate(today, cases[-1]["args"][1], ck, ss, hard)[0]

slots = [s for d in c.STRENGTH.values() for s in d]
for _ in range(2000):
    slot = R.choice(slots)
    v = R.choice(slot["variants"])
    logs, w = [], R.choice([None, 20.0, 37.5, 60.0])
    for _ in range(R.randint(0, 10)):
        lw = R.choice([20, 22.5, 35, 37.5, 60, 65])
        logs.append(dict(weight=lw, target_weight=R.choice([lw, lw, lw + 5]), target_sets=2, target_reps=8,
                         reps=[R.choice([8, 8, 8, 9, 7]) for _ in range(R.choice([2, 2, 2, 1]))],
                         reps_left=R.choice([2, 2, 3, 1]), joint_pain=int(R.random() < .05),
                         intro=int(R.random() < .1), easy_week=int(R.random() < .1)))
    js = dict(slot, variants=[])
    jv = dict(v, needs=sorted(v["needs"]))
    st = sp.replay(w, logs, slot, v)
    add("strengthState", [w, logs, js, jv], st)
    a, b = R.random() < .3, R.random() < .3
    add("strengthTarget", [js, jv, st, a, b], sp.target(slot, v, st, a, b))

for stage in (1, 2, 3):
    for n in range(2, 7):
        for days in combinations(range(7), n):
            week = p.make_week(days, stage)
            add("makeWeek", [list(days), stage], week)
            x, y = R.sample(range(7), 2)
            add("problems", [p.swap(week, x, y)], p.problems(p.swap(week, x, y)))
for n in range(120):
    d = D0 + timedelta(days=n * 3 - 20)
    add("isEasyWeek", [str(D0 + timedelta(days=n % 7)), str(d)], p.is_easy_week(D0 + timedelta(days=n % 7), d))
for load in (5, 5.25, 9.99, 10.5, 11.025, 12.7):
    for step in (.25, .5, 1, 1.25, 2.5):
        add("roundDown", [load, step], fp.round_down(load, step))
for args in [(a, b, d, m) for a in range(6) for b in range(7) for d in range(7) for m in [None, *range(7)]]:
    add("classify", list(args), fp.classify(*args))
Path(sys.argv[1]).write_text(json.dumps(cases))
print(len(cases), "cases")
