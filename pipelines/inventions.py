"""
More inventions for "Name the invention" and "Which came first?". The years below are the standard textbook ones, typed here;
an entry is kept only when Wikidata's own date (inventor's date P575 or inception P571) is within two years of it and Wikidata has
a picture. Append only.  Run:  python3 pipelines/inventions.py
"""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_packs as B
import more_content as M
# English Wikipedia title | year | inventor(s), ";" separated, empty when no single person
LIST = """
Dynamite|1867|Alfred Nobel
Safety pin|1849|Walter Hunt
Sewing machine|1846|Elias Howe
Phonograph|1877|Thomas Edison
Stethoscope|1816|René Laennec
Steam locomotive|1804|Richard Trevithick
Electric battery|1800|Alessandro Volta
Morse code|1837|Samuel Morse;Alfred Vail
Revolver|1836|Samuel Colt
Saxophone|1846|Adolphe Sax
Braille|1824|Louis Braille
Mechanical pencil|1822|
Difference engine|1822|Charles Babbage
Pasteurization|1864|Louis Pasteur
Typewriter|1868|Christopher Latham Sholes
Barbed wire|1874|Joseph Glidden
Jeans|1873|Levi Strauss;Jacob Davis
Light-emitting diode|1962|Nick Holonyak
Dishwasher|1886|Josephine Cochrane
Ballpoint pen|1938|László Bíró
Zipper|1913|Gideon Sundback
Escalator|1892|Jesse W. Reno
Radar|1935|Robert Watson-Watt
Jet engine|1937|Frank Whittle;Hans von Ohain
Helicopter|1939|Igor Sikorsky
Transistor|1947|John Bardeen;Walter Brattain;William Shockley
Microwave oven|1945|Percy Spencer
Velcro|1941|George de Mestral
Kevlar|1965|Stephanie Kwolek
Teflon|1938|Roy J. Plunkett
Nylon|1935|Wallace Carothers
Bakelite|1907|Leo Baekeland
Vacuum cleaner|1901|Hubert Cecil Booth
Air conditioning|1902|Willis Carrier
Safety razor|1901|King C. Gillette
Electrocardiography|1903|Willem Einthoven
Tank|1916|
Penicillin|1928|Alexander Fleming
Television|1927|Philo Farnsworth;John Logie Baird
Sonar|1915|Paul Langevin
Traffic light|1868|John Peake Knight
Parachute|1783|Louis-Sébastien Lenormand
Hot air balloon|1783|Montgolfier brothers
Steamboat|1807|Robert Fulton
Cotton gin|1793|Eli Whitney
Smallpox vaccine|1796|Edward Jenner
Spinning jenny|1764|James Hargreaves
Lightning rod|1752|Benjamin Franklin
Piano|1700|Bartolomeo Cristofori
Barometer|1643|Evangelista Torricelli
Telescope|1608|Hans Lipperhey
Printing press|1440|Johannes Gutenberg
Mercury-in-glass thermometer|1714|Daniel Gabriel Fahrenheit
Pendulum clock|1656|Christiaan Huygens
Slide rule|1622|William Oughtred
Submarine|1620|Cornelis Drebbel
Marine chronometer|1761|John Harrison
Flying shuttle|1733|John Kay
Tin can|1810|Peter Durand
Photography|1826|Nicéphore Niépce
Anesthesia|1846|William T. G. Morton
Elevator brake|1853|Elisha Otis
Internal combustion engine|1860|Étienne Lenoir
Periodic table|1869|Dmitri Mendeleev
Microphone|1877|Emile Berliner
Cash register|1879|James Ritty
Fountain pen|1884|Lewis Waterman
Machine gun|1884|Hiram Maxim
Automobile|1886|Karl Benz
Contact lens|1888|Adolf Gaston Eugen Fick
Diesel engine|1893|Rudolf Diesel
Radio|1895|Guglielmo Marconi
Cinematograph|1895|Auguste and Louis Lumière
Aspirin|1897|Felix Hoffmann
Paper clip|1899|
Rigid airship|1900|Ferdinand von Zeppelin
Windscreen wiper|1903|Mary Anderson
Vacuum tube|1904|John Ambrose Fleming
Instant coffee|1901|
Crossword|1913|Arthur Wynne
Band-Aid|1920|Earle Dickson
Insulin|1921|Frederick Banting;Charles Best
Liquid-fuel rocket|1926|Robert H. Goddard
Electric razor|1928|Jacob Schick
Scotch Tape|1930|Richard Drew
Electron microscope|1931|Ernst Ruska;Max Knoll
Photocopier|1938|Chester Carlson
Aqua-Lung|1943|Jacques Cousteau;Émile Gagnan
Atomic bomb|1945|
Polaroid camera|1948|Edwin Land
Credit card|1950|
Barcode|1952|Norman Joseph Woodland
Polio vaccine|1955|Jonas Salk
Integrated circuit|1958|Jack Kilby;Robert Noyce
Laser|1960|Theodore Maiman
Computer mouse|1964|Douglas Engelbart
Compact disc|1982|
Magnetic resonance imaging|1973|Paul Lauterbur
Email|1971|Ray Tomlinson
Mobile phone|1973|Martin Cooper
Rubik's Cube|1974|Ernő Rubik
Post-it Note|1977|Art Fry;Spencer Silver
World Wide Web|1989|Tim Berners-Lee
Blu-ray|2006|
"""
def main():
    d = M.load("history"); have = {x["id"] for x in d["items"]}; names = {M.key(x["n"]) for x in d["items"]}
    rows = [l.split("|") for l in LIST.strip().split("\n")]; new, rejected = [], []
    for i in range(0, len(rows), 25):
        chunk = rows[i:i + 25]
        r = B.get("https://www.wikidata.org/w/api.php", params={"action": "wbgetentities", "sites": "enwiki", "titles": "|".join(c[0] for c in chunk), "props": "claims|sitelinks", "format": "json"}).json()
        by_title = {e["sitelinks"]["enwiki"]["title"]: (q, e) for q, e in r.get("entities", {}).items() if "enwiki" in e.get("sitelinks", {})}
        for title, year, who in chunk:
            hit = by_title.get(title)
            if not hit: rejected.append(f"{title}: no page"); continue
            q, e = hit; year = int(year); cl = e.get("claims", {})
            years = [int(re.match(r"([+-]\d+)-", c["mainsnak"]["datavalue"]["value"]["time"]).group(1)) for p in ("P575", "P571") for c in cl.get(p, []) if "datavalue" in c["mainsnak"]]
            pic = next((c["mainsnak"]["datavalue"]["value"] for c in cl.get("P18", []) if "datavalue" in c["mainsnak"]), None)
            if q in have or M.key(title) in names: continue
            if not pic or not any(abs(y - year) <= 2 for y in years): rejected.append(f"{title}: Wikidata {years or 'no date'}"); continue
            x = {"id": q, "n": title, "kind": "invention", "fame": len(e["sitelinks"]), "year": year, "_img": pic,
                 "verification": {"status": "two sources agree", "source": "typed standard year within 2 of Wikidata P575/P571", "date": time.strftime("%Y-%m-%d")}}
            if who: x["by"] = who.split(";")
            new.append(x)
        time.sleep(1)
    print("rejected:", rejected, flush=True)
    M._append("history", d, new, width=960, size=640)
main()
