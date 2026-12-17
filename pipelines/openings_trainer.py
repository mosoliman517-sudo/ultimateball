"""
Builds site/openings.json for the Opening trainer (site/openings.js).

Moves, names and ECO codes come from lichess-org/chess-openings (CC0): a line is only included when its name
matches the source exactly, so no move order is typed by hand. The short "idea" notes are written here.
Run: python3 pipelines/openings_trainer.py  (downloads the five TSV files)
"""
import json
import os
import sys

import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = "https://raw.githubusercontent.com/lichess-org/chess-openings/master/{}.tsv"

# family: (side that chooses it, level, the idea in plain words, [variation names as they appear after "Family: "])
FAMILIES = {
    "Italian Game": ("White", "Beginner", "Develop fast, aim the bishop at f7 and castle early. White builds the centre with c3 and d4 or keeps it quiet with d3.",
        ["Giuoco Piano", "Giuoco Pianissimo", "Two Knights Defense", "Evans Gambit", "Hungarian Defense", "Two Knights Defense, Fried Liver Attack", "Two Knights Defense, Traxler Counterattack"]),
    "Ruy Lopez": ("White", "Intermediate", "The bishop on b5 presses the knight that guards e5. White keeps long-term pressure; Black has to untangle without giving up the centre.",
        ["Morphy Defense", "Berlin Defense", "Exchange Variation", "Closed", "Marshall Attack", "Open", "Schliemann Defense", "Steinitz Defense"]),
    "Sicilian Defense": ("Black", "Intermediate", "Black fights for the centre from the side with ...c5, trading a wing pawn for a central one. Play is unbalanced: White usually attacks on the kingside, Black on the c-file and queenside.",
        ["Najdorf Variation", "Dragon Variation", "Accelerated Dragon", "Scheveningen Variation", "Lasker-Pelikan Variation, Sveshnikov Variation", "Taimanov Variation", "Kan Variation", "Alapin Variation", "Closed", "Smith-Morra Gambit", "Grand Prix Attack", "Classical Variation"]),
    "French Defense": ("Black", "Intermediate", "Black lets White take space, then strikes at the pawn chain with ...c5 and ...f6. The light-squared bishop is the problem piece to solve.",
        ["Advance Variation", "Winawer Variation", "Classical Variation", "Tarrasch Variation", "Exchange Variation", "Rubinstein Variation", "Burn Variation"]),
    "Caro-Kann Defense": ("Black", "Beginner", "Black supports ...d5 with the c-pawn, so the light-squared bishop can get out before the pawns close it in. Solid and hard to attack.",
        ["Classical Variation", "Advance Variation", "Exchange Variation", "Panov Attack", "Two Knights Attack", "Karpov Variation"]),
    "Scandinavian Defense": ("Black", "Beginner", "Black challenges e4 at once. After the queen or a knight recaptures on d5, Black gets an easy, clear setup at the cost of a little time.",
        ["Mieses-Kotroc Variation", "Modern Variation"]),
    "Pirc Defense": ("Black", "Advanced", "Black invites a big white centre and then attacks it with the g7 bishop and pawn breaks.",
        ["Austrian Attack", "Classical Variation"]),
    "Modern Defense": ("Black", "Advanced", "Fianchetto first, decide on the pawn structure later. Flexible, but White gets a free hand in the centre.", []),
    "Alekhine Defense": ("Black", "Advanced", "The knight tempts White's pawns forward so that they can be undermined later.",
        ["Four Pawns Attack", "Exchange Variation", "Modern Variation"]),
    "Petrov's Defense": ("Black", "Intermediate", "Black answers the attack on e5 by attacking e4. Symmetrical and very reliable.",
        ["Classical Attack", "Modern Attack"]),
    "Philidor Defense": ("Black", "Beginner", "Black holds e5 with ...d6: a small, safe centre, with less room for the dark-squared bishop.", []),
    "Scotch Game": ("White", "Beginner", "White opens the centre on move three for quick, free piece play.",
        ["Classical Variation", "Mieses Variation"]),
    "Vienna Game": ("White", "Intermediate", "The queen's knight comes out first, keeping f4 available for a delayed King's Gambit.",
        ["Vienna Gambit"]),
    "King's Gambit": ("White", "Intermediate", "White offers the f-pawn to get the centre and an open f-file for a fast attack.",
        ["Declined, Classical Variation", "Accepted, King's Knight's Gambit", "Accepted, Bishop's Gambit"]),
    "Four Knights Game": ("White", "Beginner", "Both sides bring both knights out. Calm development with chances to trade.",
        ["Spanish Variation", "Scotch Variation"]),
    "Queen's Gambit": ("White", "Beginner", "White offers the c-pawn to pull Black's d-pawn away from the centre. The pawn is not really given up: White can win it back.", []),
    "Queen's Gambit Declined": ("Black", "Intermediate", "Black keeps the d5 strongpoint with ...e6. Solid; the work is in freeing the light-squared bishop.",
        ["Exchange Variation", "Ragozin Defense", "Cambridge Springs Variation"]),
    "Queen's Gambit Accepted": ("Black", "Intermediate", "Black takes on c4 and gives the pawn back at a good moment in return for free piece play.", []),
    "Slav Defense": ("Black", "Intermediate", "Black supports d5 with ...c6 and keeps the light-squared bishop free.",
        ["Exchange Variation", "Czech Variation"]),
    "Semi-Slav Defense": ("Black", "Expert", "...c6 and ...e6 together: a compact position that can explode into very sharp lines.",
        ["Meran Variation", "Anti-Meran Gambit"]),
    "Nimzo-Indian Defense": ("Black", "Advanced", "The bishop pins the c3 knight to fight for e4, often giving up the bishop pair to damage White's pawns.",
        ["Classical Variation", "Sämisch Variation", "Leningrad Variation"]),
    "Queen's Indian Defense": ("Black", "Advanced", "Black controls e4 from the flank with the bishop on b7.", []),
    "Bogo-Indian Defense": ("Black", "Advanced", "A check on b4 to develop and simplify, a quieter relative of the Nimzo-Indian.", []),
    "King's Indian Defense": ("Black", "Advanced", "Black lets White build a big centre, then hits back with ...e5 or ...c5, often with a kingside attack.",
        ["Orthodox Variation", "Sämisch Variation", "Fianchetto Variation", "Four Pawns Attack", "Petrosian Variation"]),
    "Grünfeld Defense": ("Black", "Expert", "Black allows a white pawn centre on purpose and then pounds it with pieces and ...c5.",
        ["Exchange Variation", "Russian Variation"]),
    "Benoni Defense": ("Black", "Advanced", "Black accepts less space for a queenside pawn majority and active pieces.", ["Modern Variation"]),
    "Benko Gambit": ("Black", "Advanced", "A queenside pawn for lasting pressure along the a- and b-files.", []),
    "Dutch Defense": ("Black", "Advanced", "...f5 fights for e4 and aims at a kingside attack, loosening Black's own king.",
        ["Leningrad Variation", "Classical Variation", "Stonewall Variation"]),
    "London System": ("White", "Beginner", "The same solid setup against almost anything: bishop to f4, pawns on d4, e3 and c3.", []),
    "Catalan Opening": ("White", "Expert", "A Queen's Gambit with a fianchettoed bishop that presses down the long diagonal.", []),
    "Trompowsky Attack": ("White", "Intermediate", "An early bishop to g5 takes the game out of the main Indian lines.", []),
    "English Opening": ("White", "Intermediate", "White controls d5 from the side with c4 and often transposes into other openings.",
        ["Symmetrical Variation", "King's English Variation", "Anglo-Indian Defense"]),
    "Réti Opening": ("White", "Advanced", "Knight first and pawns later: White watches the centre before committing.", []),
    "Bird Opening": ("White", "Advanced", "1.f4: a Dutch Defence with an extra move.", []),
}
PER_FAMILY = 14

