"""
Checks that run without a browser. Build first, then:  python3 build.py && python3 -m unittest discover -s tests -v
JavaScript is checked with JavaScriptCore (macOS) or node, whichever is there.
"""
import glob, json, os, re, shutil, subprocess, tempfile, unittest, warnings
warnings.simplefilter("ignore", ResourceWarning)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
JSC = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
ENGINE = JSC if os.path.exists(JSC) else shutil.which("node")
rd = lambda *p: open(os.path.join(ROOT, *p), encoding="utf-8").read()


def js(source):
    prelude = "if (typeof print === 'undefined') globalThis.print = console.log;\n"
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(prelude + source)
    try:
        r = subprocess.run([ENGINE, f.name], capture_output=True, text=True, timeout=120)
        return r.returncode, r.stdout + r.stderr
    finally:
        os.unlink(f.name)


def packs():
    return {os.path.basename(f)[:-5]: json.load(open(f, encoding="utf-8")) for f in glob.glob(os.path.join(ROOT, "packs", "*.json"))
            if not os.path.basename(f).startswith("_") and not f.endswith("_audio.json")}


@unittest.skipUnless(ENGINE, "no JavaScript engine")
class Code(unittest.TestCase):
    def test_page_scripts_compile_together(self):
        """All inline scripts share one scope: a duplicate const in two files breaks the whole page."""
        page = rd("docs", "index.html")
        scripts = re.findall(r"<script>(.*?)</script>", page, re.S)
        self.assertGreater(len(scripts), 3)
        code, out = js("try { new Function(" + json.dumps("\n;\n".join(scripts)) + "); print('ok'); } catch (e) { print('ERR ' + e); }")
        self.assertIn("ok", out, out[-500:])

    def test_untrusted_messages_are_cleaned(self):
        core = rd("site", "bk_core.js")
        start = core.index("const SAFE_URL"); end = core.index("function mqttConnect")
        probe = """var c = cleanData({host: '<img src=x onerror=alert(1)>', q: "a\\"b'c`d", img: 'javascript:alert(1)', cover: 'https://evil.example/a.png',
            logo: 'img/a/b.webp', pv: 'https://audio-ssl.itunes.apple.com/x.m4a', n: 5, list: ['<b>'], constructor: 1});
            print(JSON.stringify(c));"""
        code, out = js(core[start:end] + probe)
        d = json.loads(out.strip().split("\n")[-1])
        self.assertNotIn("<", out); self.assertNotIn('"b', d["q"]); self.assertEqual(d["img"], ""); self.assertEqual(d["cover"], "")
        self.assertEqual(d["logo"], "img/a/b.webp"); self.assertTrue(d["pv"].startswith("https://audio")); self.assertEqual(d["n"], 5); self.assertNotIn("constructor", d)

    def test_every_sidekick_line_has_a_clip(self):
        files = ["mascot_lines.js", "coach_lines.js", "chess_coaches.js", "mascot_art.js", "mascots_worlds.js", "more_lines.js", "more_lines2.js", "bk_lines.js", "more_lines3.js", "group_lines.js"]
        src = "\n".join(rd("site", f) for f in files)
        kinds = ["welcome", "hit", "bighit", "miss", "streak", "best", "over", "rankup", "achieve", "idle", "tour", "g_audio", "g_photo", "g_hol", "morning", "evening", "night", "duo_start", "duo_point", "duo_end", "hit_blur", "hit_career", "hit_ttt", "hit_value", "ch_win", "ch_loss", "ch_draw", "rv_best", "rv_good", "rv_inaccuracy", "rv_mistake", "rv_blunder"]
        src += "\nvar o=[];for(const k in MASCOTS){const L=MASCOTS[k].lines||{};for(const kind of " + json.dumps(kinds) + ".concat(Object.keys(L).filter(x=>/^(grp|idl)_/.test(x))))for(const t of (L[kind]||[]))o.push([k,t]);}print(JSON.stringify(o));"
        code, out = js(src)
        lines = json.loads(out.strip().split("\n")[-1])
        def name(who, text):
            h = 0x811c9dc5
            for b in f"{who}|{text}".encode(): h = ((h ^ b) * 0x01000193) & 0xffffffff
            return f"{h:08x}.mp3"
        missing = [(w, t) for w, t in lines if not os.path.exists(os.path.join(ROOT, "docs", "voice", name(w, t)))]
        self.assertEqual(missing[:5], [], f"{len(missing)} lines without a clip: run pipelines/make_voices.py")


