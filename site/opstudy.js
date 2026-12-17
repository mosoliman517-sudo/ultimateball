/* The study board of the Opening trainer: a big board you can play on and draw on, the book's continuations from any position,
   move history, a live Stockfish reading and a plain explanation of every move and of both sides' plans. Replaces opStudy (openings.js). */
const OPS = { moves: [], ply: 0, sel: null, arrows: [], marks: [], draw: false, from: null, eng: true, lines: null, engFen: "", engT: null, book: true, q: "", speed: 1800 };
/* what each side is after */
const OP_PLANS = {
  "Italian Game": ["Castle, play c3 and d3 or d4, bring the queen's knight round via d2 and f1 to g3, and press f7.", "Mirror the development with ...Bc5 or ...Nf6, keep e5 firm, and hit back with ...d5 when the centre allows."],
  "Ruy Lopez": ["Keep the pressure on e5, build with c3, h3 and d4, then manoeuvre Nbd2-f1-g3 for a slow kingside attack.", "Chase the bishop with ...a6 and ...b5, hold e5 with ...d6, and counter on the queenside with ...c5."],
  "Sicilian Defense": ["Open the centre with d4, use the lead in development and attack, often by castling long and storming the kingside.", "Use the half-open c-file, push ...a6 and ...b5 on the queenside, and break with ...d5 or ...e5."],
  "French Defense": ["Use the space from e5 to attack the king, with pieces pointed at h7 and f4-f5 to follow.", "Undermine the chain at its base with ...c5 and at its head with ...f6, and trade off the bad light-squared bishop."],
  "Caro-Kann Defense": ["Take space, develop quickly and use the extra room to attack before Black finishes.", "Get the light-squared bishop out before ...e6, then strike with ...c5. The endgames are usually good for Black."],
  "Scandinavian Defense": ["Gain time by hitting the recaptured piece, then take the centre with d4.", "Put the queen somewhere safe, develop the bishop to f5 or g4, play ...c6 and ...e6 and castle."],
  "Pirc Defense": ["Hold the big centre and attack with Be3, Qd2 and a pawn storm, or push e5.", "Let the g7 bishop work and break with ...e5 or ...c5."],
  "Modern Defense": ["Occupy the centre, develop naturally and do not overextend.", "Fianchetto, then chip at d4 with ...d6, ...c5 or ...e5."],
  "Alekhine Defense": ["Chase the knight for space, then keep that space supported.", "Provoke the pawns forward and attack them with ...d6, ...c5 and pressure on d4."],
  "Petrov's Defense": ["Use the small lead in development and the open e-file.", "Copy sensibly, not blindly: trade pieces, castle and reach a balanced middlegame."],
  "Philidor Defense": ["Use the extra space, keep d4 and aim at f7.", "Stay compact behind e5 and d6, finish developing, then look for ...c6 and ...d5 or ...exd4."],
  "Scotch Game": ["Open the centre early, keep the initiative and use the freer pieces.", "Trade in the centre, develop with tempo against d4 and play ...d5."],
  "Vienna Game": ["Keep f4 ready and build a kingside attack.", "Hit the centre at once with ...d5 or develop solidly with ...Nc6 and ...Bc5."],
  "King's Gambit": ["Recover the f4 pawn or ignore it and attack down the f-file with a big centre.", "Return the pawn with ...d5 or hold it with ...g5, and do not fall behind in development."],
  "Four Knights Game": ["Pin with Bb5 or open with d4, then outplay in a calm position.", "Develop symmetrically, then break the symmetry with ...Bb4, ...Nd4 or ...d5."],
  "Queen's Gambit": ["Win back the c-pawn, own the centre and push for e4 or a queenside minority attack.", "Either hold d5 with ...e6 or ...c6, or take on c4 and use the time to free the pieces."],
  "Queen's Gambit Declined": ["Play Bg5, e3 and Rc1; attack on the queenside with b4-b5 or in the centre with e4.", "Trade a pair of pieces to get room, then free the position with ...c5 or ...e5."],
  "Queen's Gambit Accepted": ["Take back on c4 with the bishop, castle and push e4.", "Do not cling to the pawn: develop, strike with ...c5 and get the bishop to b7."],
  "Slav Defense": ["Stop Black holding the c4 pawn with a4, then build the centre with e3 or e4.", "Develop the light-squared bishop to f5 or g4 before ...e6."],
  "Semi-Slav Defense": ["Push e4, often after Bg5 or e3 and Bd3.", "Take on c4, expand with ...b5 and free the game with ...c5."],
  "Nimzo-Indian Defense": ["Keep the bishop pair and use it once the position opens; build with e4 if you can.", "Double White's c-pawns, blockade them, and control e4."],
  "Queen's Indian Defense": ["Fight for e4 with Nc3, Qc2 or a fianchetto.", "Keep the grip on e4 with ...Bb7 and ...Ne4, then break with ...c5 or ...d5."],
  "Bogo-Indian Defense": ["Block the check, keep the space and the slightly easier game.", "Trade the bishop, then put pawns on dark squares with ...d6 and ...e5."],
  "King's Indian Defense": ["Expand on the queenside with c5 while holding the centre.", "Close the centre with ...e5, then throw the f, g and h pawns at White's king."],
  "Grünfeld Defense": ["Build e4 and d4 and make the centre pawns roll.", "Pressure d4 with ...Bg7, ...c5 and ...Nc6, and aim for a queenside majority."],
  "Benoni Defense": ["Use the extra central space and break with e5.", "Play ...a6 and ...b5, use the g7 bishop and the half-open e-file."],
  "Benko Gambit": ["Keep the extra pawn, consolidate and push e4.", "Pressure the a- and b-files with rooks and the g7 bishop for the whole game."],
  "Dutch Defense": ["Fianchetto on g2 and use the loosened squares around e6.", "Control e4 and build up toward White's king."],
  "London System": ["Set up Bf4, e3, c3, Nbd2 and Bd3, then jump to e5 and attack.", "Challenge early with ...c5 and ...Qb6, or trade the f4 bishop with ...Bd6."],
  "Catalan Opening": ["Let the g2 bishop press b7 and d5, and win back c4 at leisure.", "Either keep the c4 pawn for a while or return it for ...c5 and free development."],
  "Trompowsky Attack": ["Double Black's f-pawns or take the centre with a lead in comfort.", "Answer with ...Ne4 or ...c5 and use the bishop pair."],
  "English Opening": ["Control d5, fianchetto on g2 and push on the queenside.", "Take the centre with ...e5 or ...d5, or mirror with ...c5."],
  "Réti Opening": ["Pressure the centre from the flanks and strike with c4 or d4 when ready.", "Take the centre calmly and support it with ...c6 or ...e6."],
  "Bird Opening": ["Control e5 and attack on the kingside.", "Challenge with ...d5 and ...g6, or gambit with ...e5."],
};
/* why the key moves are played, by the moves so far */
const OP_NOTES = {
  "e4": "White takes the centre and opens lines for the queen and the king's bishop.", "d4": "White takes the centre with a pawn the queen already protects.", "c4": "A flank grip on d5.", "Nf3": "Flexible: controls d4 and e5 and keeps every pawn setup open.", "f4": "Grabs e5 from the side, at the cost of loosening the king.",
  "e4 e5": "Black claims an equal share of the centre.", "e4 c5": "Black stops d4 from being free: taking it will cost White a central pawn for a wing pawn.", "e4 e6": "Prepares ...d5. The price is that the c8 bishop is shut in for now.", "e4 c6": "Also prepares ...d5, keeping the c8 bishop free.", "e4 d5": "Attacks e4 immediately.", "e4 d6": "Waits, preparing ...Nf6 and a fianchetto.", "e4 Nf6": "Asks White to push, hoping to attack the advanced pawns later.", "e4 g6": "Fianchetto first, centre later.",
  "e4 e5 Nf3": "Develops and attacks e5, so Black must answer.", "e4 e5 Nf3 Nc6": "Defends e5 while developing.", "e4 e5 Nf3 Nc6 Bc4": "The Italian bishop looks straight at f7, Black's weakest square.", "e4 e5 Nf3 Nc6 Bc4 Bc5": "Black copies: the bishop eyes f2.", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3": "Prepares d4 to build a two-pawn centre.", "e4 e5 Nf3 Nc6 Bc4 Nf6": "The Two Knights: Black counter-attacks e4 and allows Ng5.", "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5": "Two pieces hit f7. Black cannot defend it by ordinary means.", "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5": "The only good answer: block the bishop's diagonal.",
  "e4 e5 Nf3 Nc6 Bb5": "Attacks the defender of e5. The threat is long-term, not immediate.", "e4 e5 Nf3 Nc6 Bb5 a6": "Asks the bishop to decide. Black is not losing e5: after Bxc6 and Nxe5 there is ...Qd4.", "e4 e5 Nf3 Nc6 Bb5 a6 Ba4": "Keeps the pin in reserve.", "e4 e5 Nf3 Nc6 Bb5 Nf6": "The Berlin: hit e4 and head for a solid, often queenless, game.",
  "e4 e5 Nf3 Nc6 d4": "The Scotch: open the centre before Black is settled.",
  "e4 c5 Nf3": "Prepares d4.", "e4 c5 Nf3 d6": "Controls e5 and prepares ...Nf6 without being chased.", "e4 c5 Nf3 Nc6": "Develops and watches d4 and e5.", "e4 c5 Nf3 e6": "Keeps options: ...d5 later, and the dark bishop comes out.", "e4 c5 Nf3 d6 d4": "Opens the position for White's pieces.", "e4 c5 Nf3 d6 d4 cxd4": "The point of ...c5: a wing pawn for a central one.", "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6": "Develops with a hit on e4, forcing Nc3.", "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6": "The Najdorf move: takes b5 away from White's pieces and prepares ...e5 and ...b5.", "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6": "The Dragon: the bishop goes to g7 to rake the long diagonal.", "e4 c5 c3": "The Alapin: prepares d4 so a pawn can recapture.", "e4 c5 Nc3": "The Closed Sicilian: no early d4; build up on the kingside.",
  "e4 e6 d4 d5": "The French tension. White must decide: push, exchange or defend e4.", "e4 e6 d4 d5 e5": "Gains space and locks in the c8 bishop.", "e4 e6 d4 d5 e5 c5": "Attacks the base of the pawn chain.", "e4 e6 d4 d5 Nc3": "Defends e4 and keeps the tension.", "e4 e6 d4 d5 Nc3 Bb4": "The Winawer: pins the knight so e4 is under pressure again.", "e4 e6 d4 d5 Nd2": "The Tarrasch: protects e4 without allowing the pin.",
  "e4 c6 d4 d5": "Black gets ...d5 in with full support.", "e4 c6 d4 d5 e5 Bf5": "The bishop leaves before ...e6 shuts the door. This is the Caro-Kann's whole idea.", "e4 c6 d4 d5 Nc3 dxe4": "Releases the tension to develop freely.",
  "e4 d5 exd5 Qxd5": "Takes back at once; the queen will be chased by Nc3.", "e4 d5 exd5 Qxd5 Nc3": "Develops with tempo.",
  "d4 d5 c4": "The Queen's Gambit: offers a wing pawn to remove Black's central one.", "d4 d5 c4 e6": "Declines: holds d5 with a pawn.", "d4 d5 c4 c6": "The Slav: holds d5 and keeps the c8 bishop free.", "d4 d5 c4 dxc4": "Accepts. Black will usually give the pawn back.", "d4 d5 c4 e6 Nc3 Nf6 Bg5": "Pins the knight that defends d5.",
  "d4 Nf6": "Stops e4 and keeps the central pawns flexible.", "d4 Nf6 c4 e6": "Allows the Nimzo or Queen's Indian, or a return to the Queen's Gambit.", "d4 Nf6 c4 e6 Nc3 Bb4": "The Nimzo-Indian: pin the knight that wants to play e4.", "d4 Nf6 c4 e6 Nf3 b6": "The Queen's Indian: control e4 from b7.", "d4 Nf6 c4 g6": "Heads for the King's Indian or Grünfeld.", "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6": "The King's Indian: let White have the centre, then attack it.", "d4 Nf6 c4 g6 Nc3 d5": "The Grünfeld: challenge the centre at once.", "d4 Nf6 c4 c5 d5": "Gains space; Black gets the Benoni structure.", "d4 Nf6 c4 c5 d5 b5": "The Benko: give a pawn for open lines on the queenside.", "d4 Nf6 Bg5": "The Trompowsky: threaten to double the pawns before Black has chosen a setup.", "d4 Nf6 Bf4": "The London bishop gets out before e3 closes it in.", "d4 d5 Bf4": "The London: develop the bishop first, then e3.", "d4 f5": "The Dutch: fight for e4 with a wing pawn.",
};
Object.assign(OP_NOTES, {
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O": "White castles and allows ...Nxe4. The pawn is only borrowed: d4 and Re1 win the time back.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7": "The Closed Ruy Lopez: Black defends e5 and prepares ...b5 and ...O-O.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1": "Guards e4 so that ...b5 and ...d6 can come without worry.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3": "Prepares d4 and gives the bishop a retreat on c2.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4": "White gave up a flank pawn for Black's centre pawn and has the more active pieces.",
  "e4 e5 f4": "The King's Gambit: White offers the f-pawn to pull Black's e-pawn away and take the whole centre.",
  "e4 e5 f4 exf4": "Black accepts. White gets the centre and the open f-file, Black gets a pawn and a weaker white king.",
  "e4 e5 Nf3 Nf6": "The Petrov: Black counter-attacks e4 instead of defending e5.",
  "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4": "Black first kicks the knight away, then takes e4. The pawn is regained, so material is level.",
  "e4 c5 Nf3 Nc6 Bb5": "The Rossolimo: trade the bishop for the knight, double Black's pawns and avoid the main Open Sicilian theory.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5": "Pins the knight that guards e4 and prepares Qd2 and O-O-O.",
  "e4 e6 d4 d5 e5 c5 c3": "Backs up d4, the base of the pawn chain.",
  "e4 e6 d4 d5 exd5 exd5": "The Exchange French: a symmetrical, calm position. Black's c8 bishop is no longer shut in.",
  "e4 c6 d4 d5 exd5 cxd5 c4": "The Panov Attack: hit d5 at once and play for an open, active game.",
  "e4 d6 d4 Nf6 Nc3 g6": "The Pirc: White has the centre. Black plans ...Bg7 and ...O-O, then strikes at it.",
  "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7": "Black unpins the knight and keeps the solid structure.",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4": "The main Slav: Black takes c4 and will hold it with ...b5 or give it back.",
  "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4": "White regains the pawn and is ahead in development.",
  "d4 d5 Bf4 Nf6 e3": "The bishop is already outside the pawn chain, so e3 does not lock it in.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O": "Black castles first and lets White build, then hits the centre with ...e5 or ...c5.",
  "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7": "The Grünfeld exchange: White gets a big centre and Black attacks it straight away.",
  "d4 Nf6 c4 e6 Nc3 Bb4 e3": "The Rubinstein: solid. White finishes developing before deciding about the bishop pair.",
  "d4 Nf6 c4 e6 Nc3 Bb4 Qc2": "The Classical: the queen protects c3, so White can recapture there with the queen and keep the pawns intact.",
  "Nf3 d5 g3": "The Réti: fianchetto and aim at d5 from a distance.",
  "c4 e5": "The English: Black takes the centre. It is like a Sicilian with colours reversed.",
});
const OPS_CENTRE = ["d4", "e4", "d5", "e5"];
const OPS_NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const opsAt = (n) => opAt(OPS.moves, n);
/* every named line, as a tree of positions, built once */
let opsTree = null;
function opsBook() {
  if (opsTree) return opsTree; opsTree = { kids: new Map(), here: null, n: 0 };
  const all = []; opFams().forEach((f) => { f.lines.forEach((l) => all.push([l.n, l.eco, l.pgn])); (f.tree || []).forEach((l) => all.push(l)); });
  for (const [n, eco, pgn] of all) {
    let node = opsTree;
    for (const san of opMoves(pgn)) { node.n++; const key = san.replace(/[+#]/g, ""); if (!node.kids.has(key)) node.kids.set(key, { kids: new Map(), here: null, n: 0, san }); node = node.kids.get(key); }
    node.n++; if (!node.here) node.here = { n, eco };
  }
  return opsTree;
}
function opsNode(moves) { let node = opsBook(); for (const san of moves) { node = node.kids.get(san.replace(/[+#]/g, "")); if (!node) return null; } return node; }
function opsNameAt(ply) { for (let p = ply; p > 0; p--) { const nd = opsNode(OPS.moves.slice(0, p)); if (nd && nd.here) return nd.here; } return opNameAt(OPS.moves, ply); }
/* the nearest names further down a branch */
function opsBelow(node) { let q = [node]; while (q.length) { const x = q.shift(); if (x.here) return x.here; q.push(...[...x.kids.values()].sort((a, b) => b.n - a.n)); } return null; }
/* what a move does, read off the board itself */
function opsDescribe(ply) {
  if (!ply) return "";
  const before = opsAt(ply - 1).c, after = opsAt(ply), m = after.last, c = after.c, who = m.color === "w" ? "White" : "Black", out = [];
  if (m.flags.includes("k") || m.flags.includes("q")) out.push(`${who} castles ${m.flags.includes("k") ? "short" : "long"}: the king gets safe and a rook joins the game.`);
  else {
    const home = m.from[1] === (m.color === "w" ? "1" : "8");
    out.push(`${who} ${m.captured ? `takes the ${OPS_NAME[m.captured]} on ${m.to} with the ${OPS_NAME[m.piece]}` : (m.piece === "n" || m.piece === "b") && home ? `develops the ${OPS_NAME[m.piece]} to ${m.to}` : `moves the ${OPS_NAME[m.piece]} to ${m.to}`}.`);
  }
  const parts = c.fen().split(" "); parts[1] = m.color; parts[3] = "-"; const probe = new Chess(); 
  if (probe.load(parts.join(" "))) {
    const mine = probe.moves({ square: m.to, verbose: true });
    const hits = [...new Set(mine.filter((x) => x.captured && x.captured !== "k").map((x) => `the ${OPS_NAME[x.captured]} on ${x.to}`))];
    if (hits.length) out.push(`It now attacks ${hits.slice(0, 3).join(" and ")}.`);
  }
  if (OPS_CENTRE.includes(m.to) && m.piece === "p") out.push("The pawn occupies the centre.");
  if (c.in_check()) out.push("Check.");
  if (m.piece === "p" && m.from[0] === "f" && before.fen().split(" ")[2].includes(m.color === "w" ? "K" : "k")) out.push("Moving the f-pawn loosens the king's own cover.");
  return out.join(" ");
}

/* arrows: yours, the book's next moves, and the engine's choice */
const opsXY = (sq) => { const f = "abcdefgh".indexOf(sq[0]), r = +sq[1] - 1; return OPL.flip ? [7 - f + 0.5, r + 0.5] : [f + 0.5, 7 - r + 0.5]; };
function opsArrow(a, b, color, w, op) {
  const [x1, y1] = opsXY(a), [x2, y2] = opsXY(b), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = 0.42, bx = x2 - ux * h, by = y2 - uy * h;
  return `<g opacity="${op}" fill="${color}" stroke="${color}"><line x1="${x1 + ux * 0.25}" y1="${y1 + uy * 0.25}" x2="${bx}" y2="${by}" stroke-width="${w}" stroke-linecap="round"/><path stroke="none" d="M${x2} ${y2}L${bx - uy * w * 1.5} ${by + ux * w * 1.5}L${bx + uy * w * 1.5} ${by - ux * w * 1.5}Z"/></g>`;
}
function opsKids() { const nd = opsNode(OPS.moves.slice(0, OPS.ply)); return nd ? [...nd.kids.values()].sort((a, b) => b.n - a.n) : []; }
function opsOverlay() {
  const c = opsAt(OPS.ply).c; let svg = "";
  if (OPS.book) opsKids().slice(0, 4).forEach((k, i) => { const m = new Chess(c.fen()).move(k.san, { sloppy: true }); if (m) svg += opsArrow(m.from, m.to, "#1fa968", i ? 0.12 : 0.18, i ? 0.45 : 0.8); });
  if (OPS.eng && OPS.lines && OPS.engFen === c.fen() && OPS.lines[0]) { const u = OPS.lines[0].pv[0]; svg += opsArrow(u.slice(0, 2), u.slice(2, 4), "#2f7fe0", 0.11, 0.8); }
  OPS.arrows.forEach(([a, b]) => { svg += opsArrow(a, b, "#f5a524", 0.17, 0.92); });
  OPS.marks.forEach((sq) => { const [x, y] = opsXY(sq); svg += `<circle cx="${x}" cy="${y}" r="0.44" fill="none" stroke="#f5a524" stroke-width="0.09"/>`; });
  return `<svg class="opsvg" viewBox="0 0 8 8" aria-hidden="true">${svg}</svg>`;
}
function opsMarkUser(a, b) {
  if (a === b) { OPS.marks = OPS.marks.includes(a) ? OPS.marks.filter((x) => x !== a) : [...OPS.marks, a]; return; }
  const k = a + b; OPS.arrows = OPS.arrows.some((x) => x.join("") === k) ? OPS.arrows.filter((x) => x.join("") !== k) : [...OPS.arrows, [a, b]];
}
const opsClear = () => { OPS.arrows = []; OPS.marks = []; OPS.from = null; OPS.sel = null; };

/* the study board's own Stockfish: it always works on the latest position asked for, three best lines */
const OpsEngine = {
  w: null, ready: null, busy: null, want: null, out: [],
  boot() {
    if (this.ready) return this.ready;
    this.ready = new Promise((res) => {
      const start = (modern) => {
        const fail = () => { if (modern) { try { this.w && this.w.terminate(); } catch (e) { /* gone */ } return start(false); } res(false); };
        try { this.w = modern && location.protocol !== "file:" ? new Worker(SF17) : new Worker(URL.createObjectURL(new Blob([`importScripts("${SF10}");`], { type: "text/javascript" }))); } catch (e) { return fail(); }
        const to = setTimeout(fail, 20000);
        this.w.onerror = () => { clearTimeout(to); fail(); };
        this.w.onmessage = (e) => { const t = String(e.data); if (t === "uciok") { clearTimeout(to); this.w.postMessage("setoption name MultiPV value 3"); res(true); } else this.line(t); };
        this.w.postMessage("uci");
      };
      start(true);
    });
    return this.ready;
  },
  line(t) {
    if (!this.busy) return;
    const pv = t.startsWith("info") && t.match(/ pv (.+)$/), sc = t.match(/score (cp|mate) (-?\d+)/);
    if (pv && sc && !/ (lower|upper)bound/.test(t)) {
      const sign = this.busy.split(" ")[1] === "w" ? 1 : -1, v = sign * +sc[2], mate = sc[1] === "mate" ? v : null;
      this.out[+((t.match(/multipv (\d+)/) || [0, 1])[1]) - 1] = { mate, cp: mate != null ? (mate > 0 ? 1e5 : -1e5) : v, depth: +((t.match(/ depth (\d+)/) || [0, 0])[1]), pv: pv[1].trim().split(" ") };
      if (!this.want) { OPS.engFen = this.busy; OPS.lines = this.out.filter(Boolean); if (OPS.engFen === opsAt(OPS.ply).c.fen() && $(".opstudy")) opsPaintLive(); }
    } else if (t.startsWith("bestmove")) {
      if (!this.want && !this.out.length) { OPS.engFen = this.busy; OPS.lines = []; if ($(".opstudy")) opsPaintLive(); }
      this.busy = null; this.go();
    }
  },
  go() { if (this.busy || !this.want) return; this.busy = this.want; this.want = null; this.out = []; this.w.postMessage("position fen " + this.busy); this.w.postMessage("go depth 18 movetime 2500"); },
  ask(fen) {
    this.boot().then((ok) => {
      if (!ok) { const el = $("#opsEng"); if (el) el.innerHTML = `<p class="fine">The engine could not load here.</p>`; return; }
      this.want = fen; if (this.busy) this.w.postMessage("stop"); else this.go();
    });
  },
};
function opsEngine() {
  clearTimeout(OPS.engT); const fen = opsAt(OPS.ply).c.fen(); if (!OPS.eng || OPS.engFen === fen) return;
  OPS.engT = setTimeout(() => OpsEngine.ask(fen), 250);
}
/* White's winning chance from a score in centipawns, for the bar */
const opsWin = (l) => (l.mate != null ? (l.mate > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, l.cp)))) - 1));
function opsSan(fen, pv, n) { const c = new Chess(fen), out = []; for (const u of pv.slice(0, n)) { const no = c.fen().split(" ")[5], t = c.turn(), m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || "q" }); if (!m) break; out.push((t === "w" ? no + "." : out.length ? "" : no + "...") + m.san); } return out.join(" "); }
function opsEngHTML() {
  const fen = opsAt(OPS.ply).c.fen();
  if (!OPS.eng) return `<p class="fine">Engine off.</p>`;
  if (OPS.engFen !== fen || !OPS.lines) return `<p class="fine">Stockfish is thinking…</p>`;
  if (!OPS.lines.length) return `<p class="fine">The game is over in this position.</p>`;
  const sc = (l) => (l.mate != null ? `#${l.mate}` : (l.cp > 0 ? "+" : "") + (l.cp / 100).toFixed(2));
  const top = OPS.lines[0], v = top.mate != null ? (top.mate > 0 ? 10 : -10) : top.cp / 100;
  const word = Math.abs(v) < 0.35 ? "Level" : `${v > 0 ? "White" : "Black"} is ${Math.abs(v) < 0.9 ? "slightly better" : Math.abs(v) < 2 ? "clearly better" : "winning"}`;
  return `<div class="opsbar" role="img" aria-label="Engine: ${word}"><i style="width:${opsWin(top)}%"></i></div><p class="opsword"><b>${sc(top)}</b> ${word} <span class="fine">depth ${top.depth}</span></p>` +
    OPS.lines.map((l) => `<button type="button" class="opsline" data-op="eng" data-v="${l.pv[0]}"><b>${sc(l)}</b><span>${esc(opsSan(fen, l.pv, 7))}</span></button>`).join("");
}
function opsPaintLive() { const b = $("#opsBoard"); if (!b) return; b.querySelector("svg.opsvg").outerHTML = opsOverlay(); const e = $("#opsEng"); if (e) e.innerHTML = opsEngHTML(); }

function opsBoardHTML() {
  const at = opsAt(OPS.ply), tgts = OPS.sel ? at.c.moves({ square: OPS.sel, verbose: true }).map((m) => m.to) : [];
  return opBoard(at.c, at.last, { flip: OPL.flip, tap: true, sel: OPS.sel || OPS.from, tgts }) + opsOverlay();
}
function opsLinesHTML() {
  const f = OPL.fam, all = f.lines.map((x) => [x.n, x.eco, x.pgn]).concat(f.tree || []), q = qnorm(OPS.q);
  const hit = all.filter(([n]) => !q || qnorm(n).includes(q));
  return hit.slice(0, 80).map(([n, eco, pgn]) => `<button type="button" class="opsline" data-op="load" data-v="${esc(pgn)}"><b>${eco}</b><span>${esc(opSub(f, { n }))}<small>${esc(pgn)}</small></span></button>`).join("") + (hit.length > 80 ? `<p class="fine">${hit.length - 80} more. Type to narrow the list.</p>` : hit.length ? "" : `<p class="fine">No line by that name.</p>`);
}
opStudy = function () {
  const f = OPL.fam, at = opsAt(OPS.ply), here = opsNameAt(OPS.ply), kids = opsKids(), plans = OP_PLANS[f.name];
  const path = OPS.moves.slice(0, OPS.ply).map((m) => m.replace(/[+#]/g, "")).join(" "), note = OP_NOTES[path], inBook = !!opsNode(OPS.moves.slice(0, OPS.ply));
  const hist = OPS.moves.map((m, i) => `${i % 2 === 0 ? `<small>${i / 2 + 1}.</small>` : ""}<button type="button" class="opmv${i + 1 === OPS.ply ? " on" : ""}${opsNode(OPS.moves.slice(0, i + 1)) ? "" : " off"}" data-op="ply" data-v="${i + 1}">${esc(m)}</button>`).join("");
  const next = kids.length ? kids.slice(0, 10).map((k) => { const nm = opsBelow(k); return `<button type="button" class="opsline" data-op="book" data-v="${esc(k.san)}"><b>${esc(k.san)}</b><span>${nm ? esc(nm.n) : ""}<small>${k.n} named ${k.n > 1 ? "lines" : "line"}</small></span></button>`; }).join("")
    : `<p class="fine">The named lines end here. Play on yourself, or tap an engine move to continue.</p>`;
  const btn = (op, label, aria, on) => `<button type="button" data-op="${op}" aria-label="${aria}"${on != null ? ` aria-pressed="${on}"` : ""}>${label}</button>`;
  opShell(esc(f.name), `<div class="opstudy">
    <div class="opsleft">
      <div class="opname" aria-live="polite">${here ? `<b>${esc(here.n)}</b> <span class="fine">ECO ${here.eco}</span>` : `<span class="fine">Starting position</span>`}</div>
      <div id="opsBoard" class="opsboard">${opsBoardHTML()}</div>
      <div class="opctl">${btn("first", "⏮", "Back to the start")}${btn("prev", "◀", "Previous move")}${btn("play", OPL.timer ? "❚❚" : "▶", "Play the whole line")}${btn("next", "▶▏", "Next move")}${btn("last", "⏭", "To the end")}${btn("flip", "⇅", "Flip the board")}</div>
      <div class="opctl opstools">${btn("draw", "✎ Draw", "Draw arrows by tapping two squares", OPS.draw)}${btn("clear", "Clear arrows", "Clear arrows")}${btn("bookar", "Book arrows", "Show the book's moves as arrows", OPS.book)}${btn("engine", "Engine", "Turn the engine on or off", OPS.eng)}</div>
      <p class="fine">Move any piece to explore. Right-drag draws an arrow, right-click circles a square. Green: book moves. Blue: engine.</p>
      <div class="opmoves">${hist || `<span class="fine">No moves yet.</span>`}</div>
    </div>
    <div class="opsright">
      <section><div class="label">This move</div><p class="sub">${OPS.ply ? `${note ? `<b>${esc(note)}</b> ` : ""}${esc(opsDescribe(OPS.ply))}${inBook ? "" : " <em>This is your own move: no named line goes this way.</em>"}` : esc(f.idea)}</p></section>
      <section><div class="label">Stockfish</div><div id="opsEng">${opsEngHTML()}</div></section>
      <section><div class="label">${at.c.turn() === "w" ? "White" : "Black"} to move: book continuations</div>${next}</section>
      ${plans ? `<section><div class="label">The plans in the ${esc(f.name)}</div><p class="sub"><b>White:</b> ${esc(plans[0])}</p><p class="sub"><b>Black:</b> ${esc(plans[1])}</p></section>` : ""}
      <section><div class="label">Main lines</div><div class="diffbar oplines">${f.lines.map((x) => `<button type="button" class="chip" data-op="line" data-v="${esc(x.n)}" aria-pressed="${x === OPL.line}">${esc(opSub(f, x))}</button>`).join("")}</div>
        <details${OPS.open ? " open" : ""} id="opsAll"><summary>All ${f.lines.length + (f.tree || []).length} variations</summary><input id="opsQ" type="search" placeholder="Search variations" value="${esc(OPS.q)}" autocomplete="off"><div id="opsList" class="opslist">${opsLinesHTML()}</div></details></section>
      <div class="row opmodes"><button type="button" class="btn" data-op="drill">Play this line yourself</button><button type="button" class="btn ghost" data-op="list">All openings</button></div>
    </div></div>`);
  const d = $("#opsAll"); if (d) d.addEventListener("toggle", () => { OPS.open = d.open; });
  opsEngine();
};
const opOpenBefore = opOpen;
opOpen = function (name, lineName) {
  const f = opFams().find((x) => x.name === name); if (f) { const l = f.lines.find((x) => x.n === lineName) || f.lines[0]; OPS.moves = opMoves(l.pgn); OPS.ply = 0; OPS.q = ""; opsClear(); }
  opOpenBefore(name, lineName);
};
opStep = function (to) {
  const next = Math.max(0, Math.min(OPS.moves.length, to)); if (next !== OPS.ply) { opsClear(); if (next > 0) Snd.tick(); }
  OPS.ply = next; OPL.ply = next; opStudy();
};
opPlay = function () {
  if (OPL.timer) { opStop(); return opStudy(); }
  if (OPS.ply >= OPS.moves.length) OPS.ply = 0;
  OPL.timer = setInterval(() => { if (!$(".opstudy")) return opStop(); if (OPS.ply + 1 >= OPS.moves.length) opStop(); opStep(OPS.ply + 1); }, OPS.speed);
  opStep(OPS.ply + 1);
};
/* play a move from here: it follows the line if it is the next one, otherwise the history branches */
function opsMove(san) {
  const m = opsAt(OPS.ply).c.move(san, { sloppy: true }); if (!m) return;
  if (!OPS.moves[OPS.ply] || OPS.moves[OPS.ply].replace(/[+#]/g, "") !== m.san.replace(/[+#]/g, "")) OPS.moves = OPS.moves.slice(0, OPS.ply).concat(m.san);
  opStop(); opsClear(); Snd.tick(); OPS.ply++; opStudy();
}
const opTapBefore = opTap;
opTap = function (sq) {
  if (OPL.drill) return opTapBefore(sq);
  if (OPS.draw) { if (!OPS.from) { OPS.from = sq; } else { opsMarkUser(OPS.from, sq); OPS.from = null; } $("#opsBoard").innerHTML = opsBoardHTML(); return; }
  const at = opsAt(OPS.ply), pc = at.c.get(sq);
  if (OPS.sel) { const m = at.c.moves({ square: OPS.sel, verbose: true }).find((x) => x.to === sq); if (m) return opsMove(m.san); }
  OPS.sel = pc && pc.color === at.c.turn() && OPS.sel !== sq ? sq : null; $("#opsBoard").innerHTML = opsBoardHTML();
};
document.addEventListener("click", (e) => {
  const t = e.target.closest && e.target.closest(".opstudy [data-op]"); if (!t) return; const a = t.dataset.op, v = t.dataset.v;
  if (a === "book") opsMove(v);
  else if (a === "eng") { const m = opsAt(OPS.ply).c.move({ from: v.slice(0, 2), to: v.slice(2, 4), promotion: v[4] || "q" }); if (m) opsMove(m.san); }
  else if (a === "load") { const keep = OPS.ply, mv = opMoves(v); let same = 0; while (same < keep && mv[same] === OPS.moves[same]) same++; OPS.moves = mv; opStop(); opsClear(); OPS.ply = Math.min(same, mv.length); opStudy(); $("#opsBoard").scrollIntoView({ block: "nearest" }); }
  else if (a === "draw") { OPS.draw = !OPS.draw; OPS.from = OPS.sel = null; opStudy(); }
  else if (a === "clear") { opsClear(); opStudy(); }
  else if (a === "bookar") { OPS.book = !OPS.book; opStudy(); }
  else if (a === "engine") { OPS.eng = !OPS.eng; OPS.engFen = ""; opStudy(); }
});
document.addEventListener("input", (e) => { if (e.target.id === "opsQ") { OPS.q = e.target.value; const l = $("#opsList"); if (l) l.innerHTML = opsLinesHTML(); } });
/* right-drag draws an arrow, right-click circles a square */
let opsDown = null;
document.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest(".opsboard")) e.preventDefault(); });
document.addEventListener("pointerdown", (e) => { const s = e.button === 2 && e.target.closest && e.target.closest(".opsboard [data-opsq]"); opsDown = s ? s.dataset.opsq : null; });
document.addEventListener("pointerup", (e) => {
  if (e.button !== 2 || !opsDown) return; const el = document.elementFromPoint(e.clientX, e.clientY), s = el && el.closest && el.closest(".opsboard [data-opsq]");
  if (s) { opsMarkUser(opsDown, s.dataset.opsq); $("#opsBoard").innerHTML = opsBoardHTML(); } opsDown = null;
});