# openings the source files under another family name
EXTRA = [("London System", "Queen's Pawn Game: London System"), ("London System", "Queen's Pawn Game: Accelerated London System")]


def main():
    lines = {}
    for part in "abcde":
        r = requests.get(SRC.format(part), timeout=60)
        r.raise_for_status()
        for row in r.content.decode("utf-8").strip().split("\n")[1:]:
            eco, name, pgn = row.split("\t")
            if name not in lines or len(pgn) < len(lines[name][1]):      # the shortest move order that carries the name
                lines[name] = (eco, pgn)
    out, missing = [], []
    for fam, (side, level, idea, variations) in FAMILIES.items():
        family = {"name": fam, "side": side, "level": level, "idea": idea, "lines": []}
        named = [fam] + [f"{fam}: {v}" for v in variations] + [s for f, s in EXTRA if f == fam]
        # then top the family up with its other named variations (no sub-sub-lines), shortest move order first
        more = sorted((n for n in lines if n.startswith(fam + ": ") and "," not in n and n not in named), key=lambda n: (len(lines[n][1]), n))
        for full in named + more[:max(0, PER_FAMILY - len(named))]:
            if full in lines:
                eco, pgn = lines[full]
                family["lines"].append({"n": full, "eco": eco, "pgn": pgn})
            else:
                missing.append(full)
        # every named line of the family, however deep, for the study board's variation tree
        used = {l["n"] for l in family["lines"]}
        prefixes = (fam + ":", fam + ",") + tuple(s for f, s in EXTRA if f == fam) + ((fam + " Accepted", fam + " Declined") if fam == "King's Gambit" else ())
        family["tree"] = [[n, lines[n][0], lines[n][1]] for n in sorted(lines) if (n == fam or n.startswith(prefixes)) and n not in used]
        if family["lines"]:
            out.append(family)
    path = os.path.join(ROOT, "site", "openings.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"source": "lichess-org/chess-openings (CC0)", "families": out}, f, ensure_ascii=False, separators=(",", ":"))
    print(len(out), "families,", sum(len(x["lines"]) for x in out), "lines")
    print("not found in the source (left out):", missing, file=sys.stderr)


if __name__ == "__main__":
    main()
