/* Shelves: one card per idea. Games that share a mechanic are versions of one card, picked with chips on its start screen.
   Nothing is removed: every game keeps its id, address, scores and leaderboard. To undo a merge, delete its line in SHELF.
   Each row: [card name, one line, [[game id, chip label], ...]]. A game not listed here keeps its own card. */
const SHELF = {
  kpop: [
    ["Name the idol", "A photo or a line-up. Who is it?", [["face", "By photo"], ["missing", "Who's missing"], ["leader", "The leader"], ["maknae", "The maknae"]]],
    ["Name the group", "Members, facts, fandom or colours. Which group?", [["fromMembers", "By members"], ["group", "By facts"], ["fandomname", "By fandom"], ["colors", "By colours"], ["unit", "By unit"]]],
    ["Song quiz", "Titles, albums and who sings them.", [["song", "Guess the song"], ["albumname", "Which album"], ["whose", "Whose song"], ["album", "From the cover"]]],
    ["Listen", "Real 30-second previews.", [["hear", "One song"], ["two", "Two at once"]]],
    ["Releases", "Albums, EPs and singles.", [["release", "By facts"], ["cover", "Blurred cover"]]],
    ["Higher or lower", "Two picks, one question. Keep the streak.", [["newer", "Newer song"], ["relfirst", "Earlier release"], ["older", "Older idol"], ["fandom", "Bigger fandom"]]],
    ["Name them all", "Against the clock, alone or taking turns.", [["lineup", "Every member"], ["members", "Member roulette"], ["labels", "Label roulette"]]],
    ["Picture reveal", "A logo or a picture that slowly appears.", [["logo", "Blurred logo"], ["tiles", "Tiles"]]],
  ],
  football: [
    ["Name the player", "Clues, career or face. Who is he?", [["who", "Clues"], ["career", "Career path"], ["photo", "Photo"], ["zoom", "Zoomed photo"]]],
    ["Name the club", "Clues or a blurred crest.", [["club", "Clues"], ["blur", "Crest"]]],
    ["Big matches", "Real finals and derbies.", [["xi", "Starting XI"], ["iconic", "Who did it"]]],
  ],
  basketball: [["Name the player", "Clues, career or face. Who is he?", [["who", "Clues"], ["career", "Career path"], ["photo", "Photo"], ["zoom", "Zoomed photo"]]]],
  chess: [["Name the grandmaster", "Facts or face. Who is it?", [["who", "Clues"], ["photo", "Photo"], ["zoom", "Zoomed photo"]]]],
  geography: [
    ["Countries", "Flags, facts and capitals.", [["flag", "Blurred flag"], ["who", "Clues"], ["capital", "Capitals"], ["tiles", "Flag tiles"]]],
    ["Landmarks", "Famous places.", [["landmark", "Name it"], ["where", "Where is it"], ["zoom", "Zoomed"]]],
  ],
  history: [
    ["Which came first", "Two picks. Tap the earlier one.", [["evfirst", "Events"], ["invfirst", "Inventions"], ["born", "People"]]],
    ["Name the figure", "Facts or face. Who is it?", [["who", "Clues"], ["portrait", "Portrait"], ["zoom", "Zoomed"]]],
    ["Events and inventions", "What happened, what was made.", [["event", "Event clues"], ["tiles", "Event tiles"], ["invention", "Inventions"]]],
  ],
  general: [["Quick quiz", "Real questions, typed answers. Pick a topic.", [["quiz", "Everything"], ["tscience", "Science"], ["thistory", "History"], ["tfilm", "Film and TV"], ["tmusic", "Music"], ["tvg", "Video games"], ["tsport", "Sport"], ["tgeo", "Places"], ["tbooks", "Books and art"], ["thard", "Hard only"]]]],
  anime: [
    ["Name the series", "Facts, characters or pictures.", [["who", "Facts"], ["from", "Character names"], ["tiles", "Tiles"], ["zoom", "Zoomed"]]],
    ["Characters", "Faces and casts.", [["charface", "Portrait"], ["faces", "Faces"], ["cast", "Cast roulette"]]],
    ["Openings and endings", "Listen and name the series.", [["opening", "Openings"], ["ending", "Endings"]]],
    ["Higher or lower", "Two series, one question.", [["aired", "Aired first"], ["episodes", "More episodes"]]],
  ],
  food: [["Name the dish", "By picture or by clues.", [["dish", "Photo"], ["who", "Clues"], ["zoom", "Zoomed"]]]],
};
/* the groups that exist right now: games with too little data are already filtered out of GAMES */
function shelvesOf(w) {
  return (SHELF[w] || []).map(([name, tag, list]) => ({ name, tag, list: list.filter(([id]) => gameOf(w, id)) })).filter((s) => s.list.length > 1);
}
const shelfFor = (w, id) => shelvesOf(w).find((s) => s.list.some(([g]) => g === id));
const shelfKey = (w, s) => "gp_shelf_" + w + "_" + s.name;
function shelfPick(w, s) { try { const v = localStorage.getItem(shelfKey(w, s)); if (s.list.some(([g]) => g === v)) return v; } catch (e) { /* storage blocked */ } return s.list[0][0]; }

function cardCount(w) { const sh = shelvesOf(w); return GAMES[w].length - sh.reduce((n, x) => n + x.list.length - 1, 0); }

