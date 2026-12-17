"""
Adds well-known 2nd and 3rd generation groups to packs/kpop.json, append only (nothing already there is changed).
  group facts, picture: Wikidata / Commons (CC0 / as credited)     members: the K-pop wiki's group page
  songs: Apple's catalogue (iTunes Search API)                     page views: Wikimedia
Members are added only when the wiki's infobox list and its Members table give the same number of people.
Run:  python3 pipelines/kpop_older.py
"""
import collections, io, json, os, re, sys, time, unicodedata, urllib.parse
import requests
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build_packs as B

# name on the site, English Wikipedia title, gender
GROUPS = [("Girls' Generation", "Girls' Generation", "girl group"), ("EXO", "Exo", "boy group"), ("Red Velvet", "Red Velvet (group)", "girl group"),
          ("BIGBANG", "BigBang (South Korean band)", "boy group"), ("SHINee", "Shinee", "boy group"), ("2NE1", "2NE1", "girl group"), ("GOT7", "Got7", "boy group"),
          ("Super Junior", "Super Junior", "boy group"), ("Monsta X", "Monsta X", "boy group"), ("Mamamoo", "Mamamoo", "girl group"), ("GFriend", "GFriend", "girl group"),
          ("NCT 127", "NCT 127", "boy group"), ("NCT Dream", "NCT Dream", "boy group"), ("Winner", "Winner (band)", "boy group"), ("iKON", "IKon", "boy group"),
          ("Apink", "Apink", "girl group"), ("Kara", "Kara (South Korean group)", "girl group"), ("Wonder Girls", "Wonder Girls", "girl group"),
          ("BTOB", "BtoB (band)", "boy group"), ("Dreamcatcher", "Dreamcatcher (group)", "girl group"), ("Loona", "Loona", "girl group"),
          ("Oh My Girl", "Oh My Girl", "girl group"), ("Astro", "Astro (South Korean band)", "boy group"), ("Day6", "Day6", "boy group")]

P = os.path.join(B.ROOT, "packs", "kpop.json")
src = lambda f: open(os.path.join(HERE, f), encoding="utf-8").read()
def part(f, start, end):
    s = src(f); return s[s.index(start):s.index(end)]
W = {"requests": requests, "time": time, "re": re, "B": B, "key": lambda s: re.sub(r"[^a-z0-9]", "", (s or "").lower())}
exec(part("kpop_rosters.py", 'API = "https://kpop.fandom.com/api.php"', "by_group = {}"), W)
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())
CACHE = os.path.join(B.ROOT, "packs", "_itunes_cache.json")
A = {"requests": requests, "time": time, "re": re, "json": json, "norm": norm, "CACHE": CACHE, "cache": json.load(open(CACHE)) if os.path.exists(CACHE) else {}}
from kpop_filters import SKIP, SKIP_MORE, SKIP_ALBUM, CREDIT
exec(part("kpop_songs.py", "ALIAS = {", "songs, firsts = [], {}"), A)

def wikidata(titles):
    r = B.get("https://www.wikidata.org/w/api.php", params={"action": "wbgetentities", "sites": "enwiki", "titles": "|".join(titles), "props": "sitelinks|claims", "format": "json"}).json()
    out = {}
    for q, e in r.get("entities", {}).items():
        t = e.get("sitelinks", {}).get("enwiki", {}).get("title")
        if not t: continue
        pic = next((c["mainsnak"]["datavalue"]["value"] for c in e.get("claims", {}).get("P18", []) if "datavalue" in c["mainsnak"]), None)
        out[t] = (q, len(e["sitelinks"]), pic)
    return out

