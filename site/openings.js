/* Opening trainer: learn an opening move by move on a board, play the moves yourself, or name it from the position.
   Lines, names and ECO codes are lichess-org/chess-openings (CC0), built by pipelines/openings_trainer.py. */
const OPL = { fam: null, line: null, ply: 0, flip: false, timer: null, level: "All", side: "All", drill: null, sel: null };
const OP_LEVELS = ["All", "Beginner", "Intermediate", "Advanced", "Expert"];
const opFams = () => (window.OPENINGS && window.OPENINGS.families) || [];
const opMoves = (pgn) => pgn.split(/\s+/).filter((t) => t && !/^\d+\.+$/.test(t));
function opAt(moves, n) { const c = new Chess(); let last = null; for (let i = 0; i < n; i++) last = c.move(moves[i], { sloppy: true }); return { c, last }; }
const opKey = (c) => c.fen().split(" ").slice(0, 3).join(" ");
let opIndexCache = null;
function opIndex() {
  if (opIndexCache) return opIndexCache; opIndexCache = new Map();
  opFams().forEach((f) => f.lines.forEach((l) => { const mv = opMoves(l.pgn), k = opKey(opAt(mv, mv.length).c); if (!opIndexCache.has(k)) opIndexCache.set(k, l); }));
  return opIndexCache;
}
/* the name of the position: the deepest named position reached so far, so it sharpens as the moves are played */
function opNameAt(moves, ply) { for (let p = ply; p > 0; p--) { const hit = opIndex().get(opKey(opAt(moves, p).c)); if (hit) return hit; } return null; }
function opStop() { clearInterval(OPL.timer); OPL.timer = null; }

function opBoard(c, last, o = {}) {
  const b = c.board(), order = o.flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]; let h = "";
  order.forEach((r, ri) => order.forEach((f, fi) => {
    const pc = b[r][f], sq = "abcdefgh"[f] + (8 - r);
    h += `<i ${o.tap ? `data-opsq="${sq}" role="button" tabindex="0" aria-label="${sq}${pc ? ` ${pc.color === "w" ? "white" : "black"} ${pc.type}` : ""}"` : ""} class="${(r + f) % 2 ? "d" : "l"}${last && (last.from === sq || last.to === sq) ? " last" : ""}${o.sel === sq ? " sel" : ""}${o.tgts && o.tgts.includes(sq) ? " tgt" : ""}${o.hint === sq ? " sel" : ""}">${pc ? `<b class="pcz pc-${pc.color}${pc.type}"></b>` : ""}${!o.mini && fi === 0 ? `<span class="co r">${8 - r}</span>` : ""}${!o.mini && ri === 7 ? `<span class="co f">${"abcdefgh"[f]}</span>` : ""}</i>`;
  }));
  return `<div class="opb${o.mini ? " mini" : ""}">${h}</div>`;
}

