"""
Cloud refresh, run by .github/workflows/sync.yml (no Mac, no Claude). BK_DIR must point at a checkout of ballknowledge.
Each step works on its own packs, is checked, and is rolled back if the check fails, so one bad source cannot spoil the site.
Writes sync_status.json (published on the `status` branch, read by /health). Exit code 1 when any step failed.
"""
import collections, datetime, glob, hashlib, json, os, re, sys, traceback
import requests
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BK = os.environ["BK_DIR"]
PK = lambda w: os.path.join(ROOT, "packs", w + ".json")
load = lambda p: json.load(open(p, encoding="utf-8"))
now = lambda: datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
def save(p, d): json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
def bk(f): return load(os.path.join(BK, "02_processed_data", f))
clean_hist = lambda h: [x for x in h if not re.search(r"yth|youth|\bu\d\d\b|\bii\b|\bb$|reserve", x, re.I)]
year = lambda s: int(str(s)[:4]) if s and str(s)[:4].isdigit() else None


def football(warn):
    import fix_facts
    d = load(PK("football")); q = bk("quiz_data.json"); items = d["items"]
    n, valat, asof = fix_facts.refresh_football(items)
    src = {"p" + str(p["id"]): p for p in q["players"]}; have = {x["id"] for x in items}; extra = collections.Counter()
    for x in items:
        p = src.get(x["id"]) if x["kind"] == "player" else None
        if not p: continue
        caps = int(p["caps"]) if p.get("caps") else None
        if caps and caps != x.get("caps"): x["caps"] = caps; extra["caps"] += 1
        hist = clean_hist(p.get("hist") or [])
        if hist and len(hist) >= len(x.get("hist") or []) and hist != x.get("hist"): x["hist"] = hist; extra["hist"] += 1
    new = []
    for i, p in src.items():
        if i in have or not p.get("hist"): continue
        new.append({"id": i, "n": p["n"], "kind": "player", "fame": max(float(p.get("peak") or 0), float(p.get("val") or 0)), "nat": p.get("nat"), "pos": p.get("sub") or p.get("pos"),
                    "club": p.get("club"), "born": year(p.get("dob")), "hist": clean_hist(p["hist"]), "caps": int(p["caps"]) if p.get("caps") else None,
                    "val": int(float(p["val"])) if p.get("val") else None, "foot": p.get("foot")})
    at = max(i for i, x in enumerate(items) if x["kind"] == "player") + 1
    items[at:at] = new
    d["valAt"], d["asOf"] = valat, asof
    moved = n["club"] / max(1, len(src))
    if moved > 0.25: raise ValueError(f"{n['club']} of {len(src)} players changed club in one go: refused")
    save(PK("football"), d)
    if valat and (datetime.date.today() - datetime.date.fromisoformat(valat + "-01")).days > 150: warn.append(f"Market values in the source dataset are still from {valat}")
    return {**n, **extra, "new_players": len(new), "data_as_of": asof}


def basketball(warn):
    d = load(PK("basketball")); src = bk("nba_data.json"); P = {"b" + str(p["id"]): p for p in src["players"]}; n = collections.Counter()
    for x in d["items"]:
        p = P.get(x["id"]) if x["kind"] == "bplayer" else None
        if not p: continue
        for k, v in (("club", p.get("club")), ("hist", p.get("hist")), ("pts", int(p.get("pts") or 0)), ("gp", int(p.get("gp") or 0)), ("best", (p.get("bp") or {}).get("avg")), ("titles", len(p.get("ti") or []))):
            if v and v != x.get(k): x[k] = v; n[k] += 1
    if src.get("asOf"):
        d["asOf"] = src["asOf"]
        days = (datetime.date.today() - datetime.date.fromisoformat(src["asOf"])).days
        if days > 8: warn.append(f"Basketball source data on the main site is {days} days old (as of {src['asOf']})")
    save(PK("basketball"), d)
    return {**n, "data_as_of": src.get("asOf")}


def lineups(warn):
    import lineups  # noqa: F401  (runs on import; reads BK_DIR)
    return {w: sum(x["kind"] == "lineup" for x in load(PK(w))["items"]) for w in ("football", "basketball")}


def history(warn):
    import bk_history  # noqa: F401  (runs on import; writes site/bk_history.json)
    h = load(os.path.join(ROOT, "site", "bk_history.json"))
    return {s: sum(len(l["tables"]) for l in v["leagues"].values()) for s, v in h.items()}


def kpop(warn):
    import kpop_new_songs
    added, failed = kpop_new_songs.run()
    if failed: warn.append("K-pop groups not checked for new songs: " + ", ".join(failed[:8]))
    if len(failed) > 15: raise ValueError(f"Apple lookup failed for {len(failed)} groups")
    return {"new_songs": len(added), "titles": [f"{s['by']} - {s['n']}" for s in added][:30]}