renderHub = function () {
  document.body.classList.remove("gameopen");
  const w = S.world; let k = 0; const done = new Set(), cards = [];
  GAMES[w].forEach((g) => {
    if (done.has(g.id)) return;
    const s = shelfFor(w, g.id);
    if (!s) { done.add(g.id); cards.push({ id: g.id, g, name: g.name, tag: g.tag, ids: [g.id] }); return; }
    s.list.forEach(([id]) => done.add(id));
    const id = shelfPick(w, s); cards.push({ id, g: gameOf(w, id), name: s.name, tag: s.tag, ids: s.list.map(([x]) => x), s });
  });
  const faces = (g) => shuffle(g.pool().filter((x) => imgOf(x) && decor(x))).slice(0, 3).map((x) => `<img class="gface-img ${x.logo || x.flag ? "contain" : ""} ${isCut(x) ? "cutpic" : ""}" src="${imgOf(x)}" alt="" loading="lazy">`).join("");
  const best = (ids) => ids.map((id) => prof().best[w + ":" + id]).filter(Boolean).sort((a, b) => b.score - a.score)[0];
  const modes = (c) => (c.s ? `${c.ids.length} versions` : c.g.kind === "play" ? "vs computer · 2 players · online" : c.g.kind === "hol" ? "Solo streak · 2 players" : "Solo · 2 players");
  $("#room").innerHTML = `<h2 class="sec">What do you want to play?</h2><p class="secsub">${cards.length} games and ${GAMES[w].length} ways to play in ${esc(WORLDS[w].name)}.</p>${w === "kpop" ? calDoorHTML() : ""}${w === "chess" ? Train.strip() : ""}<div class="hub">${cards.map((c) => { const b = best(c.ids); return `<button type="button" class="gcard" data-game="${c.id}" style="--d:${k++ * 45}ms"><div class="gfaces">${faces(c.g)}</div><div class="gname">${esc(c.name)}</div><div class="gmodes">${modes(c)}</div><div class="gtag">${esc(c.tag)}</div><div class="grec num">${b ? `Your best: ${b.score.toLocaleString()} pts · streak ${b.streak}` : "Not played yet"}</div></button>`; }).join("")}</div>`;
  homeTilt();
};

const openGamePlain = openGame;
openGame = function (id) {
  const out = openGamePlain(id);
  playFirst();
  const s = shelfFor(S.world, id), card = $("#room .card");
  if (s && card && !card.querySelector(".versions")) {
    try { localStorage.setItem(shelfKey(S.world, s), id); } catch (e) { /* storage blocked */ }
    const head = card.querySelector(".row"), html = `<div class="versions"><div class="label">${esc(s.name)}: version</div><div class="diffbar" role="group" aria-label="Version">${s.list.map(([g, label]) => `<button type="button" class="chip" data-game="${g}" aria-pressed="${g === id}">${esc(label)}</button>`).join("")}</div></div>`;
    if (head) head.insertAdjacentHTML("afterend", html); else card.insertAdjacentHTML("afterbegin", html);
  }
  return out;
};

/* the start screen: how to play it (the big buttons) comes right under the description; settings follow */
function playFirst() {
  const card = $("#room .card"); if (!card) return; document.body.classList.add("gameopen");
  const sub = card.querySelector("p.sub"), modes = card.querySelector(".modes"); if (!sub || !modes) return;
  const label = modes.previousElementSibling, names = modes.nextElementSibling && !modes.nextElementSibling.id ? modes.nextElementSibling : null;
  sub.after(...[label && label.classList.contains("label") ? label : null, modes, names].filter(Boolean));
}

/* ---------------- Quick play: one tap from the front page into a round ---------------- */
const QUICK_KINDS = ["photo", "clue", "blur", "hol", "audio"];
const STARTERS = [["kpop", "face"], ["football", "photo"], ["geography", "flag"], ["anime", "who"], ["general", "quiz"], ["history", "portrait"], ["basketball", "photo"], ["food", "dish"]];
function quickPick() {
  const p = prof(), plays = Object.entries(p.gplays || {}).sort((a, b) => b[1] - a[1]).map(([k]) => k.split(":")).filter(([w, g]) => WORLDS[w] && gameOf(w, g) && QUICK_KINDS.includes(gameOf(w, g).kind));
  if (plays.length) { const [w, g] = plays[Math.floor(Math.random() * Math.min(3, plays.length))]; return { w, g, why: "One you play" }; }
  const s = STARTERS.filter(([w, g]) => WORLDS[w] && gameOf(w, g)), [w, g] = s[Math.floor(Math.random() * s.length)];
  return { w, g, why: "A good place to start" };
}
let quickNext = null;
function quickDoorsHTML() {
  quickNext = quickPick(); const p = prof(), last = p.last && gameOf(p.last.w, p.last.g) ? p.last : null;
  return `<button type="button" class="btn quickbtn" data-quick="1">▶ Quick play<small>${esc(gameOf(quickNext.w, quickNext.g).name)} · ${esc(WORLDS[quickNext.w].name)}</small></button>${last ? `<button type="button" class="btn ghost quickbtn" data-go="w-${last.w}-${last.g}">Continue<small>${esc(gameOf(last.w, last.g).name)} · ${esc(WORLDS[last.w].name)}</small></button>` : ""}<button type="button" class="btn ghost quickbtn" data-go="mix">Play a friend<small>Two players, any categories</small></button>`;
}
const renderHomePlain = renderHome;
renderHome = function () { renderHomePlain(); const d = $("#doors"); if (d) { d.hidden = false; d.className = "quickrow"; d.innerHTML = quickDoorsHTML(); } };
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("[data-quick]"); if (!b || !quickNext) return;
  Snd.tick(); const { w, g } = quickNext; go(`w-${w}-${g}`, e); startMode("solo");
});
if ($("#home") && !$("#home").hidden) renderHome();
