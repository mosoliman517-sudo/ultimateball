/* Two games that are not quizzes, built from the same data for every category that can support them:
   Connections (sort sixteen into four hidden groups) and Put in order (five things, earliest or smallest first).
   An item is only used when the field a group or an order needs is actually in the data. */
const decade = (y) => (y ? `${Math.floor(y / 10) * 10}s` : null);
const many = (v) => (Array.isArray(v) ? v : v ? [v] : []);
/* each attribute: [the group's title, the values an item has]. An item can sit in a puzzle only if it fits exactly one of the four chosen groups. */
const CX = {
  football: { kind: "player", attrs: [["Play for {v}", (x) => many(x.club), (x) => many(x.hist).map((h) => h.club || h)], ["From {v}", (x) => many(x.nat)], ["Born in the {v}", (x) => many(decade(x.born))]] },
  basketball: { kind: "bplayer", attrs: [["{v} (latest team)", (x) => many(x.club), (x) => many(x.hist).map((h) => h.club || h)], ["From {v}", (x) => (x.nat && x.nat !== "United States" ? [x.nat] : [])], ["Born in the {v}", (x) => many(decade(x.born))], ["{v}s", (x) => many(x.pos)]] },
  chess: { kind: "cplayer", attrs: [["From {v}", (x) => many(x.nat)], ["Born in the {v}", (x) => many(decade(x.born))], ["{v}", (x) => (x.champ ? ["World champions"] : [])]] },
  kpop: { kind: "idol", attrs: [["Members of {v}", (x) => many(x.groups)], ["Born in {v}", (x) => many(x.born && String(x.born))]] },
  anime: { kind: "character", attrs: [["Characters from {v}", (x) => many(x.anime)]] },
  geography: { kind: "country", attrs: [["In {v}", (x) => many(x.continent)], ["Speak {v}", (x) => many(x.language)], ["Use the {v}", (x) => many(x.currency)]] },
  history: { kind: "person", attrs: [["From {v}", (x) => many(x.ctry)], ["Born in the {v}", (x) => many(x.born && x.born > 0 ? `${Math.floor((x.born - 1) / 100) + 1}th century` : null)], ["{v}", (x) => many(x.occ)]] },
  food: { kind: "dish", attrs: [["Dishes from {v}", (x) => many(x.origin)], ["Made with {v}", (x) => many(x.made)]] },
};
/* Put in order: [question, value, how to show it, the two ends] */
const ORD = {
  football: [["player", "Put these players in order of birth", (x) => x.born, String, ["born first", "born last"]]],
  basketball: [["bplayer", "Put these players in order of birth", (x) => x.born, String, ["born first", "born last"]], ["bplayer", "Put these players in order of career points", (x) => x.pts, (v) => v.toLocaleString(), ["fewest", "most"]]],
  chess: [["cplayer", "Put these grandmasters in order of birth", (x) => x.born, String, ["born first", "born last"]], ["cplayer", "Put these grandmasters in order of peak rating", (x) => x.peak, String, ["lowest", "highest"]]],
  kpop: [["group", "Which group debuted first?", (x) => x.debut, String, ["debuted first", "debuted last"]], ["song", "Put these songs in order of release", (x) => x.date && Number(x.date.slice(0, 10).replace(/-/g, "")), (v) => `${String(v).slice(0, 4)}-${String(v).slice(4, 6)}`, ["released first", "released last"]]],
  anime: [["anime", "Put these series in order of first airing", (x) => x.year, String, ["aired first", "aired last"]], ["anime", "Put these series in order of episode count", (x) => x.eps, String, ["fewest", "most"]]],
  geography: [["country", "Put these countries in order of population", (x) => x.pop, (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v.toLocaleString()), ["smallest", "largest"]], ["country", "Put these countries in order of area", (x) => x.area, (v) => `${Math.round(v).toLocaleString()} km²`, ["smallest", "largest"]]],
  history: [["event", "Put these events in order", (x) => x.year, (v) => (v < 0 ? `${-v} BC` : String(v)), ["earliest", "latest"]], ["invention", "Put these inventions in order", (x) => x.year, (v) => (v < 0 ? `${-v} BC` : String(v)), ["earliest", "latest"]]],
};
/* the slice of the fame ranking each level draws from */
const BAND = { easy: [0, 0.25], medium: [0.05, 0.55], hard: [0.2, 0.85], elite: [0.45, 1] };
function band(list) {
  const all = list.slice().sort((a, b) => (b.fame || 0) - (a.fame || 0)).slice(0, 1200), pics = all.filter((x) => imgOf(x)), s = pics.length >= 60 ? pics : all;
  const [a, b] = BAND[S.diff] || BAND.medium, out = s.slice(Math.floor(a * s.length), Math.ceil(b * s.length)); return out.length >= 24 ? out : s;
}
function seeded(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mixWith = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function cxBuild(w, r) {
  const cfg = CX[w]; let pool = band(items(w, (x) => x.kind === cfg.kind && x.n));
  if (w === "kpop") pool = items(w, (x) => x.kind === "idol" && x.n);
  const groups = new Map();
  cfg.attrs.forEach(([title, vals], a) => pool.forEach((x) => vals(x).forEach((v) => { const k = a + "|" + v; if (!groups.has(k)) groups.set(k, { a, v: String(v), title: title.replace("{v}", v), list: [] }); groups.get(k).list.push(x); })));
  const cands = [...groups.values()].filter((g) => g.list.length >= 4);
  const has = (x, g) => { const [, vals, past] = cfg.attrs[g.a]; return vals(x).map(String).includes(g.v) || (past ? past(x).map(String).includes(g.v) : false); };
  for (let tries = 0; tries < 80; tries++) {
    const chosen = [], names = new Set(), picks = [];
    const byAttr = cfg.attrs.map((_, a) => mixWith(r, cands.filter((g) => g.a === a)));
    const order = mixWith(r, byAttr.map((_, a) => a));
    for (let k = 0; k < 24 && chosen.length < 4; k++) {
      const list = byAttr[order[k % order.length]], g = list.pop(); if (!g) continue;
      if (chosen.some((c) => c.title === g.title)) continue;
      chosen.push(g);
    }
    if (chosen.length < 4) continue;
    for (const g of chosen) {
      const fit = mixWith(r, g.list.filter((x) => !names.has(x.n) && chosen.every((o) => o === g || !has(x, o)))).slice(0, 4);
      if (fit.length < 4) break; fit.forEach((x) => names.add(x.n)); picks.push({ title: g.title, items: fit });
    }
    if (picks.length === 4) return picks;
  }
  return null;
}
const CXS = { s: null };
function cxStart(w, daily) {
  const date = new Date().toISOString().slice(0, 10), r = daily ? seeded("cx" + w + date) : Math.random;
  const keep = S.diff; if (daily) S.diff = "medium"; const groups = cxBuild(w, r); S.diff = keep;
  if (!groups) { $("#room").innerHTML = `<div class="card">${gamesBar("Connections")}<p class="sub">There is not enough data for a fair puzzle at this level. Try another level.</p></div>`; return; }
  CXS.s = { w, daily: daily ? date : null, groups, tiles: mixWith(r, groups.flatMap((g, i) => g.items.map((x) => ({ x, g: i })))), sel: new Set(), found: [], lives: 4, msg: "", over: false };
  document.body.classList.add("ingame"); addPlay(w); cxPaint();
}
function cxPaint() {
  const s = CXS.s, left = s.tiles.filter((t) => !s.found.includes(t.g));
  const group = (i, lost) => `<div class="cxdone c${i}${lost ? " lost" : ""}"><b>${esc(s.groups[i].title)}</b><span>${s.groups[i].items.map((x) => esc(x.n)).join(" · ")}</span></div>`;
  const score = s.found.length * 500 + (s.found.length === 4 ? s.lives * 250 : 0);
  $("#room").innerHTML = `<div class="card cxwrap">${gamesBar(s.daily ? "Connections · today's puzzle" : "Connections")}
    <p class="sub">Sixteen names, four hidden groups of four. Pick four that belong together.</p>
    ${s.found.map((i) => group(i, false)).join("")}${s.over ? s.groups.map((_, i) => (s.found.includes(i) ? "" : group(i, true))).join("") : ""}
    ${s.over ? `<h3 style="font-size:30px;margin-top:14px">${s.found.length === 4 ? "Solved." : "Out of lives."} ${score.toLocaleString()} points</h3><div class="row opmodes"><button type="button" class="btn" data-cx="again">New puzzle</button>${s.daily ? "" : `<button type="button" class="btn ghost" data-cx="daily">Today's puzzle</button>`}</div>`
    : `<div class="cxgrid">${left.map((t) => { const i = s.tiles.indexOf(t), img = imgOf(t.x); return `<button type="button" class="cxt${s.sel.has(i) ? " on" : ""}" data-cx="tile" data-v="${i}" aria-pressed="${s.sel.has(i)}">${img ? `<img src="${thumb(img)}" alt="" class="${t.x.logo || t.x.flag ? "contain" : ""}" loading="lazy">` : ""}<span>${esc(t.x.n)}</span></button>`; }).join("")}</div>
      <div class="row cxbar"><span class="fine" aria-live="polite">${esc(s.msg)}</span><span class="cxlives" aria-label="${s.lives} mistakes left">${"●".repeat(s.lives)}${"○".repeat(4 - s.lives)}</span></div>
      <div class="row opmodes"><button type="button" class="btn" data-cx="go" ${s.sel.size === 4 ? "" : "disabled"}>Submit</button><button type="button" class="btn ghost" data-cx="clear">Clear</button><button type="button" class="btn ghost" data-cx="shuffle">Shuffle</button></div>`}</div>`;
}
function cxSubmit() {
  const s = CXS.s; if (s.over || s.sel.size !== 4) return;
  const count = {}; [...s.sel].forEach((i) => { const g = s.tiles[i].g; count[g] = (count[g] || 0) + 1; });
  const [g, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  if (n === 4) { s.found.push(Number(g)); s.sel.clear(); s.msg = ""; Snd.right(); addXP(10, s.w); }
  else { s.lives--; s.msg = n === 3 ? "One away." : "Not a group."; Snd.wrong(); }
  if (s.found.length === 4 || s.lives === 0) { s.over = true; const p = prof(), k = s.w + ":connect", score = s.found.length * 500 + (s.found.length === 4 ? s.lives * 250 : 0); if (!p.best[k] || score > p.best[k].score) { p.best[k] = { score, t: Date.now() }; saveProf(); } }
  cxPaint();
}

const ORS = { s: null };
function ordStart(w) { ORS.s = { w, round: 0, score: 0, rounds: 5, used: new Set() }; document.body.classList.add("ingame"); addPlay(w); ordRound(); }
function ordRound() {
  const s = ORS.s; s.round++; const sets = ORD[s.w]; const set = sets[(s.round - 1 + Math.floor(Math.random() * sets.length)) % sets.length], [kind, q, val] = set;
  const pool = band(items(s.w, (x) => x.kind === kind && x.n && val(x) && !s.used.has(x.id)));
  /* easier levels keep the values further apart, the hardest allows near neighbours */
  const gap = { easy: 0.12, medium: 0.07, hard: 0.035, elite: 0 }[S.diff] ?? 0.07;
  const all = pool.map(val).sort((a, b) => a - b), span = all[Math.floor(all.length * 0.95)] - all[Math.floor(all.length * 0.05)];
  let pick = [];
  for (let t = 0; t < 40 && pick.length < 5; t++) { pick = []; for (const x of shuffle(pool)) { if (pick.every((y) => val(y) !== val(x) && Math.abs(val(y) - val(x)) >= span * gap * (t > 20 ? 0.3 : 1) && y.n !== x.n)) pick.push(x); if (pick.length === 5) break; } }
  pick.forEach((x) => s.used.add(x.id)); s.set = set; s.q = q; s.cards = pick; s.order = []; s.done = false; ordPaint();
}
function ordPaint() {
  const s = ORS.s, [, , val, show, ends] = s.set, truth = s.cards.slice().sort((a, b) => val(a) - val(b));
  const card = (x, i) => { const img = imgOf(x), at = s.order.indexOf(i), right = s.done && truth[at] === x;
    return `<button type="button" class="orc${at >= 0 ? " on" : ""}${s.done ? (right ? " ok" : " no") : ""}" data-ord="pick" data-v="${i}" ${s.done ? "disabled" : ""}>${at >= 0 ? `<em>${at + 1}</em>` : ""}${img ? `<img src="${thumb(img)}" alt="" class="${x.logo || x.flag ? "contain" : ""}">` : ""}<b>${esc(x.n)}</b>${x.by && x.kind === "song" ? `<small>${esc(x.by)}</small>` : ""}${s.done ? `<small>${esc(show(val(x)))} · position ${truth.indexOf(x) + 1}</small>` : ""}</button>`; };
  if (s.over) { const p = prof(), k = s.w + ":order"; if (!p.best[k] || s.score > p.best[k].score) { p.best[k] = { score: s.score, t: Date.now() }; saveProf(); }
    $("#room").innerHTML = `<div class="card">${gamesBar("Put in order")}<h3 style="font-size:34px">${s.score.toLocaleString()} points</h3><p class="sub">Out of 5,000. Best: ${p.best[k].score.toLocaleString()}.</p><div class="row opmodes"><button type="button" class="btn" data-ord="again">Play again</button></div></div>`; return; }
  $("#room").innerHTML = `<div class="card orwrap">${gamesBar("Put in order")}<div class="qhud"><span class="label">Round ${s.round} of ${s.rounds}</span><span class="num qscore"><b>${s.score}</b></span></div>
    <p class="sub">${esc(s.q)}. Tap them from <b>${ends[0]}</b> to <b>${ends[1]}</b>.</p>
    <div class="orgrid">${s.cards.map(card).join("")}</div>
    <div class="row opmodes">${s.done ? `<span class="sub">${s.hits} of 5 in the right place.</span><button type="button" class="btn" data-ord="next">${s.round >= s.rounds ? "See the result" : "Next round"}</button>` : `<button type="button" class="btn" data-ord="check" ${s.order.length === 5 ? "" : "disabled"}>Check</button><button type="button" class="btn ghost" data-ord="clear">Clear</button>`}</div></div>`;
}

document.addEventListener("click", (e) => {
  const c = e.target.closest && e.target.closest("[data-cx]");
  if (c) { const a = c.dataset.cx, s = CXS.s;
    if (a === "tile") { const i = Number(c.dataset.v); if (s.sel.has(i)) s.sel.delete(i); else if (s.sel.size < 4) s.sel.add(i); Snd.tick(); cxPaint(); }
    else if (a === "go") cxSubmit(); else if (a === "clear") { s.sel.clear(); cxPaint(); } else if (a === "shuffle") { s.tiles = shuffle(s.tiles); s.sel.clear(); cxPaint(); }
    else if (a === "again") cxStart(s.w, false); else if (a === "daily") cxStart(s.w, true); return; }
  const o = e.target.closest && e.target.closest("[data-ord]"); if (!o) return; const a = o.dataset.ord, s = ORS.s;
  if (a === "pick") { const i = Number(o.dataset.v), at = s.order.indexOf(i); if (at >= 0) s.order.splice(at, 1); else s.order.push(i); Snd.tick(); ordPaint(); }
  else if (a === "clear") { s.order = []; ordPaint(); }
  else if (a === "check") { const [, , val] = s.set, truth = s.cards.slice().sort((x, y) => val(x) - val(y)); s.hits = s.order.filter((i, k) => s.cards[i] === truth[k]).length; s.score += s.hits * 200; s.done = true; (s.hits === 5 ? Snd.right : Snd.wrong).call(Snd); if (s.hits) addXP(s.hits * 2, s.w); ordPaint(); }
  else if (a === "next") { if (s.round >= s.rounds) { s.over = true; ordPaint(); } else ordRound(); }
  else if (a === "again") ordStart(s.w);
});

Object.keys(CX).forEach((w) => GAMES[w] && GAMES[w].push(G("connect", "Connections", "connect", { tag: "Sixteen names, four hidden groups. Find what links them before you run out of mistakes.", pool: () => items(w, (x) => x.kind === CX[w].kind && imgOf(x)), min: 1 })));
Object.keys(ORD).forEach((w) => GAMES[w] && GAMES[w].push(G("order", "Put in order", "order", { tag: "Five at a time. Line them up from first to last.", pool: () => items(w, (x) => x.kind === ORD[w][0][0] && imgOf(x)), min: 1 })));
const openGameBeforePx = openGame;
openGame = function (id) {
  if (id !== "connect" && id !== "order") return openGameBeforePx(id);
  const w = S.world, g = gameOf(w, id); S.game = id; stopQuiz(); Net.close(); Q.s = null; H.s = null; document.body.classList.remove("ingame");
  try { S.diff = localStorage.getItem("gp_diff") || "medium"; } catch (e) { /* storage blocked */ }
  const note = `<div class="label" style="margin-top:14px">Difficulty</div><div class="diffbar" role="group" aria-label="Difficulty">${DIFFS.map(([k]) => `<button type="button" class="chip" data-diff="${k}" data-px="1" aria-pressed="${S.diff === k}">${diffName(k)}</button>`).join("")}</div><p class="fine">${id === "connect" ? "Easier levels use better known names." : "Easier levels use better known names with values further apart."}</p>`;
  $("#room").innerHTML = `<div class="card">${gamesBar(esc(g.name))}<p class="sub">${esc(g.tag)}</p>${w === "kpop" && id === "connect" ? "" : note}
    <div class="row opmodes">${id === "connect" ? `<button type="button" class="btn" data-px="daily">Today's puzzle</button><button type="button" class="btn ghost" data-px="new">Random puzzle</button>` : `<button type="button" class="btn" data-px="order">Start: five rounds</button>`}</div></div>`;
  document.body.classList.add("gameopen"); Snd.mode("game");
};
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("button[data-px]"); if (!b || b.dataset.diff) return;
  if (b.dataset.px === "order") ordStart(S.world); else cxStart(S.world, b.dataset.px === "daily");
});