def chess(warn):
    """World rankings, championships and tournaments in the chess room. Data only: the room's code stays as pipelines/chess_lab.py built it."""
    def read(path, head):
        t = open(path, encoding="utf-8").read()
        if not t.startswith(head): raise ValueError(f"{os.path.basename(path)} no longer starts with {head}")
        return json.loads(t[len(head):].rstrip().rstrip(";"))
    def one(folder, stem):
        f = glob.glob(os.path.join(folder, stem + ".*.js"))
        if len(f) != 1: raise ValueError(f"expected one {stem} file in {folder}, found {len(f)}")
        return f[0]
    lab, src, page = os.path.join(ROOT, "docs", "lab"), os.path.join(BK, "docs", "chess"), os.path.join(ROOT, "docs", "chessroom.html")
    D, V = "window.__BK_DATA=", "window.__BK_EV="
    old_d, old_v = one(lab, "data"), one(lab, "events")
    d, v, nd, nv = read(old_d, D), read(old_v, V), read(one(src, "data"), D), read(one(src, "events"), V)
    for k in ("champ", "ratings"):
        if set(nd[k]) != set(d[k]) or len(nd[k]["players"]) < 0.8 * len(d[k]["players"]): raise ValueError(f"chess {k} changed shape or lost players")
    if set(nv) != set(v) or len(nv["events"]) < 0.8 * len(v["events"]): raise ValueError("chess tournaments changed shape or shrank")
    for k, x in nd["ratings"]["lists"].items():
        if k not in d["ratings"]["lists"] or len(x) < 0.8 * len(d["ratings"]["lists"][k]): raise ValueError(f"chess list {k} shrank")
    days = (datetime.date.today() - datetime.date.fromisoformat(nd["ratings"]["asOf"])).days
    if days > 35: warn.append(f"Chess rankings on the main site are {days} days old")
    changed = any(nd[k] != d[k] for k in ("champ", "ratings", "events")) or nv != v
    if changed:
        dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
        name = lambda stem, t: f"{stem}.{hashlib.sha1(t.encode()).hexdigest()[:10]}.js"
        vt = V + dump(nv) + ";"; vn = name("events", vt)
        for k in ("champ", "ratings", "events"): d[k] = nd[k]
        d["eventsFile"] = "lab/" + vn
        dt = D + dump(d) + ";"; dn = name("data", dt)
        if "supabase.co" in dt + vt: raise ValueError("the main site's database address is in the chess data")
        html = open(page, encoding="utf-8").read(); was = os.path.basename(old_d)
        if was not in html: raise ValueError("chessroom.html does not load " + was)
        os.remove(old_d); os.remove(old_v)
        for f, t in ((dn, dt), (vn, vt)): open(os.path.join(lab, f), "w", encoding="utf-8").write(t)
        open(page, "w", encoding="utf-8").write(html.replace(was, dn))
    return {"rankings": nd["ratings"]["list"], "data_as_of": nd["ratings"]["asOf"], "tournaments": len(nv["events"]), "updated": changed}


def database(warn):
    """Only a reachability check with the public key already in the page."""
    s = open(os.path.join(ROOT, "site", "social.js"), encoding="utf-8").read()
    url = re.search(r"https://[a-z0-9]{20}\.supabase\.co", s).group(0); key = re.search(r"sb_publishable_[\w-]+", s).group(0)
    r = requests.get(url + "/rest/v1/profiles?select=*&limit=1", headers={"apikey": key}, timeout=30)
    if r.status_code != 200: raise ValueError(f"accounts database answered {r.status_code}")
    return {"accounts_database": "reachable"}


STEPS = [("football", football, ["packs/football.json"]), ("basketball", basketball, ["packs/basketball.json"]),
         ("lineups", lineups, ["packs/football.json", "packs/basketball.json"]), ("season tables", history, ["site/bk_history.json"]),
         ("k-pop songs", kpop, ["packs/kpop.json"]), ("chess room", chess, []), ("accounts database", database, [])]


def check(before):
    for f, (count, size) in before.items():
        p = os.path.join(ROOT, f); d = load(p)
        if "items" in d:
            ids = [x["id"] for x in d["items"]]
            if len(ids) != len(set(ids)): raise ValueError(f"duplicate ids in {f}")
            if any(not x.get("n") for x in d["items"]): raise ValueError(f"unnamed item in {f}")
            for k, c in count.items():
                got = sum(x["kind"] == k for x in d["items"])
                if got < 0.98 * c: raise ValueError(f"{f}: {k} fell from {c} to {got}")
        elif os.path.getsize(p) < 0.95 * size: raise ValueError(f"{f} shrank from {size} to {os.path.getsize(p)} bytes")


def main():
    status = {"site": "ultimateball", "checked": now(), "ok": True, "steps": {}, "warnings": []}
    for name, fn, files in STEPS:
        keep, before = {}, {}
        for f in files:
            p = os.path.join(ROOT, f); keep[p] = open(p, "rb").read(); d = load(p)
            before[f] = (collections.Counter(x["kind"] for x in d.get("items", [])), len(keep[p]))
        try:
            detail = fn(status["warnings"]); check(before)
            status["steps"][name] = {"ok": True, "detail": detail, "changed": any(open(p, "rb").read() != b for p, b in keep.items()) or bool(detail.get("updated"))}
        except Exception as e:
            for p, b in keep.items(): open(p, "wb").write(b)
            traceback.print_exc(); status["ok"] = False
            status["steps"][name] = {"ok": False, "error": f"{type(e).__name__}: {e}"[:300]}
        print(name, json.dumps(status["steps"][name], ensure_ascii=False), flush=True)
    json.dump(status, open(os.path.join(ROOT, "sync_status.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    sys.exit(0 if status["ok"] else 1)


if __name__ == "__main__":
    main()