const opShell = (title, body) => { $("#room").innerHTML = `<div class="card opwrap">${gamesBar(title)}${body}</div>`; };
function opList() {
  opStop(); OPL.fam = OPL.line = OPL.drill = null; document.body.classList.add("gameopen");
  const done = prof().opdone || {};
  const fams = opFams().filter((f) => (OPL.level === "All" || f.level === OPL.level) && (OPL.side === "All" || f.side === OPL.side));
  const chips = (list, cur, key) => `<div class="diffbar" role="group" aria-label="${key}">${list.map((x) => `<button type="button" class="chip" data-op="${key}" data-v="${x}" aria-pressed="${x === cur}">${x}</button>`).join("")}</div>`;
  const n = opFams().reduce((s, f) => s + f.lines.length, 0);
  opShell("Opening trainer", `<p class="sub">${opFams().length} openings and ${n} named lines. Pick one to walk through it on the board, play the moves yourself, or test whether you can name them.</p>
    <div class="row opmodes"><button type="button" class="btn" data-op="quiz">Name the opening</button><button type="button" class="btn ghost" data-op="drillrandom">Practise a random line</button></div>
    <div class="label">Level</div>${chips(OP_LEVELS, OPL.level, "level")}<div class="label">Who chooses it</div>${chips(["All", "White", "Black"], OPL.side, "side")}
    <div class="opgrid">${fams.map((f) => { const mv = opMoves(f.lines[0].pgn), at = opAt(mv, mv.length), got = f.lines.filter((l) => done[l.n]).length;
      return `<button type="button" class="opcard" data-op="open" data-v="${esc(f.name)}">${opBoard(at.c, at.last, { mini: true, flip: f.side === "Black" })}<b>${esc(f.name)}</b><span>${f.level} · ${f.side} · ${f.lines.length} ${f.lines.length > 1 ? "lines" : "line"}${got ? ` · ${got} learned` : ""}</span></button>`; }).join("")}</div>
    <p class="fine">Moves and names: Lichess opening data (CC0). Levels are a judgement of how much there is to know, not a rating of the opening.</p>`);
}
const opSub = (f, l) => (l.n === f.name ? "Main line" : l.n.startsWith(f.name + ": ") ? l.n.slice(f.name.length + 2) : l.n);
function opOpen(name, lineName) {
  opStop(); const f = opFams().find((x) => x.name === name); if (!f) return opList();
  OPL.fam = f; OPL.line = f.lines.find((l) => l.n === lineName) || f.lines[0]; OPL.ply = 0; OPL.flip = f.side === "Black"; OPL.drill = null; opStudy();
}
function opStudy() {
  const f = OPL.fam, l = OPL.line, mv = opMoves(l.pgn), at = opAt(mv, OPL.ply), here = opNameAt(mv, OPL.ply);
  const list = mv.map((m, i) => `${i % 2 === 0 ? `<small>${i / 2 + 1}.</small>` : ""}<button type="button" class="opmv${i + 1 === OPL.ply ? " on" : ""}" data-op="ply" data-v="${i + 1}">${esc(m)}</button>`).join("");
  opShell(esc(f.name), `<div class="opcols"><div>
      <div class="opname" aria-live="polite">${here ? `<b>${esc(here.n)}</b> <span class="fine">ECO ${here.eco}</span>` : `<span class="fine">${OPL.ply ? "No named opening yet" : "Starting position"}</span>`}</div>
      ${opBoard(at.c, at.last, { flip: OPL.flip })}
      <div class="opctl"><button type="button" data-op="first" aria-label="Back to the start">⏮</button><button type="button" data-op="prev" aria-label="Previous move">◀</button><button type="button" data-op="play" aria-label="Play the line">${OPL.timer ? "❚❚" : "▶"}</button><button type="button" data-op="next" aria-label="Next move">▶▏</button><button type="button" data-op="last" aria-label="To the end">⏭</button><button type="button" data-op="flip" aria-label="Flip the board">⇅</button></div>
      <div class="opmoves">${list}</div></div>
    <div><div class="label">${f.level} · chosen by ${f.side}</div><p class="sub">${esc(f.idea)}</p>
      <div class="label">Lines</div><div class="diffbar oplines">${f.lines.map((x) => `<button type="button" class="chip" data-op="line" data-v="${esc(x.n)}" aria-pressed="${x === l}">${esc(opSub(f, x))}</button>`).join("")}</div>
      <div class="row opmodes"><button type="button" class="btn" data-op="drill">Play these moves yourself</button><button type="button" class="btn ghost" data-op="list">All openings</button></div></div></div>`);
}
function opStep(to) { const n = opMoves(OPL.line.pgn).length; const next = Math.max(0, Math.min(n, to)); if (next !== OPL.ply && next > 0) Snd.tick(); OPL.ply = next; opStudy(); }
function opPlay() {
  if (OPL.timer) { opStop(); return opStudy(); }
  if (OPL.ply >= opMoves(OPL.line.pgn).length) OPL.ply = 0;
  OPL.timer = setInterval(() => { if (!$(".opwrap") || !OPL.line) return opStop(); opStep(OPL.ply + 1); if (OPL.ply >= opMoves(OPL.line.pgn).length) { opStop(); opStudy(); } }, 900);
  opStudy();
}

