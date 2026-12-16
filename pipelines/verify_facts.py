"""Cross-checks the facts in the packs against Wikidata, for every record that carries a Wikidata id.
Reads only; prints what disagrees and writes packs/_fact_check.json. Nothing is changed automatically:
a disagreement is a lead to look up, not proof that we are wrong.
Run:  python3 pipelines/verify_facts.py
"""
import json, os, re, time, unicodedata, datetime
import requests

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "quiz-fact-check/1.0 (educational project)", "Accept": "application/sparql-results+json"}

# (world, kind) -> [(our field, how to compare, [wikidata properties])]
CHECKS = {
    ("geography", "country"): [("capital", "name", ["P36"])],
    ("geography", "landmark"): [("built", "year", ["P571", "P1619", "P580", "P729"])],
    ("history", "person"): [("born", "year", ["P569"]), ("died", "year", ["P570"])],
    ("history", "event"): [("year", "year", ["P580", "P585", "P571", "P577"])],
    ("history", "oldstate"): [("from", "year", ["P571", "P580"]), ("to", "year", ["P576", "P582"])],
    ("history", "invention"): [("year", "year", ["P571", "P575", "P577", "P580", "P729"])],
    ("kpop", "idol"): [("born", "year", ["P569"])],
    ("kpop", "group"): [("debut", "year", ["P571", "P2031"])],
    ("anime", "anime"): [("year", "year", ["P580", "P577", "P571"])],
}

def norm(s):
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower())

def year(v):
    m = re.match(r"(-?)(\d{1,6})-", str(v))
    return (-1 if m.group(1) else 1) * int(m.group(2)) if m else None

def ask(query):
    for attempt in range(4):
        r = requests.get("https://query.wikidata.org/sparql", params={"query": query}, headers=UA, timeout=90)
        if r.status_code == 200:
            return r.json()["results"]["bindings"]
        time.sleep(15 * (attempt + 1))
    r.raise_for_status()

def values(ids, props):
    """{qid: {value, ...}} for the best-ranked statements of any of the properties (labels for items)."""
    out = {}
    for i in range(0, len(ids), 120):
        v = " ".join("wd:" + x for x in ids[i:i + 120])
        p = " ".join("wdt:" + x for x in props)
        q = ("SELECT ?s ?o ?oLabel WHERE { VALUES ?s { %s } VALUES ?p { %s } ?s ?p ?o. "
             'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }') % (v, p)
        for b in ask(q):
            s = b["s"]["value"].rsplit("/", 1)[1]
            o = b["o"]["value"]
            out.setdefault(s, set()).add(b.get("oLabel", {}).get("value", o) if o.startswith("http") else o)
        time.sleep(1)
    return out

def main():
    report, totals = [], {}
    for (world, kind), checks in CHECKS.items():
        items = json.load(open(os.path.join(ROOT, "packs", world + ".json"), encoding="utf-8"))["items"]
        rows = [x for x in items if x["kind"] == kind and re.fullmatch(r"Q\d+", str(x["id"]))]
        for field, how, props in checks:
            have = [x for x in rows if x.get(field) not in (None, "")]
            if not have:
                continue
            wd = values([x["id"] for x in have], props)
            agree = differ = missing = 0
            for x in have:
                found = wd.get(x["id"])
                if not found:
                    missing += 1
                    continue
                if how == "year":
                    theirs = {year(v) for v in found} - {None}
                    ok = int(float(x[field])) in theirs if theirs else None
                else:
                    theirs = found
                    ok = norm(x[field]) in {norm(v) for v in found}
                if ok is None:
                    missing += 1
                elif ok:
                    agree += 1
                else:
                    differ += 1
                    report.append({"world": world, "kind": kind, "id": x["id"], "name": x["n"], "field": field,
                                   "ours": x[field], "wikidata": sorted(theirs, key=str)[:6]})
            totals[f"{world}.{kind}.{field}"] = {"checked": len(have), "agree": agree, "differ": differ, "no source value": missing}
            print(f"{world}.{kind}.{field}: {len(have)} checked, {agree} agree, {differ} differ, {missing} with nothing to compare", flush=True)
    json.dump({"date": datetime.date.today().isoformat(), "totals": totals, "differences": report},
              open(os.path.join(ROOT, "packs", "_fact_check.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("differences:", len(report))

if __name__ == "__main__":
    main()