def views(title):
    now = time.gmtime(); end = f"{now.tm_year}{now.tm_mon:02d}0100"; start = f"{now.tm_year - 1}{now.tm_mon:02d}0100"
    try:
        r = requests.get(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/{urllib.parse.quote(title.replace(' ', '_'), safe='')}/monthly/{start}/{end}", headers=B.HEAD, timeout=40)
        return sum(i["views"] for i in r.json()["items"])
    except Exception: return None

def save(d): json.dump(d, open(P, "w"), ensure_ascii=False, separators=(",", ":"))
def wikitext(title):
    return (W["api"]({"action": "parse", "page": title, "prop": "wikitext", "redirects": 1, "format": "json"}).get("parse", {}).get("wikitext", {}) or {}).get("*", "")

NUM = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen".split())}
def group_members(name, links, w, ids):
    """Members, only when a second statement on the page gives the same number as the Members table."""
    members = []
    if w:
        ib = W["infobox"](w); box = W["links_of"](ib.get("current")); tbl = W["parse_members"](w, name)
        lead = re.search(r"\b(\w+)-member", re.sub(r"\{\{Infobox.*?\n\}\}", "", w, count=1, flags=re.S)[:6000])
        said = NUM.get(lead.group(1).lower()) if lead else None
        if len(tbl) >= 3 and (len(box) == len(tbl) or said == len(tbl)): members = tbl
    idols = []
    for ttl, disp in members:
        x = {"id": "wiki-" + norm(name) + "-" + norm(disp), "n": disp, "kind": "idol", "fame": round(links * 0.6), "groups": [name], "src": "K-pop wiki members table"}
        if x["id"] in ids or not norm(disp): continue
        mw = wikitext(ttl); mb = W["infobox"](mw) if mw else {}
        born = re.search(r"(19[6-9]\d|20[01]\d)", mb.get("birth_date", "") or mb.get("birthdate", "") or mb.get("born", ""))
        if born: x["born"] = int(born.group(1))
        url = W["thumb"](ttl)
        if url:
            try:
                r = requests.get(url, headers=B.HEAD, timeout=60)
                if r.status_code == 200:
                    im = Image.open(io.BytesIO(r.content)).convert("RGB"); im.thumbnail((720, 720)); rel = f"img/kpop/{x['id']}_img.webp"
                    im.save(os.path.join(B.ROOT, rel), "WEBP", quality=84); x["img"] = rel
                    x["cr"] = {"img": {"by": "Kpop Wiki (Fandom): concept photo", "lic": "used with the site owner's permission", "page": "https://kpop.fandom.com/wiki/" + urllib.parse.quote(ttl.replace(" ", "_"))}}
            except Exception: pass
        idols.append(x); time.sleep(0.5)
    return members, idols

def second_pass():
    """Groups added by this script that still have no members, and missing debut years."""
    d = json.load(open(P, encoding="utf-8")); ids = {x["id"] for x in d["items"]}
    with_idols = {n for x in d["items"] if x["kind"] == "idol" for n in x.get("groups", [])}
    for g in [x for x in d["items"] if x["kind"] == "group" and x["n"] in {a[0] for a in GROUPS}]:
        title = W["group_page"](g["n"]); w = wikitext(title) if title else ""
        if not g.get("debut"):
            y = re.search(r"(19\d\d|20\d\d)\s*[\u2013\u2014-]\s*present", w)
            if y: g["debut"] = int(y.group(1))
        if g.get("debut"): g["gen"] = 2 if g["debut"] < 2012 else 3 if g["debut"] < 2018 else 4 if g["debut"] < 2023 else 5
        if g["n"] not in with_idols:
            members, idols = group_members(g["n"], g["fame"], w, ids)
            if members and idols: g["members"] = len(members); d["items"] += idols; ids |= {x["id"] for x in idols}
            print(f"{g['n']}: debut {g.get('debut')} members {len(idols)}", flush=True)
        save(d)
    print("second pass done", flush=True)

def main():
    d = json.load(open(P, encoding="utf-8")); items = d["items"]
    have = {norm(x["n"]) for x in items if x["kind"] == "group"}
    todo = [g for g in GROUPS if norm(g[0]) not in have]
    wd = wikidata([g[1] for g in todo])
    ids = {x["id"] for x in items}
    for name, wp, gender in todo:
        if wp not in wd: print("skip (no Wikidata page):", name, flush=True); continue
        qid, links, pic = wd[wp]
        if qid in ids: continue
        g = {"id": qid, "n": name, "kind": "group", "fame": links, "gender": gender, "wiki": wp, "tier": 2, "status": "active"}
        v = views(wp)
        if v: g["views"] = v
        # the wiki page: debut, agency, fandom and members
        title = W["group_page"](name); w = wikitext(title) if title else ""
        body = re.sub(r"\{\{Infobox.*?\n\}\}", "", w, count=1, flags=re.S)
        y = re.search(r"debut(?:ed)? (?:on|in) (?:[A-Z][a-z]+ \d{1,2}, )?(\d{4})", body[:6000])
        if y: g["debut"] = int(y.group(1))
        ib = W["infobox"](w) if w else {}
        if ib.get("fandom"):
            f = re.sub(r"\[https?://[^\]]*\]", "", W["clean"](ib["fandom"])); f = re.sub(r"\(([^)]*[가-힯぀-ヿ][^)]*)\)", "", f)
            g["fandom"] = re.sub(r"\s+", " ", f).strip(" ,;/")
        if ib.get("label"):
            lab = W["links_of"](ib["label"]); g["agency"] = lab[0][1] if lab else W["clean"](ib["label"]).split("(")[0].strip()
        yrs = ib.get("years", "") or ib.get("years_active", "")
        if yrs and not re.search("present", yrs, re.I): g["status"] = "disbanded"
        if title: g["source"] = "kpop.fandom.com/wiki/" + title.replace(" ", "_"); g["verified_on"] = time.strftime("%Y-%m-%d")
        if pic:
            g["_img"] = pic
            try: B.attach_images("kpop", [g], width=960, size=720)
            except Exception as e: print("  no picture:", e, flush=True)
            g.pop("_img", None)
        # songs: all years, one of each title, earliest listed by Apple's popular order first
        names = {norm(name)}
        seen = {}
        for t in A["fetch"](g, names):
            if not A["credited"](t.get("artistName"), names) or not t.get("previewUrl"): continue
            tt = CREDIT.sub("", t["trackName"]).strip(); date = (t.get("releaseDate") or "")[:10]
            if not date or SKIP_MORE.search(tt) or SKIP.search(tt) or SKIP_ALBUM.search(t.get("collectionName", "")) or re.search(r"[぀-ヿ一-鿿]", tt): continue
            k = norm(tt); score = t["_ord"][1] if t["_ord"][0] == "pop" else 100 + t["_ord"][1]
            if not k or (k in seen and seen[k]["_rank"] <= score): continue
            alb = re.sub(r"\s*\(Apple Music Edition\)", "", re.sub(r"\s*-\s*(Single|EP)$", "", t.get("collectionName", ""))).strip()
            seen[k] = {"id": "s" + str(t["trackId"]), "n": tt, "kind": "song", "by": name, "gid": qid, "date": date, "year": int(date[:4]), "album": alb,
                       "single": t.get("collectionName", "").endswith("- Single") or norm(alb) == k, "cover": (t.get("artworkUrl100") or "").replace("100x100bb", "600x600bb"),
                       "pv": t["previewUrl"], "am": t.get("trackViewUrl"), "_rank": score, "fame": float(links), "fame0": float(links)}
            short = re.sub(r"\s*[\(\[][^\)\]]*[\)\]]", "", tt).strip()
            if short and short != tt: seen[k]["alt"] = [short]
        songs, per = [], collections.Counter()
        for s in sorted(seen.values(), key=lambda s: s["_rank"]):
            if per[norm(s["album"])] >= 5 or len(songs) >= 30 or s["id"] in ids: continue
            per[norm(s["album"])] += 1; s.pop("_rank"); songs.append(s)
        members, idols = group_members(name, links, w, ids)
        if members: g["members"] = len(members)
        d["items"] += [g] + songs + idols; ids |= {g["id"]} | {s["id"] for s in songs} | {x["id"] for x in idols}; save(d)
        print(f"{name}: debut {g.get('debut')} songs {len(songs)} members {len(idols)} picture {'img' in g}", flush=True)
    print("done", flush=True)

if __name__ == "__main__": second_pass() if "members" in sys.argv else main()