/* practise: you play the moves of the side that chooses the opening, the book answers */
function opDrill(f, l) {
  opStop(); OPL.fam = f; OPL.line = l; OPL.sel = null;
  OPL.drill = { ply: 0, me: f.side === "White" ? "w" : "b", miss: 0, wrong: 0, msg: "" }; opDrillPaint(); opDrillReply();
}
function opDrillReply() {
  const d = OPL.drill, l = OPL.line; if (!d) return; const mv = opMoves(l.pgn);
  if (d.ply >= mv.length) return;
  if ((d.ply % 2 ? "b" : "w") !== d.me) setTimeout(() => { if (OPL.drill !== d || !$(".opwrap")) return; d.ply++; Snd.tick(); opDrillPaint(); opDrillReply(); }, 550);
}
function opDrillPaint() {
  const d = OPL.drill, l = OPL.line, f = OPL.fam, mv = opMoves(l.pgn), at = opAt(mv, d.ply), over = d.ply >= mv.length;
  const mine = !over && (d.ply % 2 ? "b" : "w") === d.me;
  const tgts = OPL.sel ? at.c.moves({ square: OPL.sel, verbose: true }).map((m) => m.to) : [];
  const hint = mine && d.miss >= 2 ? opAt(mv, d.ply + 1).last.from : null;
  opShell(esc(l.n), `<div class="opcols"><div>${opBoard(at.c, at.last, { flip: d.me === "b", tap: mine, sel: OPL.sel, tgts, hint })}</div>
    <div><div class="label">You play ${d.me === "w" ? "White" : "Black"} · move ${Math.min(mv.length, d.ply + 1)} of ${mv.length}</div>
    <p class="sub" aria-live="polite">${over ? `<b>Line complete.</b> ${d.wrong ? `${d.wrong} wrong ${d.wrong > 1 ? "tries" : "try"} on the way.` : "No mistakes."}` : d.msg || (mine ? "Your move. Tap a piece, then its square." : "The book is replying…")}</p>
    <p class="fine">${esc(f.idea)}</p>
    <div class="row opmodes">${over ? `<button type="button" class="btn" data-op="drillnext">Next line</button><button type="button" class="btn ghost" data-op="drill">Again</button>` : ""}<button type="button" class="btn ghost" data-op="back">Study this line</button><button type="button" class="btn ghost" data-op="list">All openings</button></div></div></div>`);
}
function opTap(sq) {
  const d = OPL.drill; if (!d) return; const mv = opMoves(OPL.line.pgn), at = opAt(mv, d.ply), pc = at.c.get(sq);
  if (pc && pc.color === d.me) { OPL.sel = OPL.sel === sq ? null : sq; return opDrillPaint(); }
  if (!OPL.sel) return;
  const want = opAt(mv, d.ply + 1).last, ok = want.from === OPL.sel && want.to === sq;
  const legal = at.c.moves({ square: OPL.sel, verbose: true }).some((m) => m.to === sq);
  OPL.sel = null; if (!legal) return opDrillPaint();
  if (!ok) { d.miss++; d.wrong++; Snd.wrong(); d.msg = d.miss >= 2 ? `The book move is <b>${esc(want.san)}</b>. Play it.` : "Legal, but not this line. Try again."; return opDrillPaint(); }
  d.ply++; d.miss = 0; d.msg = ""; Snd.right(); opDrillPaint();
  if (d.ply >= mv.length) { const p = prof(); p.opdone = p.opdone || {}; if (!p.opdone[OPL.line.n]) { p.opdone[OPL.line.n] = 1; saveProf(); addXP(15, "chess"); } return; }
  opDrillReply();
}

