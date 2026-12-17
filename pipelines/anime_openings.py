"""
Opening and theme songs for "Hear the opening". The series-to-song pairs below are a hand-written list of well-known themes; each
is kept only when Apple's catalogue has that title by that artist (with a 30-second preview), and only for series in the pack.
Previews are Apple's, shown with a link to Apple Music. Run:  python3 pipelines/anime_openings.py
"""
import json, os, re, time, unicodedata
import requests

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
# series names to look for | song | artist
LIST = """
Attack on Titan|Guren no Yumiya|Linked Horizon
Naruto|Haruka Kanata|ASIAN KUNG-FU GENERATION
Naruto: Shippūden;Naruto Shippuden|Blue Bird|Ikimonogakari
One Piece|We Are!|Hiroshi Kitadani
Death Note|the WORLD|Nightmare
Fullmetal Alchemist: Brotherhood|again|YUI
Fullmetal Alchemist|Melissa|Porno Graffitti
Demon Slayer: Kimetsu no Yaiba;Demon Slayer|Gurenge|LiSA
Jujutsu Kaisen;JUJUTSU KAISEN|Kaikai Kitan|Eve
Chainsaw Man|KICK BACK|Kenshi Yonezu
Spy × Family;SPY x FAMILY|Mixed Nuts|Official HIGE DANdism
Oshi no Ko;【OSHI NO KO】;My Star|Idol|YOASOBI
Frieren;Frieren: Beyond Journey's End|The Brave|YOASOBI
My Hero Academia|Peace Sign|Kenshi Yonezu
Tokyo Ghoul|unravel|TK from Ling tosite sigure
Sword Art Online|crossing field|LiSA
Code Geass;Code Geass: Lelouch of the Rebellion|COLORS|FLOW
Bleach|Asterisk|ORANGE RANGE
Hunter × Hunter;Hunter x Hunter|departure!|Masatoshi Ono
Haikyu!!;HAIKYU!!;Haikyū!!|Imagination|SPYAIR
Neon Genesis Evangelion|A Cruel Angel's Thesis|Yoko Takahashi
Cowboy Bebop|Tank!|Seatbelts
One-Punch Man|THE HERO !!|JAM Project
Mob Psycho 100|99|MOB CHOIR
Steins;Gate|Hacking to the Gate|Kanako Itou
Re:Zero;Re:ZERO -Starting Life in Another World-|Redo|Konomi Suzuki
Solo Leveling|LEveL|SawanoHiroyuki[nZk]
Dandadan;Dan Da Dan|Otonoke|Creepy Nuts
Mashle;Mashle: Magic and Muscles|Bling-Bang-Bang-Born|Creepy Nuts
Blue Lock|Chaos ga Kiwamaru|UNISON SQUARE GARDEN
Bocchi the Rock!;BOCCHI THE ROCK!|Seishun Complex|kessoku band
Toradora!|Pre-Parade|Rie Kugimiya
Your Lie in April|Hikaru Nara|Goose house
Anohana;Anohana: The Flower We Saw That Day|Aoi Shiori|Galileo Galilei
Fire Force|Inferno|Mrs. GREEN APPLE
Dr. Stone|Good Morning World!|BURNOUT SYNDROMES
Black Clover|Haruka Mirai|Kankaku Piero
Fairy Tail|Snow fairy|FUNKIST
Dragon Ball Z|CHA-LA HEAD-CHA-LA|Hironobu Kageyama
Sailor Moon|Moonlight Densetsu|DALI
Inuyasha|CHANGE THE WORLD|V6
JoJo's Bizarre Adventure|Sono Chi no Sadame|Hiroaki Tommy Tominaga
Vinland Saga|MUKANJYO|Survive Said The Prophet
The Promised Neverland|Touch off|UVERworld
Erased|Re:Re:|ASIAN KUNG-FU GENERATION
Parasyte;Parasyte -the maxim-|Let Me Hear|Fear, and Loathing in Las Vegas
Noragami|Goya no Machiawase|Hello Sleepwalkers
Kaguya-sama: Love Is War|Love Dramatic|Masayuki Suzuki
The Apothecary Diaries|Hana ni Natte|Ryokuoushoku Shakai
Cyberpunk: Edgerunners|This Fffire|Franz Ferdinand
Kuroko's Basketball|Can Do|GRANRODEO
Violet Evergarden|Sincerely|TRUE
Blue Exorcist|CORE PRIDE|UVERworld
Soul Eater|resonance|T.M.Revolution
Akame ga Kill!|Skyreach|Sora Amamiya
No Game No Life|This game|Konomi Suzuki
Hell's Paradise|WORK|millennium parade
Gintama|Pray|Tommy heavenly6
Naruto|GO!!!|FLOW
Naruto: Shippūden;Naruto Shippuden|Silhouette|KANA-BOON
Naruto: Shippūden;Naruto Shippuden|Sign|FLOW
One Piece|Share the World|TVXQ
Fullmetal Alchemist: Brotherhood|Hologram|NICO Touches the Walls
Fullmetal Alchemist: Brotherhood|Golden Time Lover|Sukima Switch
Fullmetal Alchemist: Brotherhood|Period|CHEMISTRY
Attack on Titan|Shinzou wo Sasageyo!|Linked Horizon
Attack on Titan|Red Swan|YOSHIKI
Attack on Titan|The Rumbling|SiM
Demon Slayer: Kimetsu no Yaiba;Demon Slayer|Zankyosanka|Aimer
Jujutsu Kaisen;JUJUTSU KAISEN|SPECIALZ|King Gnu
Jujutsu Kaisen;JUJUTSU KAISEN|VIVID VICE|Who-ya Extended
My Hero Academia|THE DAY|Porno Graffitti
My Hero Academia|Odd Future|UVERworld
Tokyo Revengers|Cry Baby|Official HIGE DANdism
Mob Psycho 100|99.9|MOB CHOIR
Fire Force|SPARK-AGAIN|Aimer
Bleach|Rolling Star|YUI
Bleach|Ranbu no Melody|SID
Gintama|Cherry Blossoms|SPYAIR
Black Clover|Black Rover|Vickeblanka
Sword Art Online|INNOCENCE|Eir Aoi
Code Geass;Code Geass: Lelouch of the Rebellion|O2|ORANGE RANGE
Haikyu!!;HAIKYU!!;Haikyū!!|I'm a Believer|SPYAIR
Haikyu!!;HAIKYU!!;Haikyū!!|FLY HIGH!!|BURNOUT SYNDROMES
Psycho-Pass|abnormalize|Ling tosite sigure
Fate/Zero|oath sign|LiSA
Angel Beats!|My Soul, Your Beats!|Lia
Assassination Classroom|Seishun Satsubatsuron|3-nen E-gumi Utatan
The Seven Deadly Sins|Netsujou no Spectrum|Ikimonogakari
Dr. Stone|Sangenshoku|PELICAN FANCLUB
Kill la Kill|Sirius|Eir Aoi
"""