class Data(unittest.TestCase):
    def test_ids_unique_and_names_real(self):
        for w, p in packs().items():
            ids = [x["id"] for x in p["items"]]
            self.assertEqual(len(ids), len(set(ids)), f"duplicate ids in {w}")
            bad = [x.get("n") for x in p["items"] if not x.get("n") or re.fullmatch(r"Q\d+", str(x["n"]))]
            self.assertEqual(bad, [], f"unnamed items in {w}")

    def test_picture_files_exist(self):
        for w, p in packs().items():
            missing = [x[k] for x in p["items"] for k in ("img", "logo", "flag") if str(x.get(k, "")).startswith("img/")
                       and not os.path.exists(os.path.join(ROOT, x[k])) and not os.path.exists(os.path.join(ROOT, "docs", x[k]))]
            self.assertEqual(missing[:5], [], f"missing pictures in {w}")

    def test_countries_have_checked_facts(self):
        cs = [x for x in packs()["geography"]["items"] if x["kind"] == "country"]
        self.assertGreaterEqual(len(cs), 197)
        for x in cs:
            for k in ("capital", "language", "currency", "continent"):
                self.assertTrue(x.get(k), f"{x['n']} has no {k}")
        by = {x["n"]: x for x in cs}
        for n in ("China", "Netherlands", "Denmark", "East Timor"):
            self.assertIn(n, by)
        self.assertEqual(by["United States"]["language"], ["English"])
        self.assertEqual(by["France"]["currency"], ["euro"])
        self.assertEqual(by["Bolivia"]["capital"], "Sucre")

    def test_people_have_one_clear_occupation(self):
        by = {x["n"]: x for x in packs()["history"]["items"] if x["kind"] == "person"}
        self.assertEqual(by["Albert Einstein"]["occ"], ["physicist"])
        self.assertTrue(all(len(x.get("occ") or []) == 1 for x in by.values()))

    def test_puzzles(self):
        pz = json.loads(rd("site", "puzzles.json"))
        self.assertGreater(len(pz), 500)
        for fen, moves, rating, theme in pz:
            self.assertEqual(len(fen.split()), 6); self.assertGreaterEqual(len(moves.split()), 2); self.assertTrue(600 <= rating < 2400)


class Deploy(unittest.TestCase):
    def test_removed_pictures_are_gone(self):
        gone = json.loads(rd("site", "removed.json"))
        data = rd("docs", re.search(r'src="(data\.[0-9a-f]+\.js)"', rd("docs", "index.html")).group(1))
        packs_built = json.loads(data[data.index("{"):data.index(";window.PUZZLES=")])
        for p in packs_built.values():
            for x in p["items"]:
                if x["id"] in gone["ids"]:
                    self.assertFalse(any(x.get(k) for k in ("img", "logo", "flag", "cover")), x["n"])
        for f in gone["files"]:
            self.assertFalse(os.path.exists(os.path.join(ROOT, "docs", f)), f)

    def test_footer_does_not_claim_everything_is_free(self):
        page = rd("docs", "index.html")
        self.assertNotIn("Pictures are from Wikimedia Commons under free licences", page)
        self.assertIn("#credits", page)

    def test_built_page(self):
        page = rd("docs", "index.html")
        self.assertTrue(page.lstrip().lower().startswith("<!doctype html>"), "page must not run in quirks mode")
        data = re.search(r'src="(data\.[0-9a-f]+\.js)"', page)
        self.assertTrue(data and os.path.exists(os.path.join(ROOT, "docs", data.group(1))))
        for tag in re.findall(r'<script src="https://[^>]+>', page):
            self.assertIn("integrity=", tag, "third-party script without an integrity hash: " + tag)

    def test_no_private_keys_in_the_page(self):
        page = rd("docs", "index.html")
        self.assertNotRegex(page, r"sb_secret_|service_role|eyJhbGciOi[\w-]{20,}\.[\w-]*c2VydmljZV9yb2xl")

    def test_vercel_config_is_valid(self):
        self.assertIn("headers", json.loads(rd("vercel.json")))


class Openings(unittest.TestCase):
    def test_openings_have_unique_named_lines(self):
        d = json.loads(rd("site", "openings.json"))
        names = [l["n"] for f in d["families"] for l in f["lines"]]
        self.assertGreaterEqual(len(names), 100)
        self.assertEqual(len(names), len(set(names)))
        for f in d["families"]:
            self.assertIn(f["level"], ("Beginner", "Intermediate", "Advanced", "Expert"))
            self.assertIn(f["side"], ("White", "Black"))
            for l in f["lines"]:
                self.assertRegex(l["pgn"], r"^1\. ")
                self.assertRegex(l["eco"], r"^[A-E]\d\d$")


if __name__ == "__main__":
    unittest.main()


class Content(unittest.TestCase):
    """Guards for defects found in December 2026, run on the packs as the build sees them."""

    @classmethod
    def setUpClass(cls):
        import glob, json, os, sys
        root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
        sys.path.insert(0, os.path.join(root, "pipelines"))
        import fix_facts
        cls.packs = {}
        for f in glob.glob(os.path.join(root, "packs", "*.json")):
            w = os.path.basename(f)[:-5]
            if w.startswith("_") or w.endswith("_audio"):
                continue
            cls.packs[w] = fix_facts.clean(w, json.load(open(f, encoding="utf-8"))["items"])[0]

    def test_trivia_can_be_answered_by_typing(self):
        import fix_facts
        bad = [x["q"] for x in self.packs["general"] if fix_facts.NEEDS_OPTIONS.search(x["q"])]
        self.assertEqual(bad, [])

    def test_trivia_is_not_repeated(self):
        qs = [x["q"].strip().lower() for x in self.packs["general"]]
        self.assertEqual(len(qs), len(set(qs)))

    def test_most_clubs_have_players(self):
        f = self.packs["football"]
        have = {x.get("club") for x in f if x["kind"] == "player"}
        clubs = [x["n"] for x in f if x["kind"] == "club"]
        self.assertGreater(sum(c in have for c in clubs), 0.75 * len(clubs), "player club names no longer match the clubs")

    def test_kpop_debut_year_matches_debut_date(self):
        bad = [x["n"] for x in self.packs["kpop"] if x["kind"] == "group" and x.get("debut") and x.get("debut_date") and str(x["debut"]) not in x["debut_date"]]
        self.assertEqual(bad, [])


if __name__ == "__main__":
    unittest.main()
