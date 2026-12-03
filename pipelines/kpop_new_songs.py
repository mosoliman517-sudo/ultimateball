"""
Adds songs released since the newest one held for each group. Only adds; never edits or removes what is there.
The Apple artist is taken from songs already in the pack (track id -> artist id), so a namesake cannot slip in.
Same title rules as kpop_songs.py. Run:  python3 pipelines/kpop_new_songs.py [--dry]
"""
import collections, datetime, json, os, re, sys, time, unicodedata
import requests
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kpop_filters import SKIP, SKIP_MORE, SKIP_ALBUM, CREDIT

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
P = os.path.join(ROOT, "packs", "kpop.json")
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())
PER_ALBUM, PER_GROUP = 9, 12   # one album cannot crowd out the rest, and one run cannot flood a group


def lookup(params):
    for wait in (3, 10, 30):
        try:
            r = requests.get("https://itunes.apple.com/lookup", params=dict(params, country="US"), timeout=40)
            if r.status_code == 200:
                return r.json().get("results", [])
        except (requests.RequestException, ValueError):
            pass
        time.sleep(wait)
    return None


def run(dry=False):
    d = json.load(open(P, encoding="utf-8")); items = d["items"]; today = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
    groups = [x for x in items if x["kind"] == "group"]; by = collections.defaultdict(list)
    for s in items:
        if s["kind"] == "song": by[s["by"]].append(s)
    # track id -> artist id: up to three songs a group, majority wins
    probe = {s["id"][1:]: g["n"] for g in groups for s in sorted(by[g["n"]], key=lambda s: -s["fame"])[:3]}
    votes, ids = collections.defaultdict(collections.Counter), list(probe)
    for i in range(0, len(ids), 100):
        for t in lookup({"id": ",".join(ids[i:i + 100])}) or []:
            if str(t.get("trackId")) in probe: votes[probe[str(t["trackId"])]][t["artistId"]] += 1
        time.sleep(3.2)
    have_ids = {x["id"] for x in items}; added, failed = [], []
    for g in groups:
        mine = by[g["n"]]
        if not votes[g["n"]] or not mine: failed.append(g["n"]); continue
        artist, n = votes[g["n"]].most_common(1)[0]
        if len(votes[g["n"]]) > 1 and n < 2: failed.append(g["n"]); continue
        res = lookup({"id": artist, "entity": "song", "limit": 60, "sort": "recent"}); time.sleep(3.2)
        if res is None: failed.append(g["n"]); continue
        newest = max(s["date"] for s in mine); titles = {norm(s["n"]) for s in mine}
        albums = collections.Counter(norm(s.get("album")) for s in mine); here = 0
        for t in res:
            if t.get("wrapperType") != "track" or t.get("artistId") != artist or not t.get("previewUrl"): continue
            date = (t.get("releaseDate") or "")[:10]; coll = t.get("collectionName", "")
            if not date or date <= newest or date > today: continue
            title = CREDIT.sub("", t["trackName"]).strip(); k = norm(title)
            if SKIP_MORE.search(title) or SKIP_ALBUM.search(coll) or SKIP.search(title) or (SKIP.search(coll) and "ver" in coll.lower()): continue
            alb = re.sub(r"\s*\(Apple Music Edition\)", "", re.sub(r"\s*-\s*(Single|EP)$", "", coll)).strip()
            sid = "s" + str(t["trackId"])
            if not k or k in titles or sid in have_ids or albums[norm(alb)] >= PER_ALBUM or here >= PER_GROUP: continue
            f = round(sorted(s["fame"] for s in mine)[len(mine) // 2], 1)   # the group's middle value until a full rebuild ranks it
            s = {"id": sid, "n": title, "kind": "song", "by": g["n"], "gid": g["id"], "date": date, "year": int(date[:4]), "album": alb,
                 "single": coll.endswith("- Single") or norm(alb) == k, "cover": (t.get("artworkUrl100") or "").replace("100x100bb", "600x600bb"),
                 "pv": t["previewUrl"], "am": t.get("trackViewUrl"), "fame": f, "fame0": f}
            short = re.sub(r"\s*[\(\[][^\)\]]*[\)\]]", "", title).strip()
            if short and short != title: s["alt"] = [short]
            titles.add(k); have_ids.add(sid); albums[norm(alb)] += 1; here += 1; added.append(s)
    if added and not dry:
        items += added; json.dump(d, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return added, failed


if __name__ == "__main__":
    a, f = run("--dry" in sys.argv)
    for s in a: print(s["date"], s["by"], "-", s["n"], f"({s['album']})")
    print(len(a), "new songs; groups that could not be checked:", f)