ENDINGS = """
Attack on Titan|Utsukushiki Zankoku na Sekai|Yoko Hikasa
Naruto|Wind|Akeboshi
Death Note|Alumina|Nightmare
Fullmetal Alchemist: Brotherhood|Uso|SID
Fullmetal Alchemist|Kesenai Tsumi|Nana Kitade
Demon Slayer: Kimetsu no Yaiba;Demon Slayer|from the edge|FictionJunction
Jujutsu Kaisen;JUJUTSU KAISEN|LOST IN PARADISE|ALI
Chainsaw Man|CHAINSAW BLOOD|Vaundy
Spy × Family;SPY x FAMILY|Comedy|Gen Hoshino
Oshi no Ko;My Star|Mephisto|QUEEN BEE
Frieren;Frieren: Beyond Journey's End|Anytime Anywhere|milet
Tokyo Ghoul|Seijatachi|People In The Box
Sword Art Online|Yume Sekai|Haruka Tomatsu
Bleach|Life is Like a Boat|Rie fu
Hunter × Hunter;Hunter x Hunter|Just Awake|Fear, and Loathing in Las Vegas
Neon Genesis Evangelion|Fly Me To The Moon|Claire
Cowboy Bebop|The Real Folk Blues|Seatbelts
Your Lie in April|Kirameki|wacci
Toradora!|Vanilla Salt|Yui Horie
Re:Zero|STYX HELIX|MYTH & ROID
Dandadan;Dan Da Dan|TAIDADA|ZUTOMAYO
Vinland Saga|Torches|Aimer
Erased;ERASED|Sore wa Chiisana Hikari no Youna|Sayuri
Parasyte;Parasyte: The Maxim|IT'S THE RIGHT TIME|Daichi Miura
Kaguya-sama: Love Is War;Kaguya-sama: Love is War|Chikatto Chika Chika|Konomi Kohara
Violet Evergarden|Michishirube|Minori Chihara
Blue Exorcist|Take off|2PM
Haikyu!!|Tenchi Gaeshi|NICO Touches the Walls
Bocchi the Rock!;BOCCHI THE ROCK!|Distortion|kessoku band
Solo Leveling|request|krage
Naruto: Shippūden;Naruto Shippuden|Nagareboshi|HOME MADE Kazoku
Fullmetal Alchemist: Brotherhood|LET IT OUT|Miho Fukuhara
Fullmetal Alchemist: Brotherhood|Rain|SID
Attack on Titan|Akatsuki no Requiem|Linked Horizon
My Hero Academia|HEROES|Brian the Sun
Code Geass;Code Geass: Lelouch of the Rebellion|Yuukyou Seishunka|ALI PROJECT
Angel Beats!|Brave Song|Aoi Tada
Steins;Gate|Toki Tsukasadoru Juuni no Meiyaku|Yui Sakakibara
Fairy Tail|Kanpeki gu~no ne|Watarirouka Hashiritai
Demon Slayer: Kimetsu no Yaiba;Demon Slayer|Asa ga Kuru|Aimer
Jujutsu Kaisen;JUJUTSU KAISEN|give it back|Cö shu Nie
Bleach|Houki Boshi|Younha
One-Punch Man|Hoshi Yori Saki ni Mitsuketeageru|Hiroko Moriguchi
"""

norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())

def search(term, country):
    for wait in (3.5, 20, 60):
        time.sleep(wait)
        try:
            r = requests.get("https://itunes.apple.com/search", params={"term": term, "entity": "song", "limit": 15, "country": country}, timeout=40)
            if r.status_code == 200: return r.json().get("results", [])
        except requests.RequestException: pass
    return []

p = os.path.join(ROOT, "packs", "anime.json"); d = json.load(open(p, encoding="utf-8"))
shows = {}
for x in d["items"]:
    if x["kind"] == "anime":
        for n in [x["n"]] + x.get("alt", []): shows.setdefault(norm(n), x)
themes, missing_show, no_match = [], [], []
had = {(t["anime"], t["n"], t.get("part", "opening")): t for t in d.get("themes", [])}   # confirmed before: keep, do not ask again
for part, line in [("opening", l) for l in LIST.strip().split("\n")] + [("ending", l) for l in ENDINGS.strip().split("\n")]:
    names, song, artist = line.split("|")
    show = next((shows[norm(n)] for n in names.split(";") if norm(n) in shows), None)
    if not show: missing_show.append(names.split(";")[0]); continue
    old = had.get((show["n"], song, part))
    if old: themes.append({**old, "part": part}); continue
    hit = None
    for country in ("US", "JP"):
        for t in search(f"{song} {artist}", country):
            title = re.sub(r"\s*[\(\[\-~〜–].*$", "", t.get("trackName", "")).strip() or t.get("trackName", "")
            if t.get("previewUrl") and norm(artist) and norm(artist) in norm(t.get("artistName", "")) and norm(title) == norm(song) and not re.search(r"karaoke|instrumental|cover|inst\.", t.get("trackName", "") + t.get("collectionName", ""), re.I):
                hit = t; break
        if hit: break
    if not hit: no_match.append(f"{show['n']}: {song}"); continue
    themes.append({"id": f"th{hit['trackId']}", "n": song, "kind": "theme", "part": part, "anime": show["n"], "by": artist, "year": show.get("year"), "fame": show.get("fame", 0),
                   "cover": (hit.get("artworkUrl100") or "").replace("100x100bb", "600x600bb"), "pv": hit["previewUrl"], "am": hit.get("trackViewUrl")})
    print("ok", show["n"], "-", song, flush=True)
d["themes"] = themes     # kept apart from the items: only "Hear the opening" uses them
json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(themes)} themes. Series not in the pack: {missing_show}\nNot confirmed on Apple: {no_match}")