/* "Name the opening" is the ordinary buzz-in game (same start screen, players and score) with a board in place of text clues */
const OP_STEP = 1.4;                                                   // seconds per move
const opRound = () => Q.s && Q.s.r && Q.s.r.kind === "opening" && Q.s.moves && curDef().id === "opening";
const opPly = () => Math.min(Q.s.moves.length, 1 + Math.floor(Q.s.elapsed / OP_STEP));
function opClueBoard() {
  const s = Q.s, ply = opPly(), at = opAt(s.moves, ply), shown = s.moves.length * OP_STEP;
  const hints = s.clues.map((c, i) => s.elapsed >= shown + 2 + i * 4 ? `<div class="clue on"><span class="label">${esc(c[0])}</span><b>${esc(c[1])}</b></div>` : `<div class="clue off"><span class="label">${esc(c[0])}</span><b>?</b></div>`).join("");
  return `<div class="opquiz">${opBoard(at.c, at.last, {})}<div class="opmoves">${s.moves.slice(0, ply).map((m, i) => `${i % 2 === 0 ? `<small>${i / 2 + 1}.</small>` : ""}<span>${esc(m)}</span>`).join(" ")}</div></div>${hints}`;
}
const nextRoundBeforeOp = nextRound;
nextRound = function () {
  const out = nextRoundBeforeOp.apply(this, arguments), s = Q.s;
  if (s && s.r && s.r.kind === "opening" && s.r.pgn && curDef().id === "opening" && typeof Chess !== "undefined") {
    s.moves = opMoves(s.r.pgn); s.clues = [["ECO code", s.r.eco], ["Initials", first(s.r.n)]]; s.grace = 2; s.total = s.grace + s.moves.length * OP_STEP + 14; s.ply = 1;
    paintClues(); const w = $("#qWorth"); if (w) w.textContent = worth(); Net.sync();
  } else if (s) s.moves = null;
  return out;
};
const cluesHTMLBeforeOp = cluesHTML;
cluesHTML = function () { return opRound() ? opClueBoard() : cluesHTMLBeforeOp(); };
const tickQuizBeforeOp = tickQuiz;
tickQuiz = function () {
  tickQuizBeforeOp();
  const s = Q.s; if (!s || s.phase !== "run" || s.paused || !opRound()) return;
  const now = `${opPly()}:${Math.floor((s.elapsed - s.moves.length * OP_STEP + 2) / 4)}`;
  if (now !== s.ply) { if (opPly() < s.moves.length) Snd.tick(); s.ply = now; paintClues(); Net.sync(); }
};

document.addEventListener("click", (e) => {
  const sq = e.target.closest && e.target.closest("[data-opsq]"); if (sq) return opTap(sq.dataset.opsq);
  const t = e.target.closest && e.target.closest("[data-op]"); if (!t) return; const a = t.dataset.op, v = t.dataset.v;
  if (a === "level") { OPL.level = v; opList(); } else if (a === "side") { OPL.side = v; opList(); }
  else if (a === "open") opOpen(v); else if (a === "list") opList();
  else if (a === "line") opOpen(OPL.fam.name, v);
  else if (a === "first") { opStop(); opStep(0); } else if (a === "prev") { opStop(); opStep(OPL.ply - 1); } else if (a === "next") { opStop(); opStep(OPL.ply + 1); }
  else if (a === "last") { opStop(); opStep(99); } else if (a === "ply") { opStop(); opStep(Number(v)); } else if (a === "play") opPlay(); else if (a === "flip") { OPL.flip = !OPL.flip; opStudy(); }
  else if (a === "drill") opDrill(OPL.fam, OPL.line); else if (a === "back") { OPL.drill = null; OPL.ply = 0; opStudy(); }
  else if (a === "drillrandom" || a === "drillnext") { const pool = opFams().filter((f) => OPL.level === "All" || f.level === OPL.level).flatMap((f) => f.lines.map((l) => ({ f, l }))), done = prof().opdone || {}, fresh = pool.filter((x) => !done[x.l.n] && x.l !== OPL.line), x = shuffle(fresh.length ? fresh : pool)[0]; if (x) opDrill(x.f, x.l); }
  else if (a === "quiz") openGame("opening");
});
document.addEventListener("keydown", (e) => {
  if (!$(".opwrap")) return;
  if (e.key === "Enter" && e.target.dataset && e.target.dataset.opsq) return opTap(e.target.dataset.opsq);
  if (!OPL.line || OPL.drill) return;
  if (e.key === "ArrowRight") { opStop(); opStep(OPL.ply + 1); } else if (e.key === "ArrowLeft") { opStop(); opStep(OPL.ply - 1); }
});
window.addEventListener("hashchange", opStop);

if (opFams().length) GAMES.chess.splice(1, 0, G("openlab", "Opening trainer", "openlab", { tag: "Walk through real openings on the board, play the moves yourself, then name them from the position.", pool: () => [{ id: "board", n: "Openings" }], min: 1 }));
const openGameBeforeOp = openGame;
openGame = function (id) {
  if (id !== "openlab") return openGameBeforeOp(id);
  S.game = id; stopQuiz(); Net.close(); Q.s = null; H.s = null; document.body.classList.remove("ingame"); OPL.level = "All"; OPL.side = "All";
  opList();
};
