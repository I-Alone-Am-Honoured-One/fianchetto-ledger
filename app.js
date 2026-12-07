import { Chess } from './vendor/chess.js';

const $ = (s) => document.querySelector(s);
const FILES = 'abcdefgh';
const strip = (s) => s.replace(/[+#!?]/g, '');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Openings most players meet first. New lines in daily practice come from these, in this order.
const COMMON = ["Italian Game", "Ruy Lopez", "Sicilian Defense", "French Defense", "Caro-Kann Defense", "Queen's Gambit Declined",
  "Queen's Gambit Accepted", "London System", "Scotch Game", "King's Indian Defense", "Slav Defense", "English Opening",
  "Scandinavian Defense", "Petrov's Defense", "Pirc Defense", "Vienna Game", "Four Knights Game", "Nimzo-Indian Defense",
  "Queen's Gambit", "Philidor Defense", "King's Gambit", "Modern Defense", "Alekhine Defense", "Dutch Defense",
  "Grünfeld Defense", "Queen's Indian Defense", "Semi-Slav Defense", "Catalan Opening", "Réti Opening", "Bishop's Opening",
  "Benoni Defense", "Center Game", "Danish Gambit", "Bird Opening", "Trompowsky Attack", "King's Indian Attack",
  "Bogo-Indian Defense", "Colle System", "Benko Gambit", "Englund Gambit", "Owen Defense", "Nimzowitsch Defense",
  "Old Indian Defense", "Ponziani Opening", "Three Knights Opening", "Elephant Gambit", "Latvian Gambit", "Torre Attack",
  "Blackmar-Diemer Gambit", "Nimzo-Larsen Attack", "Polish Opening", "Zukertort Opening", "Hungarian Opening", "Grob Opening"];

// What sub-1000 opponents throw at you, and the answer. Every line was checked with the Lichess cloud engine.
const COUNTERS = [
  { id: 'scholar', group: 'You are Black against 1.e4', title: "Scholar's Mate (early Qh5)", side: 'b', line: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6',
    idea: 'Queen and bishop both aim at f7 for mate on move 4.',
    plan: 'Nc6 guards e5, g6 kicks the queen, Nf6 blocks it and develops. Then Bg7, castle, and later Nd4 to chase the queen again.',
    tip: 'An early queen is a target. Every developing move that hits it is a free move for you.' },
  { id: 'wayward', group: 'You are Black against 1.e4', title: 'Bishop first, then Qf3', side: 'b', line: 'e4 e5 Bc4 Nc6 Qf3 Nf6 Ne2 Bc5',
    idea: 'The same mate on f7, this time with the queen coming from f3.',
    plan: 'Nf6 shuts the queen out of f7 and develops. Then Bc5 and castle.',
    tip: 'Count attackers and defenders on f7 before every move in the first ten.' },
  { id: 'fried', group: 'You are Black against 1.e4', title: 'Fried Liver (4.Ng5)', side: 'b', line: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4 Ne5',
    idea: 'After exd5, if you take back with Nxd5, Nxf7 forks your queen and rook and your king gets hunted.',
    plan: 'Play Na5 instead, hitting the bishop. Then c6, h6 and e4 kick their pieces around. You give a pawn and get fast development.',
    tip: 'After 5.exd5, never recapture with the knight.' },
  { id: 'danish', group: 'You are Black against 1.e4', title: 'Danish Gambit (2.d4 exd4 3.c3)', side: 'b', line: 'e4 e5 d4 exd4 c3 d5 exd5 Qxd5 cxd4 Nc6 Nf3 Bg4',
    idea: 'They give pawns to open lines and rush their bishops at f7.',
    plan: 'Strike with d5 right away. Your queen comes to d5 safely, then Nc6 and Bg4 put pressure on d4.',
    tip: 'Against gambits, hit back in the centre instead of grabbing every pawn.' },
  { id: 'kingsg', group: 'You are Black against 1.e4', title: "King's Gambit (2.f4)", side: 'b', line: 'e4 e5 f4 d5 exd5 exf4 Nf3 Nf6',
    idea: 'Open the f-file and attack your king on f7.',
    plan: 'd5 opens the centre, exf4 keeps a pawn, Nf6 develops and covers d5 and h7.',
    tip: 'When they push a wing pawn early, answer in the centre.' },
  { id: 'center', group: 'You are Black against 1.e4', title: 'Center Game (3.Qxd4)', side: 'b', line: 'e4 e5 d4 exd4 Qxd4 Nc6 Qe3 Nf6 Nc3 Bb4',
    idea: 'Their queen takes over the centre very early.',
    plan: 'Nc6 hits the queen, Nf6 hits e4, Bb4 pins the knight that defends it. You are ahead in development.',
    tip: 'Chase an early queen only with moves that also develop.' },
  { id: 'morra', group: 'In your Sicilian', title: 'Smith-Morra Gambit (3.c3)', side: 'b', line: 'e4 c5 d4 cxd4 c3 Nf6 e5 Nd5',
    idea: 'They give a pawn for fast development and open files against you.',
    plan: 'Decline with Nf6, hitting e4. After e5, Nd5 sits in the centre and you get a comfortable game.',
    tip: 'You never have to accept a gambit.' },
  { id: 'bowdler', group: 'In your Sicilian', title: 'Early bishop (2.Bc4)', side: 'b', line: 'e4 c5 Bc4 e6 Nc3 Nc6 Nf3 Nf6',
    idea: 'The bishop aims at f7 the way it does in the Italian.',
    plan: 'e6 blunts the bishop. Then Nc6 and Nf6. Later d5 gains time by hitting the bishop.',
    tip: 'One pawn move can shut a bishop out of the game.' },
  { id: 'grandprix', group: 'In your Sicilian', title: 'Grand Prix Attack (Nc3 and f4)', side: 'b', line: 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bc4 e6',
    idea: 'A fast kingside attack with f5, then Qe1 and Qh4.',
    plan: 'Fianchetto with g6 and Bg7, then e6 stops f5 and blunts the bishop on c4. Follow with Nge7 and d5.',
    tip: 'Block the attacking pawn before it gets to f5.' },
  { id: 'london', group: 'You are Black against 1.d4', title: 'London System', side: 'b', line: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 c4 Qc2 Nf6',
    idea: 'The same safe setup every game: Bf4, e3, c3, Nf3, Bd3.',
    plan: 'c5 and Qb6 attack b2 as soon as the bishop leaves c1. If Qb3, c4 kicks the queen. Then Nf6 and Bf5 or Bg4.',
    tip: 'The London is weak on b2 once its dark bishop has gone to f4.' },
  { id: 'stafford', group: 'You are White', title: 'Stafford Gambit (3...Nc6)', side: 'w', line: 'e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Be2 h5 c3',
    idea: 'Traps around your king with Bc5, Ng4 and h5. One natural move like h3 or Bg5 can lose on the spot.',
    plan: 'd3 opens your bishop, Be2 covers g4, c3 prepares d4. Then Nd2, Nf3 and castle. You are a clean pawn up.',
    tip: 'Never play h3 or Bg5 while their pawn sits on h5.' },
  { id: 'englund', group: 'You are White', title: 'Englund Gambit (1.d4 e5)', side: 'w', line: 'd4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Nc3 Bb4 Rb1 Qa3 Rb3 Qa5',
    idea: 'The trap: 6.Bc3?? Bb4 7.Qd2 Bxc3 8.Qxc3 Qc1 is mate.',
    plan: 'Play Nc3 to cover the bishop, then Rb1 and Rb3 chase their queen. You are up material and faster.',
    tip: 'When a queen grabs b2, look for Rb1 with tempo.' },
  { id: 'shilling', group: 'You are White', title: 'Blackburne Shilling (3...Nd4)', side: 'w', line: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O',
    idea: 'If you grab e5 with Nxe5, Qg5 hits the knight and g2 and can end in a smothered mate.',
    plan: 'Trade the knight with Nxd4, then castle. Their pawn on d4 is weak.',
    tip: 'When a pawn looks free, ask what taking it leaves open.' },
  { id: 'fishing', group: 'You are White', title: 'Fishing Pole (Ng4 and h5)', side: 'w', line: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Ng4 h3 h5 d4',
    idea: 'If you take hxg4, hxg4 opens the h-file and Qh4 mates.',
    plan: 'Leave the knight. Play d4 (or c3, Re1) and take over the centre.',
    tip: 'A free piece in front of your castled king is often bait.' },
  { id: 'copycat', group: 'You are White', title: 'Copycat Petrov (3...Nxe4)', side: 'w', line: 'e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Qe7 Qxe4 d6 d4 dxe5 dxe5',
    idea: 'They copy your moves. If they answer Qe2 with Nf6??, Nc6+ is a discovered check that wins the queen.',
    plan: 'Qe2 pins the knight on the e-file. You win back the pawn and end up a pawn ahead.',
    tip: 'Copying moves fails as soon as one side gets a check on the open file.' },
  { id: 'damiano', group: 'You are White', title: 'Damiano Defense (2...f6)', side: 'w', line: 'e4 e5 Nf3 f6 Nxe5 fxe5 Qh5+ Ke7 Qxe5+ Kf7 Bc4+ d5 Bxd5+ Kg6',
    idea: 'They think f6 protects e5, but it opens their king.',
    plan: 'Sacrifice with Nxe5. After fxe5, Qh5+ drags the king out and you win back the piece with a huge attack.',
    tip: 'An early f-pawn move weakens the king. Look for checks on h5.' },
  { id: 'qhearly', group: 'You are White', title: 'Black queen out early (3...Qf6)', side: 'w', line: 'e4 e5 Nf3 Nc6 Bc4 Qf6 Nc3 Nge7 d3',
    idea: 'Cheap threats on f2 with the queen and a bishop on c5.',
    plan: 'Develop normally with Nc3 and d3. Later Bg5 or Nd5 hit the queen with tempo.',
    tip: 'Do not chase the queen with pawns. Develop, and let it get in the way.' },
];

let DATA = null;
let tab = 'today';
let current = null; // {cat, i, name, eco, line[], side, family}
let mode = 'free'; // free | play (review) | name (quiz) | done | tree (branches) | drill
const st = { game: null, idx: 0, side: 'w', sel: null, last: null, hint: null, misses: 0, mistakes: 0, busy: false, done: false, bad: null, anim: null, guided: false };

// ---------- storage ----------
function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
const learned = new Set(load('fl-learned', []));
const saveLearned = () => store('fl-learned', [...learned]);
const srs = Object.assign({ cards: {}, perO: 5, perV: 5, newDay: 0, newO: 0, newV: 0 }, load('fl-srs', {}));
if (srs.perO === undefined) srs.perO = 5;
if (srs.perV === undefined) srs.perV = 5;
const saveSrs = () => store('fl-srs', srs);
const cleared = new Set(load('fl-branches', []));
const saveCleared = () => store('fl-branches', [...cleared]);
let drillBest = load('fl-drill-best', 0);
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

function rollDay() { if (srs.newDay !== today()) { srs.newDay = today(); srs.newO = 0; srs.newV = 0; saveSrs(); } }
function newLeftO() { rollDay(); return Math.max(0, srs.perO - (srs.newO || 0)); }
function newLeftV() { rollDay(); return Math.max(0, srs.perV - (srs.newV || 0)); }
// g: 0 = forgot, 1 = shaky (one slip), 2 = clean
function grade(id, g) {
  const c = srs.cards[id] || { int: 0, ease: 2.4, reps: 0, lapses: 0, due: today() };
  if (g === 0) {
    c.reps = 0; c.lapses++; c.ease = Math.max(1.4, c.ease - 0.2); c.int = 0; c.due = today();
  } else {
    c.reps++;
    if (c.reps === 1) c.int = 1;
    else if (c.reps === 2) c.int = g === 2 ? 3 : 2;
    else c.int = Math.max(c.int + 1, Math.round(c.int * (g === 2 ? c.ease : 1.2)));
    if (g === 1) c.ease = Math.max(1.4, c.ease - 0.15);
    c.due = today() + c.int;
  }
  srs.cards[id] = c;
  const k = id.slice(2);
  if (id[0] === 'p' && g > 0 && !srs.cards['n:' + k]) srs.cards['n:' + k] = { int: 0, ease: 2.4, reps: 0, lapses: 0, due: today() + 1 };
  saveSrs();
  return c;
}

// ---------- data ----------
function entry(cat, i) {
  if (cat === 'b') {
    const [name, eco, mv, side, count, games] = DATA.basic[i];
    return { cat, i, name, eco, line: mv.split(' '), side, family: name, count, games: games || 0 };
  }
  const [name, eco, mv, side, g] = DATA.advanced[i];
  return { cat, i, name, eco, line: mv.split(' '), side, family: name.split(':')[0], games: lastG(i) };
}
const key = (cat, i) => cat + i;
const lastG = (i) => { const g = DATA.advanced[i][4]; return g && g.length ? g[g.length - 1] : 0; };
const fmtGames = (n) => (n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n));
const fromKey = (k) => entry(k[0], +k.slice(1));
const plies = (n) => `${n} ${n === 1 ? 'move' : 'moves'}`;
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let NEW_ORDER = [];
function buildNewOrder() {
  const bIdx = new Map(DATA.basic.map((r, i) => [r[0], i]));
  const common = COMMON.filter((n) => bIdx.has(n));
  const basicMoves = new Set(DATA.basic.map((r) => r[2]));
  const order = common.map((n) => 'b' + bIdx.get(n));
  // then first-level variations of the common openings, one per opening per round so they stay mixed
  const byFam = new Map(common.map((n) => [n, []]));
  DATA.advanced.forEach((r, i) => {
    const f = r[0].split(':')[0];
    if (!byFam.has(f) || !r[0].includes(':') || r[0].includes(',') || basicMoves.has(r[2])) return;
    byFam.get(f).push(i);
  });
  for (const l of byFam.values()) l.sort((a, b) => lastG(b) - lastG(a) || DATA.advanced[a][2].length - DATA.advanced[b][2].length);
  let added = true;
  for (let round = 0; added; round++) {
    added = false;
    for (const l of byFam.values()) if (l[round] !== undefined) { order.push('a' + l[round]); added = true; }
  }
  NEW_ORDER = order;
}

// ---------- named positions + opening trees ----------
let GLOBAL = new Map(); // moves -> advanced index
let PREFIX = new Set();
const TREES = new Map(); // family -> root
function buildGlobal() {
  DATA.advanced.forEach((r, i) => {
    GLOBAL.set(r[2], i);
    const mv = r[2].split(' ');
    for (let k = 1; k <= mv.length; k++) PREFIX.add(mv.slice(0, k).join(' '));
  });
}
function nameAt(moves) {
  for (let k = moves.length; k > 0; k--) {
    const i = GLOBAL.get(moves.slice(0, k).join(' '));
    if (i !== undefined) return DATA.advanced[i][0];
  }
  return null;
}
// scope 'main': only lines masters actually play; 'all': every named line
function famGames(fam) {
  const b = DATA.basic.find((r) => r[0] === fam);
  return b ? b[5] || 0 : 0;
}
function mainThreshold(fam) { return Math.max(30, famGames(fam) * 0.015); }
function tree(fam, scope = 'main') {
  const tk = fam + '|' + scope;
  if (TREES.has(tk)) return TREES.get(tk);
  const mk = () => ({ kids: new Map(), leaves: [], line: null, g: 0 });
  const root = mk();
  const thr = mainThreshold(fam);
  DATA.advanced.forEach((r, i) => {
    if (r[0].split(':')[0] !== fam) return;
    if (scope === 'main' && lastG(i) < thr) return;
    let n = root;
    const mv = r[2].split(' '), g = r[4] || [];
    mv.forEach((m, k) => {
      if (!n.kids.has(m)) n.kids.set(m, mk());
      n = n.kids.get(m);
      n.g = Math.max(n.g, g[k] || 0);
    });
    n.line = i;
  });
  const walk = (n) => { if (!n.kids.size) n.leaves = [n.line]; else { n.leaves = []; for (const c of n.kids.values()) n.leaves.push(...walk(c)); } return n.leaves; };
  walk(root);
  if (scope === 'main' && !root.kids.size) { TREES.set(tk, tree(fam, 'all')); return TREES.get(tk); }
  TREES.set(tk, root);
  return root;
}
const openLeaves = (n) => n.leaves.filter((i) => !cleared.has(i)).length;
function coverage(root) {
  let all = 0, got = 0;
  for (const i of root.leaves) { const g = Math.max(1, lastG(i)); all += g; if (cleared.has(i)) got += g; }
  return all ? got / all : 0;
}
const pctTxt = (x) => (x >= 0.995 ? '100%' : x < 0.01 && x > 0 ? '<1%' : Math.round(x * 100) + '%');

// ---------- session ----------
let session = null; // {queue:[{id,guided,isNew,tries}]}
function dueIds() { return Object.entries(srs.cards).filter(([, c]) => c.due <= today()).map(([id]) => id); }
function famOf(item) { return fromKey(item.id.slice(2)).family; }
function mixQueue(items) {
  const a = shuffle(items.slice());
  for (let i = 1; i < a.length; i++) {
    if (famOf(a[i]) === famOf(a[i - 1])) {
      const j = a.findIndex((x, n) => n > i && famOf(x) !== famOf(a[i - 1]));
      if (j > 0) [a[i], a[j]] = [a[j], a[i]];
    }
  }
  return a;
}
function pickNewOpenings(n) {
  const bIdx = new Map(DATA.basic.map((r, i) => [r[0], i]));
  return COMMON.filter((f) => bIdx.has(f)).map((f) => 'b' + bIdx.get(f)).filter((k) => !srs.cards['p:' + k]).slice(0, n);
}
function startedFamilies(extra = []) {
  const fams = new Set(extra.map((k) => fromKey(k).family));
  for (const id of Object.keys(srs.cards)) if (id.startsWith('p:b')) fams.add(fromKey(id.slice(2)).family);
  return fams;
}
function pickNewVariations(n, extra = []) {
  const fams = startedFamilies(extra);
  const basicMoves = new Set(DATA.basic.map((r) => r[2]));
  const cands = [];
  DATA.advanced.forEach((r, i) => {
    const f = r[0].split(':')[0];
    if (!fams.has(f) || !r[0].includes(':') || basicMoves.has(r[2]) || srs.cards['p:a' + i]) return;
    if (lastG(i) < mainThreshold(f)) return;
    cands.push(i);
  });
  cands.sort((a, b) => lastG(b) - lastG(a));
  const per = new Map(), out = [];
  const seen = new Set(Object.keys(srs.cards).filter((id) => id.startsWith('p:a')).map((id) => DATA.advanced[+id.slice(3)][0]));
  for (const i of cands) {
    const f = DATA.advanced[i][0].split(':')[0];
    if (seen.has(DATA.advanced[i][0])) continue;
    seen.add(DATA.advanced[i][0]);
    if ((per.get(f) || 0) >= 2) continue;
    per.set(f, (per.get(f) || 0) + 1); out.push('a' + i);
    if (out.length >= n) break;
  }
  return out;
}
function buildSession() {
  const reviews = mixQueue(dueIds().map((id) => ({ id, tries: 0 })));
  const openings = pickNewOpenings(newLeftO());
  const vars = pickNewVariations(newLeftV(), openings);
  const mkNew = (k) => ({ id: 'p:' + k, guided: true, isNew: true, tries: 0, kind: k[0] === 'b' ? 'o' : 'v' });
  // new openings early, their variations after, reviews woven between
  const fresh = [...openings.map(mkNew), ...vars.map(mkNew)];
  const q = [];
  let r = 0;
  fresh.forEach((c, n) => { q.push(c); for (let k = 0; k < 2 && r < reviews.length; k++) q.push(reviews[r++]); });
  while (r < reviews.length) q.push(reviews[r++]);
  session = { queue: q, total: q.length, stats: { newO: 0, newV: 0, rev: new Set(), clean: 0, names: 0 } };
}
function startSession() {
  if (location.hash === '#review') { buildSession(); nextCard(); } else location.hash = 'review';
}
function nextCard() {
  if (!session || !session.queue.length) return sessionDone();
  const c = session.queue[0];
  const k = c.id.slice(2);
  if (c.isNew && c.guided && !srs.cards[c.id]) {
    rollDay();
    if (c.kind === 'o') { srs.newO++; session.stats.newO++; } else { srs.newV++; session.stats.newV++; }
    srs.cards[c.id] = { int: 0, ease: 2.4, reps: 0, lapses: 0, due: today() };
    saveSrs();
  }
  if (c.id[0] === 'p') openLine(k[0], +k.slice(1), 'play', !!c.guided);
  else openQuiz(k[0], +k.slice(1));
}
function finishCard(g) {
  const c = session.queue.shift();
  const back = (item) => session.queue.splice(Math.min(session.queue.length, 3), 0, item);
  if (c.guided) { back({ id: c.id, isNew: true, tries: 0 }); session.total++; }
  else {
    grade(c.id, g); markDay();
    if (!c.isNew) session.stats.rev.add(c.id);
    if (g === 2) session.stats.clean++;
    if (c.id[0] === 'n' && g === 2) session.stats.names++;
    if (g === 0 && c.tries < 3) { back({ id: c.id, tries: c.tries + 1 }); session.total++; }
  }
  showSessionLabel();
}
function sessionDone() {
  const sst = session ? session.stats : null;
  session = null; mode = 'done'; current = null;
  showDesk();
  $('#session').hidden = true;
  $('#choices').hidden = true;
  $('#oname').textContent = 'Done for today';
  const tomorrow = Object.values(srs.cards).filter((c) => c.due <= today() + 1).length;
  $('#ometa').textContent = tomorrowTxt();
  st.side = 'w'; buildCoords();
  st.game = new Chess(); st.done = true; st.last = null; st.hint = null; st.sel = null;
  render();
  say('Come back tomorrow for the next round. Short daily sessions work better than long ones.');
  if (sst) {
    $('#oname').textContent = 'Session complete';
    $('#hud').innerHTML = `<div><b>${sst.newO}</b><span>new openings</span></div><div><b>${sst.newV}</b><span>new variations</span></div><div><b>${sst.rev.size}</b><span>reviewed</span></div>`;
    $('#hud').hidden = false;
    say(`${dayStreak()} ${dayStreak() === 1 ? 'day' : 'days'} in a row. ${tomorrowTxt()}`);
  }
  setControls({ hint: false, restart: false, flip: false, replay: false, next: false, more5: true, godrill: true, gobranch: true });
  renderToday();
}
function goMore(what) {
  if (what === 'more5') {
    rollDay(); srs.newO -= 2; srs.newV -= 3; saveSrs();
    if (location.hash === '#review') { buildSession(); nextCard(); } else location.hash = 'review';
  } else if (what === 'drill') location.hash = 'drill';
  else { if (location.hash) location.hash = ''; setTab('branches'); }
}
function tomorrowTxt() {
  const t = Object.values(srs.cards).filter((c) => c.due <= today() + 1).length;
  return `Tomorrow: ${t} ${t === 1 ? 'review' : 'reviews'}, plus ${srs.perO} new openings and ${srs.perV} new variations.`;
}
function showSessionLabel() {
  if (!session) return;
  const left = session.queue.length;
  $('#session').hidden = false;
  const done = Math.max(0, (session.total || left) - left);
  const tot = Math.max(session.total || left, done + left);
  $('#session').innerHTML = `Today: ${left} ${left === 1 ? 'card' : 'cards'} left<span class="bar"><i style="width:${(done / tot * 100).toFixed(1)}%"></i></span>`;
}

// ---------- lists ----------
function weekDots() {
  const days = new Set(load('fl-days', []));
  return Array.from({ length: 7 }, (_, k) => `<i class="${days.has(today() - 6 + k) ? 'on' : ''}"></i>`).join('');
}
function renderToday() {
  if (tab !== 'today' || !DATA) return;
  const box = $('#todaybox');
  const due = dueIds().length;
  const no = pickNewOpenings(newLeftO()).length;
  const nv = pickNewVariations(newLeftV(), pickNewOpenings(newLeftO())).length;
  const nl = no + nv;
  const plays = Object.keys(srs.cards).filter((id) => id[0] === 'p' && srs.cards[id].reps > 0).length;
  const names = Object.keys(srs.cards).filter((id) => id[0] === 'n' && srs.cards[id].reps > 0).length;
  const strong = Object.values(srs.cards).filter((c) => c.int >= 21).length;
  const parts = [];
  if (no) parts.push(`${no} new ${no === 1 ? 'opening' : 'openings'}`);
  if (nv) parts.push(`${nv} new ${nv === 1 ? 'variation' : 'variations'}`);
  if (due) parts.push(`${due} ${due === 1 ? 'review' : 'reviews'}`);
  const big = parts.length ? parts.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' : 'All done for today.';
  const lineLeft = no + nv + pickNewVariations(5).length;
  box.innerHTML = `
    <div class="streak"><b>${dayStreak()}</b> ${dayStreak() === 1 ? 'day' : 'days'} in a row<span class="week">${weekDots()}</span></div>
    <p class="big">${big}</p>
    ${due + nl ? '<button class="btn primary start" id="start">Start practice</button>' : '<p class="muted">All done. Come back tomorrow.</p>'}
    <div class="quick">
      <button class="btn" data-go="more5">Learn 5 more</button>
      <button class="btn" data-go="drill">Name drill</button>
    </div>
    <details class="settings"><summary>Settings</summary>
      <label class="set">New openings per day
        <select id="pero">${[0, 2, 3, 5, 8].map((n) => `<option${n === srs.perO ? ' selected' : ''}>${n}</option>`).join('')}</select>
      </label>
      <label class="set">New variations per day
        <select id="perv">${[0, 3, 5, 8, 12].map((n) => `<option${n === srs.perV ? ' selected' : ''}>${n}</option>`).join('')}</select>
      </label>
      <p>${plays} lines learned, ${names} names known. Lines come back after 1 day, then 3, then longer each time you get them right.</p>
    </details>`;
  box.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => goMore(b.dataset.go)));
  const s = box.querySelector('#start');
  if (s) s.addEventListener('click', startSession);
  box.querySelector('#pero').addEventListener('change', (e) => { srs.perO = +e.target.value; saveSrs(); renderToday(); });
  box.querySelector('#perv').addEventListener('change', (e) => { srs.perV = +e.target.value; saveSrs(); renderToday(); });
}

function renderList() {
  const isToday = tab === 'today';
  $('#todaybox').hidden = !isToday;
  $('#tools').hidden = isToday;
  $('#tally').hidden = true;
  const list = $('#list');
  list.innerHTML = '';
  $('#tabnote').hidden = isToday;
  if (isToday) { renderToday(); return; }
  if (tab === 'counters') { $('#tools').hidden = true; $('#tally').hidden = true; renderCounters(); return; }
  if (tab === 'branches') { $('#tools').hidden = true; $('#tally').hidden = true; renderBranches(); return; }
  const q = $('#search').value.trim().toLowerCase();
  $('#tabnote').hidden = true;
  const cat = tab === 'basic' ? 'b' : 'a';
  const arr = tab === 'basic' ? DATA.basic : DATA.advanced;
  updateTally();

  if (q.length >= 2) {
    const frag = document.createDocumentFragment();
    let shown = 0, total = 0;
    arr.forEach((r, i) => {
      if (!(r[0].toLowerCase().includes(q) || r[1].toLowerCase() === q)) return;
      total++;
      if (shown < 250) { frag.append(rowEl(cat, i, true)); shown++; }
    });
    list.append(frag);
    if (!total) list.innerHTML = `<p class="more">No opening matches “${escapeHtml(q)}”. Try a shorter word, or an ECO code like B90.</p>`;
    else if (total > shown) list.insertAdjacentHTML('beforeend', `<p class="more">Showing ${shown} of ${total}. Type more of the name to narrow it down.</p>`);
    return;
  }
  if (tab === 'basic') {
    const idx = new Map(DATA.basic.map((r, i) => [r[0], i]));
    const common = COMMON.filter((n) => idx.has(n));
    const set = new Set(common);
    list.insertAdjacentHTML('beforeend', '<h3 class="group">Common openings</h3>');
    common.forEach((n) => list.append(rowEl('b', idx.get(n))));
    list.insertAdjacentHTML('beforeend', '<h3 class="group">Rare and offbeat openings</h3>');
    DATA.basic.forEach((r, i) => { if (!set.has(r[0])) list.append(rowEl('b', i)); });
    return;
  }
  const groups = new Map();
  DATA.advanced.forEach((r, i) => {
    const f = r[0].split(':')[0];
    if (!groups.has(f)) groups.set(f, []);
    groups.get(f).push(i);
  });
  const frag = document.createDocumentFragment();
  for (const [f, idxs] of groups) {
    const d = document.createElement('details');
    d.className = 'fam';
    const done = idxs.filter((i) => learned.has(key('a', i))).length;
    d.innerHTML = `<summary><span class="t">${escapeHtml(f)}</span><span class="c">${done ? done + ' / ' : ''}${idxs.length}</span></summary>`;
    if (current && current.cat === 'a' && current.family === f) d.open = true;
    const fill = () => { if (d.dataset.filled) return; d.dataset.filled = 1; idxs.slice().sort((a, b) => lastG(b) - lastG(a)).forEach((i) => d.append(rowEl('a', i))); };
    d.addEventListener('toggle', () => d.open && fill());
    if (d.open) fill();
    frag.append(d);
  }
  list.append(frag);
}

function renderBranches() {
  $('#tabnote').textContent = 'Pick an opening, then spin for a branch.';
  const list = $('#list');
  const idx = new Map(DATA.basic.map((r, i) => [r[0], i]));
  const common = COMMON.filter((n) => idx.has(n));
  const rest = DATA.basic.map((r) => r[0]).filter((n) => !common.includes(n) && tree(n, 'all').leaves.length > 1);
  const row = (n) => {
    const t = tree(n), total = t.leaves.length, done = total - openLeaves(t), cov = coverage(t);
    const b = document.createElement('button');
    b.className = 'row';
    b.innerHTML = `<span class="nm">${escapeHtml(n)}</span><span class="eco">${done ? pctTxt(cov) : ''}</span>
      <span class="sm">${total} main ${total === 1 ? 'line' : 'lines'}${done ? `, ${done} cleared, ${pctTxt(cov)} of master games covered` : ''}</span>
      <span class="bar"><i style="width:${(cov * 100).toFixed(1)}%"></i></span>`;
    b.addEventListener('click', () => { location.hash = `t/${idx.get(n)}`; });
    return b;
  };
  list.insertAdjacentHTML('beforeend', '<h3 class="group">Common openings</h3>');
  common.forEach((n) => list.append(row(n)));
  list.insertAdjacentHTML('beforeend', '<h3 class="group">Rare and offbeat openings</h3>');
  rest.forEach((n) => list.append(row(n)));
}

function renderCounters() {
  $('#tabnote').textContent = 'What players under 1000 throw at you, and the answer. Read the idea, then play the counter.';
  const list = $('#list');
  const done = new Set(load('fl-counters', []));
  let g = '';
  COUNTERS.forEach((c) => {
    if (c.group !== g) { g = c.group; list.insertAdjacentHTML('beforeend', `<h3 class="group">${escapeHtml(g)}</h3>`); }
    const b = document.createElement('button');
    b.className = 'row';
    b.innerHTML = `<span class="nm${done.has(c.id) ? ' done' : ''}">${escapeHtml(c.title)}</span><span class="eco"></span><span class="sm">${escapeHtml(c.idea.split('. ')[0].replace(/\.$/, ''))}.</span>`;
    b.addEventListener('click', () => { location.hash = 'c/' + c.id; });
    list.append(b);
  });
}

function rowEl(cat, i, fullName) {
  const e = entry(cat, i);
  const b = document.createElement('button');
  b.className = 'row';
  b.dataset.k = key(cat, i);
  if (mode === 'free' && current && current.cat === cat && current.i === i) b.setAttribute('aria-current', 'true');
  let label = e.name;
  if (cat === 'a' && !fullName) label = e.name.includes(':') ? e.name.split(':').slice(1).join(':').trim() : 'Main line';
  const sub = cat === 'b'
    ? `${plies(e.line.length)}${e.count > 1 ? `, ${e.count} variations in Advanced` : ''}`
    : plies(e.line.length) + (e.games ? `, ${fmtGames(e.games)} master games` : '');
  b.innerHTML = `<span class="nm${learned.has(key(cat, i)) ? ' done' : ''}">${escapeHtml(label)}</span><span class="eco">${e.eco}</span><span class="sm">${sub}</span>`;
  b.addEventListener('click', () => { location.hash = `${cat}/${i}`; });
  return b;
}

function updateTally() {
  if (tab === 'today') return;
  const cat = tab === 'basic' ? 'b' : 'a';
  const arr = tab === 'basic' ? DATA.basic : DATA.advanced;
  const got = arr.reduce((n, _, i) => n + (learned.has(key(cat, i)) ? 1 : 0), 0);
  $('#tally').textContent = `${got} of ${arr.length.toLocaleString('en')} lines played without a mistake`;
}

let lastOpenings = 'basic';
function setTab(t) {
  tab = t;
  if (t === 'basic' || t === 'advanced') lastOpenings = t;
  const nav = t === 'basic' || t === 'advanced' ? 'openings' : t;
  document.querySelectorAll('.nav button').forEach((x) => x.setAttribute('aria-selected', x.dataset.nav === nav));
  $('#seg').hidden = nav !== 'openings';
  document.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.tab === t));
  renderList();
}

// ---------- desk ----------
function showDesk() {
  document.body.classList.add('playing');
  $('#empty').hidden = true;
  $('#desk').hidden = false;
  if (window.matchMedia('(max-width: 800px)').matches) window.scrollTo(0, 0);
}
function hideExtras() {
  setControls({ undo: false, study: false, more5: false, godrill: false, gobranch: false, retry: false, levels: false, addmissed: false, again: false });
  $('#now').hidden = true; $('#book').hidden = true; $('#hud').hidden = true; $('#modes').hidden = true; $('#brief').hidden = true;
  document.body.classList.remove('spin');
  $('#restart').textContent = 'Restart';
}
function setControls(o) { for (const [id, on] of Object.entries(o)) $('#' + id).hidden = !on; }
function markRow() {
  document.querySelectorAll('.row[aria-current]').forEach((r) => r.removeAttribute('aria-current'));
  if (mode !== 'free' || !current) return;
  const row = document.querySelector(`.row[data-k="${key(current.cat, current.i)}"]`);
  if (row) row.setAttribute('aria-current', 'true');
}

function openLine(cat, i, m = 'free', guided = false) {
  mode = m;
  current = entry(cat, i);
  st.side = current.side;
  st.guided = guided;
  showDesk();
  $('#oname').textContent = current.name;
  $('#choices').hidden = true;
  if (m === 'free') {
    $('#session').hidden = true;
    setControls({ hint: true, restart: true, flip: true, replay: false, next: true });
    $('#next').textContent = 'Next line';
    hideExtras();
  } else {
    showSessionLabel();
    setControls({ hint: !guided, restart: false, flip: false, replay: false, next: false });
    $('#next').textContent = 'Continue';
    hideExtras();
  }
  markRow();
  restart();
}

function close() {
  current = null; mode = 'free'; hideExtras();
  document.body.classList.remove('playing');
  $('#desk').hidden = true;
  $('#empty').hidden = false;
  markRow();
}

function restart() {
  st.game = new Chess();
  Object.assign(st, { idx: 0, sel: null, last: null, hint: null, misses: 0, mistakes: 0, done: false, busy: false, anim: null });
  const sideName = st.side === 'w' ? 'White' : 'Black';
  const yours = current.line.filter((_, k) => (k % 2 === 0) === (st.side === 'w')).length;
  const kind = current.cat === 'b' ? 'New opening' : 'New variation';
  if (mode === 'roulette') $('#ometa').textContent = st.guided ? `New branch. Follow the marked moves once, then play it from memory. You play ${sideName}.` : `From memory. You play ${sideName}, ${plies(yours)} to find.`;
  else if (mode === 'counter') $('#ometa').textContent = `You play ${sideName}, ${plies(yours)} to find.`;
  else $('#ometa').textContent = `${st.guided ? kind + '. ' : ''}ECO ${current.eco}. You play ${sideName}, ${plies(yours)} to find${current.games ? `, ${fmtGames(current.games)} master games` : ''}.`;
  buildCoords();
  if (yours === 0) { st.done = true; render(); say('This line has no moves for this side. Switch sides to practice it.'); return; }
  if (st.side === 'b') { st.busy = true; render(); say('White moves first.'); setTimeout(reply, 500); }
  else { prompt(); render(); }
}

function prompt() {
  if (st.guided) {
    const m = nextMove();
    st.hint = [m.from, m.to];
    say(`Play ${m.san}. Say the opening's name as you go.`);
  } else say('Your move.');
}

const mySide = () => (mode === 'tree' && tr && tr.study ? st.game.turn() : st.side);
function userTurn() { return (mode === 'free' || mode === 'play' || mode === 'tree' || mode === 'roulette' || mode === 'counter') && !st.done && !st.busy && st.game.turn() === mySide(); }

function tryMove(from, to, dragged = false) {
  if (!userTurn()) return;
  let mv;
  try { mv = st.game.move({ from, to, promotion: 'q' }); } catch { st.sel = null; render(); return; }
  if (!dragged) st.anim = [from, to];
  if (mode === 'tree') { treeMove(mv); return; }
  if (strip(mv.san) === strip(current.line[st.idx])) {
    st.idx++; st.last = [from, to]; st.sel = null; st.hint = null; st.misses = 0;
    if (st.idx >= current.line.length) return finish();
    say('Correct.');
    st.busy = true; render();
    setTimeout(reply, 420);
  } else {
    st.game.undo(); st.anim = null;
    st.misses++; st.mistakes++; st.sel = null; st.bad = to;
    if (st.guided) {
      const m = nextMove();
      st.hint = [m.from, m.to];
      say(`Not that one. Play ${m.san}, marked on the board.`, true);
    } else if (st.misses >= 2) {
      const m = nextMove();
      st.hint = [m.from];
      say(`${mv.san} is not the move here. The piece on ${m.from} moves next.`, true);
    } else {
      const h = [...st.game.history(), mv.san];
      const other = mode === 'roulette' && PREFIX.has(h.join(' ')) ? nameAt(h) : null;
      say(other && other !== current.name ? `${mv.san} is book, but it heads to ${shortName(other)}. This spin is ${shortName(current.name)}.` : `${mv.san} is not the move here. Try again.`, true);
    }
    render();
    st.bad = null;
  }
}

function nextMove() { return new Chess(st.game.fen()).move(current.line[st.idx]); }

function reply() {
  if (!current || mode === 'name' || mode === 'done') return;
  const m = st.game.move(current.line[st.idx]);
  st.idx++; st.last = [m.from, m.to]; st.busy = false; st.anim = [m.from, m.to];
  if (st.idx >= current.line.length) return finish();
  prompt();
  render();
}

function finish() {
  st.done = true; st.busy = false;
  const k = key(current.cat, current.i);
  if (!st.guided && st.mistakes === 0 && mode !== 'counter' && mode !== 'roulette') { learned.add(k); saveLearned(); }
  if (mode === 'play') {
    const g = st.mistakes === 0 ? 2 : st.mistakes === 1 ? 1 : 0;
    const wasGuided = st.guided;
    finishCard(g);
    const c = srs.cards['p:' + k];
    if (wasGuided) say('Line played. It comes back in a few cards, this time without help.');
    else if (g === 2) say(`Clean. Next review in ${daysText(c.int)}.`);
    else if (g === 1) say(`One slip. Next review in ${daysText(c.int)}.`);
    else say('Missed a few. It comes back later in this session.', true);
    setControls({ hint: false, next: true });
  } else if (mode === 'roulette') {
    rouletteDone();
  } else if (mode === 'counter') {
    if (st.mistakes === 0) { const d = new Set(load('fl-counters', [])); d.add(current.i); store('fl-counters', [...d]); markDay(); say('Counter played clean. You are ready for it.'); }
    else say(`Done with ${st.mistakes} ${st.mistakes === 1 ? 'slip' : 'slips'}. Restart until it is clean.`);
  } else if (st.mistakes === 0) say('Line complete with no mistakes.');
  else say(`Line complete with ${st.mistakes} ${st.mistakes === 1 ? 'mistake' : 'mistakes'}. Restart to play it clean.`);
  render();
  const row = document.querySelector(`.row[data-k="${k}"] .nm`);
  if (row && learned.has(k)) row.classList.add('done');
  updateTally();
}
const daysText = (n) => (n <= 1 ? '1 day' : n < 14 ? `${n} days` : `${Math.round(n / 7)} weeks`);

// ---------- name quiz ----------
let quiz = null;
function openQuiz(cat, i, m = 'name') {
  mode = m;
  current = entry(cat, i);
  st.side = current.side; st.guided = false;
  hideExtras();
  showDesk();
  if (m !== 'drill') showSessionLabel();
  $('#oname').textContent = 'Which opening is this?';
  $('#ometa').textContent = 'Watch the moves, then pick the name.';
  setControls({ hint: false, restart: false, flip: false, replay: m !== 'drill', next: false, levels: false, addmissed: false, again: false });
  $('#next').textContent = 'Continue';
  buildCoords();
  const opts = shuffle([key(cat, i), ...distractors(cat, i)]);
  quiz = { answered: false, timer: 0 };
  const box = $('#choices');
  box.innerHTML = opts.map((k) => {
    const e = fromKey(k);
    if (e.cat === 'a' && e.name.includes(':')) {
      const v = e.name.split(':').slice(1).join(':').trim();
      return `<button data-k="${k}" disabled><span class="fam">${escapeHtml(e.family)}</span>${escapeHtml(v)}</button>`;
    }
    return `<button data-k="${k}" disabled>${escapeHtml(e.name)}</button>`;
  }).join('');
  box.hidden = false;
  box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => answer(b.dataset.k)));
  playOut();
  if (m === 'drill') { box.querySelectorAll('button').forEach((b) => { b.disabled = false; }); say('Name it as soon as you know it.'); }
  else $('#hud').hidden = true;
}
function playOut() {
  clearTimeout(quiz.timer);
  st.game = new Chess();
  Object.assign(st, { idx: 0, sel: null, last: null, hint: null, done: true, anim: null });
  render();
  if (mode !== 'drill') say('Watch.');
  const step = () => {
    if (mode !== 'name' && mode !== 'drill') return;
    if (st.idx >= current.line.length) {
      if (!quiz.answered) {
        if (mode !== 'drill') say('Which opening is this?');
        $('#choices').querySelectorAll('button').forEach((b) => { b.disabled = false; });
        $('#choices').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      }
      return;
    }
    const m = st.game.move(current.line[st.idx]);
    st.idx++; st.last = [m.from, m.to]; st.anim = [m.from, m.to];
    render();
    quiz.timer = setTimeout(step, 650);
  };
  quiz.timer = setTimeout(step, 500);
}
function answer(k) {
  if (quiz.answered) return;
  quiz.answered = true;
  const right = key(current.cat, current.i);
  $('#choices').querySelectorAll('button').forEach((b) => {
    b.disabled = true;
    if (b.dataset.k === right) b.classList.add('right');
    else if (b.dataset.k === k) b.classList.add('wrong');
  });
  $('#oname').textContent = current.name;
  $('#ometa').textContent = `ECO ${current.eco}.`;
  const ok = k === right;
  if (mode === 'drill') { drillAnswer(ok, k); return; }
  finishCard(ok ? 2 : 0);
  say(ok ? `Right. Next name check in ${daysText(srs.cards['n:' + right].int)}.` : 'Not this time. It comes back later in this session.', !ok);
  setControls({ replay: false, next: true });
}
function distractors(cat, i) {
  const me = entry(cat, i);
  const pool = cat === 'b' ? DATA.basic : DATA.advanced;
  const scored = [];
  pool.forEach((r, j) => {
    if (j === i) return;
    const f = r[0].split(':')[0];
    if (cat === 'a' && f !== me.family && Math.random() < 0.9) return;
    const mv = r[2].split(' ');
    let p = 0; while (p < mv.length && mv[p] === me.line[p]) p++;
    scored.push([p + Math.random() * 0.9 + (f === me.family ? 0.5 : 0), j]);
  });
  scored.sort((a, b) => b[0] - a[0]);
  const out = []; const seen = new Set([me.name]);
  for (const [, j] of scored) {
    const n = pool[j][0];
    if (seen.has(n)) continue;
    seen.add(n); out.push(key(cat, j));
    if (out.length === 3) break;
  }
  return out;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function say(t, err = false) { const s = $('#status'); s.textContent = t; s.classList.toggle('err', err); }

// ---------- board ----------
const board = $('#board');
let drag = null;
function sqAt(r, c) { return st.side === 'w' ? FILES[c] + (8 - r) : FILES[7 - c] + (r + 1); }
function sqPos(sq) {
  const f = FILES.indexOf(sq[0]), r = +sq[1];
  return st.side === 'w' ? [8 - r, f] : [r - 1, 7 - f];
}
function buildCoords() {
  const files = st.side === 'w' ? FILES : [...FILES].reverse().join('');
  $('.files').innerHTML = [...files].map((f) => `<span>${f}</span>`).join('');
  const ranks = st.side === 'w' ? '87654321' : '12345678';
  $('.ranks').innerHTML = [...ranks].map((r) => `<span>${r}</span>`).join('');
}

function render() {
  const g = st.game;
  const dots = new Map();
  if (st.sel) for (const m of g.moves({ square: st.sel, verbose: true })) dots.set(m.to, !!m.captured);
  let html = '';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const sq = sqAt(r, c);
    const p = g.get(sq);
    const dark = (FILES.indexOf(sq[0]) + +sq[1]) % 2 === 0;
    const cls = ['sq', dark ? 'd' : 'l'];
    if (st.last && st.last.includes(sq)) cls.push('last');
    if (st.sel === sq) cls.push('sel');
    if (st.hint && st.hint.includes(sq)) cls.push('hint');
    if (st.bad === sq) cls.push('bad');
    if (dots.has(sq)) cls.push('dot', dots.get(sq) ? 'cap' : '');
    if (drag && drag.from === sq && drag.moved) cls.push('lift');
    const img = p ? `<img src="pieces/${p.color}${p.type.toUpperCase()}.svg" alt="">` : '';
    html += `<div class="${cls.join(' ')}" data-sq="${sq}" role="gridcell" aria-label="${sq}${p ? ' ' + pieceName(p) : ''}">${img}</div>`;
  }
  board.innerHTML = html;
  if (st.anim && !reduceMotion) {
    const [from, to] = st.anim;
    const img = board.querySelector(`[data-sq="${to}"] img`);
    if (img && img.animate) {
      const [r1, c1] = sqPos(from), [r2, c2] = sqPos(to);
      const s = board.clientWidth / 8;
      img.animate([{ transform: `translate(${(c1 - c2) * s}px, ${(r1 - r2) * s}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    }
  }
  st.anim = null;
  renderMoves();
  $('#hint').disabled = !userTurn();
}

function pieceName(p) { return (p.color === 'w' ? 'white ' : 'black ') + { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[p.type]; }

function renderMoves() {
  if (!current) { $('#moves').innerHTML = ''; return; }
  if (mode === 'tree') {
    const h = st.game.history();
    const out = [];
    for (let k = 0; k < h.length; k += 2) out.push(`<span class="pair"><span class="n">${k / 2 + 1}.</span> ${h[k]}${h[k + 1] ? ' ' + h[k + 1] : ''}</span>`);
    $('#moves').innerHTML = out.join(' ') || '<span class="n">Starting position</span>';
    const nm = nameAt(h);
    $('#now').innerHTML = `Now in: <b>${escapeHtml(nm || current.family)}</b>`;
    return;
  }
  const out = [];
  const cell = (k) => (k < st.idx ? current.line[k] : '<span class="blank"></span>');
  for (let k = 0; k < current.line.length; k += 2) {
    out.push(`<span class="pair"><span class="n">${k / 2 + 1}.</span> ${cell(k)}${k + 1 < current.line.length ? ' ' + cell(k + 1) : ''}</span>`);
  }
  $('#moves').innerHTML = out.join(' ');
}

// pointer: tap-tap and drag
function pointToSq(x, y) {
  const b = board.getBoundingClientRect();
  const c = Math.floor((x - b.left) / b.width * 8), r = Math.floor((y - b.top) / b.height * 8);
  if (c < 0 || c > 7 || r < 0 || r > 7) return null;
  return sqAt(r, c);
}
board.addEventListener('pointerdown', (e) => {
  if (!userTurn()) return;
  const sq = pointToSq(e.clientX, e.clientY);
  if (!sq) return;
  const p = st.game.get(sq);
  if (st.sel && sq !== st.sel && !(p && p.color === mySide())) { tryMove(st.sel, sq); return; }
  if (p && p.color === mySide()) {
    st.sel = sq; render();
    drag = { from: sq, x: e.clientX, y: e.clientY, moved: false, ghost: null, img: `pieces/${p.color}${p.type.toUpperCase()}.svg` };
    board.setPointerCapture(e.pointerId);
  } else { st.sel = null; render(); }
});
board.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  if (!drag.moved) {
    drag.moved = true;
    const g = document.createElement('img');
    const size = board.getBoundingClientRect().width / 8;
    g.src = drag.img; g.className = 'ghost'; g.style.width = g.style.height = size + 'px';
    document.body.append(g); drag.ghost = g; render();
  }
  drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
});
function endDrag(e) {
  if (!drag) return;
  const d = drag; drag = null;
  if (d.ghost) d.ghost.remove();
  if (d.moved) {
    const to = e && e.type === 'pointerup' ? pointToSq(e.clientX, e.clientY) : null;
    if (to && to !== d.from) tryMove(d.from, to, true); else render();
  }
}
board.addEventListener('pointerup', endDrag);
board.addEventListener('pointercancel', endDrag);

// ---------- branch training ----------
let tr = null; // {fam, fi, root, node, study, scope}
function walkTo(moves) {
  let n = tr.root;
  for (const m of moves) {
    const k = [...n.kids.keys()].find((x) => strip(x) === strip(m));
    if (!k) return n;
    n = n.kids.get(k);
  }
  return n;
}
function share(parent, child) {
  const tot = [...parent.kids.values()].reduce((a, c) => a + c.g, 0);
  return tot ? child.g / tot : 0;
}
function openTree(fi) {
  mode = 'tree';
  const [fam, eco, , side] = DATA.basic[fi];
  const keep = tr && tr.fam === fam;
  tr = { fam, fi, scope: 'main', study: keep ? tr.study : false, kind: keep ? tr.kind : 'roulette', root: null, node: null };
  tr.root = tree(fam, tr.scope);
  tr.side = side;
  st.guided = false;
  showDesk();
  $('#choices').hidden = true;
  $('#hud').hidden = true;
  setBranchMode(keep && tr.kind ? tr.kind : 'roulette');
}
function setBranchMode(kind) {
  if (!tr) return;
  tr.kind = kind;
  clearInterval(rt.timer);
  hideExtras();
  $('#choices').hidden = true;
  $('#modes').hidden = false;
  document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === kind));
  st.side = tr.side;
  if (kind === 'roulette') { if (rt.help === null) askHelp(); else spin(); return; }
  mode = 'tree';
  tr.study = kind === 'study';
  current = { cat: 'b', i: tr.fi, name: tr.fam, eco: '', line: [], side: tr.side, family: tr.fam };
  $('#session').hidden = true;
  startRun();
}
function treeMeta() {
  const total = tr.root.leaves.length, left = openLeaves(tr.root);
  return `${tr.scope === 'main' ? 'Main lines' : 'All lines'}: ${total - left} of ${total} cleared, ${pctTxt(coverage(tr.root))} of master games covered.`;
}
function startRun() {
  st.game = new Chess();
  Object.assign(st, { idx: 0, sel: null, last: null, hint: null, misses: 0, mistakes: 0, done: false, busy: false, anim: null });
  tr.root = tree(tr.fam, tr.scope);
  tr.node = tr.root;
  $('#oname').textContent = tr.fam;
  $('#ometa').textContent = tr.study ? 'Study mode. Tap a book move below, or play it on the board, for either side.'
    : `You play ${st.side === 'w' ? 'White' : 'Black'}. ${treeMeta()}`;
  $('#now').hidden = false;
  setControls({ hint: !tr.study, restart: tr.study, flip: false, replay: false, next: false, undo: tr.study, study: false, retry: false, more5: false, godrill: false, gobranch: false, levels: false, addmissed: false, again: false });
  $('#restart').textContent = 'Start over';
  $('#next').textContent = 'Next branch';
  buildCoords();
  treeStep();
}
function treeStep(msg) {
  const n = tr.node;
  if (!n.kids.size) return treeFinish();
  if (tr.study) { say(msg || (st.game.history().length ? 'Pick the next move.' : 'Pick a first move.')); renderBook(); render(); return; }
  $('#book').hidden = true;
  if (st.game.turn() !== st.side) {
    st.busy = true; render();
    if (msg) say(msg);
    setTimeout(treeReply, st.game.history().length ? 450 : 500);
  } else {
    const opts = n.kids.size > 1 ? ` ${n.kids.size} book moves here.` : '';
    say((msg ? msg + ' ' : '') + 'Your move.' + opts);
    render();
  }
}
function pickChild(n) {
  const kids = [...n.kids.entries()];
  const w = kids.map(([, c]) => (Math.pow(c.g + 1, 0.85)) * (openLeaves(c) ? 1 : 0.15));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let k = 0; k < kids.length; k++) { r -= w[k]; if (r <= 0) return kids[k]; }
  return kids[kids.length - 1];
}
function treeReply() {
  if (mode !== 'tree' || st.done) return;
  const parent = tr.node;
  const [san, child] = pickChild(parent);
  const m = st.game.move(san);
  tr.node = child; st.last = [m.from, m.to]; st.anim = [m.from, m.to]; st.busy = false;
  const p = share(parent, child);
  treeStep(parent.kids.size > 1 ? `${m.san}, played in ${pctTxt(p)} of master games.` : '');
}
function treeMove(mv) {
  const parent = tr.node;
  const k = [...parent.kids.keys()].find((x) => strip(x) === strip(mv.san));
  if (k) {
    const child = parent.kids.get(k);
    const p = share(parent, child);
    tr.node = child;
    st.last = [mv.from, mv.to]; st.sel = null; st.hint = null; st.misses = 0;
    $('#status').classList.remove('err');
    let msg = 'Correct.';
    if (parent.kids.size > 1) {
      const top = [...parent.kids.entries()].sort((a, b) => b[1].g - a[1].g)[0];
      msg = top[1] === child ? `Correct, the main move (${pctTxt(p)} of games).` : `Book move, played in ${pctTxt(p)} of games. The main move here is ${top[0]}.`;
    }
    treeStep(msg);
    return;
  }
  const h = st.game.history();
  st.game.undo(); st.anim = null;
  const inAll = PREFIX.has(h.join(' '));
  const other = inAll ? nameAt(h) : null;
  st.misses++; st.mistakes++; st.sel = null; st.bad = mv.to;
  if (st.misses >= 2) { const [, , m] = bestChild(); st.hint = [m.from]; }
  if (other && !other.startsWith(tr.fam)) say(`${mv.san} is book, but it turns this into the ${other}. Stay in the ${tr.fam}.`, true);
  else if (inAll && tr.scope === 'main') say(`${mv.san} is a rare sideline, outside the main lines. Play a main move.`, true);
  else if (st.misses >= 2) say(`${mv.san} is not a book move here. The piece on ${st.hint[0]} moves next.`, true);
  else say(`${mv.san} is not a book move here. Try again.`, true);
  render(); st.bad = null;
}
function bestChild() {
  const kids = [...tr.node.kids.entries()].sort((a, b) => (openLeaves(b[1]) > 0) - (openLeaves(a[1]) > 0) || b[1].g - a[1].g);
  const [san, c] = kids[0];
  return [san, c, new Chess(st.game.fen()).move(san)];
}
function treeHint() {
  const [, , m] = bestChild();
  st.hint = [m.from, m.to]; st.mistakes += 2; st.sel = null;
  say(`A good move here is ${m.san}. Play it on the board.`);
  render();
}
function treeFinish() {
  st.done = true; st.busy = false;
  const i = tr.node.line;
  const nm = DATA.advanced[i][0];
  $('#book').hidden = true;
  if (tr.study) { say(`End of this branch: ${nm}. Take back to explore another.`); render(); return; }
  const before = coverage(tr.root);
  const fresh = st.mistakes === 0 && !cleared.has(i);
  if (st.mistakes === 0) { cleared.add(i); saveCleared(); learned.add('a' + i); saveLearned(); markDay(); }
  const gain = coverage(tr.root) - before;
  say(st.mistakes === 0
    ? `${fresh ? 'Branch cleared' : 'Clean run'}: ${nm}.${gain > 0.0005 ? ` Coverage up ${pctTxt(gain)}.` : ''}`
    : `Reached ${nm} with ${st.mistakes} ${st.mistakes === 1 ? 'slip' : 'slips'}. Play it clean to clear it.`, false);
  $('#ometa').textContent = `You play ${st.side === 'w' ? 'White' : 'Black'}. ${treeMeta()}`;
  setControls({ hint: false, next: true });
  render();
}
function renderBook() {
  const box = $('#book');
  const h = st.game.history();
  const n = tr.node;
  const no = Math.floor(h.length / 2) + 1 + (h.length % 2 ? '…' : '.');
  const kids = [...n.kids.entries()].sort((a, b) => b[1].g - a[1].g || b[1].leaves.length - a[1].leaves.length);
  box.innerHTML = `<p>Book moves for ${st.game.turn() === 'w' ? 'White' : 'Black'}, most played first</p>` + kids.map(([san, c]) => {
    const nm = nameAt([...h, san]) || tr.fam;
    const short = nm.startsWith(tr.fam + ':') ? nm.slice(tr.fam.length + 1).trim() : nm;
    const p = share(n, c);
    return `<button data-san="${escapeHtml(san)}"><span class="mv">${no} ${escapeHtml(san)}</span><span>${escapeHtml(short)}</span><span class="pct">${pctTxt(p)}</span><span class="barcell"><i style="width:${(p * 100).toFixed(1)}%"></i></span></button>`;
  }).join('');
  box.hidden = false;
  box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    const m = st.game.move(b.dataset.san);
    tr.node = n.kids.get(b.dataset.san); st.last = [m.from, m.to]; st.anim = [m.from, m.to];
    treeStep();
  }));
}

// ---------- roulette ----------
let rt = { i: null, again: false, timer: 0, help: null }; // help resets on every page load
const shortName = (n) => (n.includes(':') ? n.split(':').slice(1).join(':').trim() : n);
function pickBranch() {
  const all = tree(tr.fam, 'main').leaves;
  const leaves = all.length > 1 ? all.filter((i) => i !== rt.i) : all;
  const w = leaves.map((i) => Math.pow(lastG(i) + 1, 0.6) * (cleared.has(i) ? 0.2 : 1));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let k = 0; k < leaves.length; k++) { r -= w[k]; if (r <= 0) return leaves[k]; }
  return leaves[leaves.length - 1];
}
function spin() {
  mode = 'roulette';
  clearInterval(rt.timer);
  const target = pickBranch();
  const pool = tree(tr.fam, 'main').leaves;
  st.game = new Chess(); st.side = tr.side;
  Object.assign(st, { idx: 0, sel: null, last: null, hint: null, done: true, busy: true });
  current = entry('a', target);
  buildCoords(); render(); $('#moves').innerHTML = '';
  setControls({ hint: false, restart: false, flip: false, next: false, retry: false, undo: false });
  rouletteLabel();
  $('#ometa').textContent = 'Picking a branch for you…';
  say('');
  document.body.classList.add('spin');
  const land = () => { clearInterval(rt.timer); document.body.classList.remove('spin'); startRoulette(target, rt.help && !cleared.has(target)); };
  if (reduceMotion) { land(); return; }
  let n = 0;
  rt.timer = setInterval(() => {
    $('#oname').textContent = shortName(DATA.advanced[pool[Math.floor(Math.random() * pool.length)]][0]);
    if (++n > 11) land();
  }, 70);
}
function askHelp() {
  mode = 'roulette';
  clearInterval(rt.timer);
  st.game = new Chess(); st.side = tr.side;
  Object.assign(st, { idx: 0, sel: null, last: null, hint: null, done: true, busy: true });
  current = null;
  buildCoords(); render();
  rouletteLabel();
  $('#oname').textContent = 'Need help this session?';
  $('#ometa').textContent = 'You will be asked again next time you open the site.';
  say('');
  setControls({ hint: false, restart: false, flip: false, next: false, retry: false, undo: false });
  const box = $('#choices');
  box.innerHTML = `<div class="levels">
    <button data-help="1"><b>Yes, show me new branches</b><small>The first time a branch comes up, its moves are marked once. Then you play it from memory.</small></button>
    <button data-help="0"><b>No, straight from memory</b><small>No walkthrough. Show move is still there if you get stuck, but it counts as a miss.</small></button></div>`;
  box.hidden = false;
  box.querySelectorAll('[data-help]').forEach((b) => b.addEventListener('click', () => { rt.help = b.dataset.help === '1'; box.hidden = true; spin(); }));
}
function rouletteLabel() {
  const t = tree(tr.fam, 'main');
  $('#session').hidden = false;
  $('#session').textContent = `${tr.fam}: ${t.leaves.length - openLeaves(t)} of ${t.leaves.length} branches cleared`;
}
function startRoulette(i, guided) {
  mode = 'roulette';
  rt.i = i; rt.again = false;
  current = entry('a', i);
  st.side = tr.side; st.guided = guided;
  $('#oname').textContent = shortName(current.name);
  rouletteLabel();
  $('#now').hidden = true; $('#book').hidden = true; $('#choices').hidden = true;
  setControls({ hint: !guided, restart: false, flip: false, next: false, retry: false, undo: false });
  $('#next').textContent = 'Spin';
  restart();
}
function rouletteDone() {
  const i = rt.i;
  if (st.guided) {
    rt.again = true;
    say('Good. Now play it again from memory.');
    $('#next').textContent = 'From memory';
    setControls({ hint: false, retry: false, next: true });
    return;
  }
  if (st.mistakes === 0) {
    const fresh = !cleared.has(i);
    cleared.add(i); saveCleared(); learned.add('a' + i); saveLearned(); markDay();
    say(fresh ? `Branch cleared: ${shortName(current.name)}.` : 'Clean again. Spin for the next one.');
  } else say(`Finished with ${st.mistakes} ${st.mistakes === 1 ? 'slip' : 'slips'}. Retry it, or spin for another.`, true);
  rouletteLabel();
  $('#next').textContent = 'Spin';
  setControls({ hint: false, retry: true, next: true });
}

// ---------- counters ----------
function openCounter(id) {
  const c = COUNTERS.find((x) => x.id === id);
  mode = 'counter';
  current = { cat: 'c', i: id, name: c.title, eco: '', line: c.line.split(' '), side: c.side, family: c.title, games: 0 };
  st.side = c.side; st.guided = false;
  hideExtras(); showDesk();
  $('#session').hidden = false; $('#session').textContent = c.group;
  $('#oname').textContent = c.title;
  $('#choices').hidden = true;
  $('#brief').innerHTML = `<dl><dt>Their idea</dt><dd>${escapeHtml(c.idea)}</dd><dt>Your answer</dt><dd>${escapeHtml(c.plan)}</dd><dd class="tip">${escapeHtml(c.tip)}</dd></dl>`;
  $('#brief').hidden = false;
  setControls({ hint: true, restart: true, flip: false, replay: false, next: true });
  $('#next').textContent = 'Next counter';
  restart();
}

// ---------- name drill ----------
const LEVELS = {
  easy: { label: 'Openings', about: 'The common openings by their first moves.' },
  medium: { label: 'Variations', about: 'The most played variations of common openings.' },
  hard: { label: 'Deep cuts', about: 'Any named line masters have played.' },
};
const ROUND = 10;
let drill = { level: 'easy', q: 0, score: 0, combo: 0, missed: [], marks: [], last: [], t0: 0 };
const drillBestOf = (lv) => (drillBest && typeof drillBest === 'object' ? drillBest[lv] || 0 : 0);
function drillPool(level) {
  const bIdx = new Map(DATA.basic.map((r, i) => [r[0], i]));
  const common = COMMON.filter((n) => bIdx.has(n));
  if (level === 'easy') return common.map((n) => 'b' + bIdx.get(n));
  const fams = new Set(common);
  const lines = DATA.advanced.map((r, i) => i).filter((i) => {
    const r = DATA.advanced[i];
    if (!r[0].includes(':')) return false;
    if (level === 'medium') return fams.has(r[0].split(':')[0]) && !r[0].includes(',') && lastG(i) > 0;
    return lastG(i) >= 15;
  }).sort((a, b) => lastG(b) - lastG(a));
  return lines.slice(0, level === 'medium' ? 120 : 700).map((i) => 'a' + i);
}
function openDrillMenu() {
  mode = 'drillmenu'; current = null;
  hideExtras(); showDesk();
  $('#session').hidden = true; $('#hud').hidden = true; $('#book').hidden = true;
  $('#oname').textContent = 'Name drill';
  $('#ometa').textContent = `${ROUND} questions a round. Answer while the moves are still playing for bonus points. Streaks multiply your score.`;
  st.side = 'w'; buildCoords();
  st.game = new Chess(); st.done = true; st.last = null; st.hint = null; st.sel = null;
  render();
  say('Pick a level.');
  const box = $('#choices');
  box.innerHTML = `<div class="levels">${Object.entries(LEVELS).map(([k, v]) =>
    `<button data-lv="${k}"><b>${v.label}</b><span class="best">${drillBestOf(k) ? 'Best ' + drillBestOf(k).toLocaleString('en') : 'Not played'}</span><small>${v.about}</small></button>`).join('')}</div>`;
  box.hidden = false;
  box.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => startDrill(b.dataset.lv)));
  setControls({ hint: false, restart: false, flip: false, replay: false, next: false, levels: false, addmissed: false, again: false });
}
function startDrill(level) {
  drill = { level, q: 0, score: 0, combo: 0, missed: [], marks: [], last: [], t0: 0, pool: drillPool(level) };
  nextDrill();
}
function nextDrill() {
  if (drill.q >= ROUND) return drillEnd();
  const pool = drill.pool.filter((k) => !drill.last.includes(k));
  // lean on popular lines but keep variety
  const pickIdx = Math.floor(Math.pow(Math.random(), 1.6) * pool.length);
  const k = pool[pickIdx];
  drill.last = [k, ...drill.last].slice(0, 15);
  drill.q++;
  openQuiz(k[0], +k.slice(1), 'drill');
  drill.t0 = performance.now();
  drillHud();
}
function drillHud() {
  const mult = comboMult();
  const pips = Array.from({ length: ROUND }, (_, i) => `<i class="${drill.marks[i] === true ? 'ok' : drill.marks[i] === false ? 'no' : ''}"></i>`).join('');
  $('#hud').innerHTML = `<div><b>${drill.score.toLocaleString('en')}</b><span>score</span></div>
    <div><b>${drill.combo}</b><span>streak</span></div><div><b>×${mult}</b><span>multiplier</span></div>`;
  $('#hud').hidden = false;
  $('#session').hidden = false;
  $('#session').innerHTML = `${LEVELS[drill.level].label}, question ${Math.min(drill.q, ROUND)} of ${ROUND}<span class="pips drillpips">${pips}</span>`;
}
const comboMult = () => Math.min(3, 1 + Math.floor(drill.combo / 3) * 0.5);
function drillAnswer(ok, k) {
  const right = key(current.cat, current.i);
  const playMs = current.line.length * 650 + 500;
  const el = performance.now() - drill.t0;
  if (ok) {
    const bonus = Math.max(0, Math.round(100 * (1 - el / (playMs + 2500))));
    const pts = Math.round((100 + bonus) * comboMult());
    drill.score += pts; drill.combo++;
    drill.marks.push(true);
    say(`Right. +${pts}${bonus > 40 ? ', quick' : ''}${comboMult() > 1 ? ` (×${comboMult()} streak)` : ''}.`);
  } else {
    drill.combo = 0; drill.marks.push(false);
    drill.missed.push(right);
    say(`It was ${current.name}.`, true);
  }
  markDay();
  drillHud();
  const sc = $('#hud b'); if (sc) sc.classList.add('gain');
  $('#next').textContent = drill.q >= ROUND ? 'See results' : 'Next';
  setControls({ replay: false, next: true });
  // show the full line
  clearTimeout(quiz.timer);
  if (st.idx < current.line.length) {
    for (; st.idx < current.line.length; st.idx++) { const m = st.game.move(current.line[st.idx]); st.last = [m.from, m.to]; }
    render();
  }
}
function drillEnd() {
  mode = 'drillend';
  const lv = drill.level;
  const prev = drillBestOf(lv);
  const best = Math.max(prev, drill.score);
  drillBest = Object.assign(typeof drillBest === 'object' && drillBest ? drillBest : {}, { [lv]: best });
  store('fl-drill-best', drillBest);
  const right = drill.marks.filter(Boolean).length;
  $('#oname').textContent = `${drill.score.toLocaleString('en')} points`;
  $('#ometa').textContent = `${right} of ${ROUND} right on ${LEVELS[lv].label}. ${drill.score > prev ? (prev ? 'New best score.' : 'First score on this level.') : `Best is ${best.toLocaleString('en')}.`}`;
  $('#choices').hidden = true; $('#now').hidden = true;
  drillHud();
  $('#session').hidden = true;
  say(right === ROUND ? 'Perfect round.' : right >= 7 ? 'Strong round.' : 'The ones you missed are listed below.');
  const box = $('#book');
  box.innerHTML = drill.missed.length ? `<p>Missed this round</p><ul class="missed">${drill.missed.map((k) => {
    const e = fromKey(k);
    const mv = e.line.map((m, j) => (j % 2 ? m : `${j / 2 + 1}. ${m}`)).join(' ');
    return `<li>${escapeHtml(e.name)}<span>${escapeHtml(mv)}</span></li>`;
  }).join('')}</ul>` : '';
  box.hidden = !drill.missed.length;
  $('#addmissed').textContent = `Add ${drill.missed.length} to daily practice`;
  setControls({ hint: false, restart: false, flip: false, replay: false, next: false, levels: true, addmissed: drill.missed.length > 0, again: true });
}
function addMissed() {
  let n = 0;
  for (const k of drill.missed) {
    const id = 'p:' + k;
    if (!srs.cards[id]) { srs.cards[id] = { int: 0, ease: 2.4, reps: 0, lapses: 0, due: today() }; n++; }
    else { srs.cards[id].due = Math.min(srs.cards[id].due, today()); n++; }
  }
  saveSrs();
  say(`${n} ${n === 1 ? 'line' : 'lines'} added. They are waiting in Today.`);
  setControls({ addmissed: false });
}

// ---------- day streak ----------
function markDay() {
  const days = new Set(load('fl-days', []));
  if (!days.has(today())) { days.add(today()); store('fl-days', [...days].slice(-400)); }
}
function dayStreak() {
  const days = new Set(load('fl-days', []));
  let d = days.has(today()) ? today() : today() - 1, n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
}

// ---------- controls ----------
$('#hint').addEventListener('click', () => {
  if (!userTurn()) return;
  if (mode === 'tree') { treeHint(); return; }
  const m = nextMove();
  st.hint = [m.from, m.to]; st.mistakes += 2; st.sel = null;
  say(`The book move is ${m.san}. Play it on the board.`);
  render();
});
$('#restart').addEventListener('click', () => (mode === 'tree' ? startRun() : restart()));
$('#retry').addEventListener('click', () => { if (mode === 'roulette') startRoulette(rt.i, false); else restart(); });
document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => setBranchMode(b.dataset.mode)));
$('#flip').addEventListener('click', () => { st.side = st.side === 'w' ? 'b' : 'w'; restart(); });
$('#replay').addEventListener('click', () => { if (quiz && !quiz.answered) playOut(); });
$('#next').addEventListener('click', () => {
  if (mode === 'play' || mode === 'name') { nextCard(); return; }
  if (mode === 'tree') { startRun(); return; }
  if (mode === 'roulette') { if (rt.again) startRoulette(rt.i, false); else spin(); return; }
  if (mode === 'counter') { const n = COUNTERS.findIndex((c) => c.id === current.i); location.hash = 'c/' + COUNTERS[(n + 1) % COUNTERS.length].id; return; }
  if (mode === 'drill') { nextDrill(); return; }
  const len = current.cat === 'b' ? DATA.basic.length : DATA.advanced.length;
  location.hash = `${current.cat}/${(current.i + 1) % len}`;
});
$('#back').addEventListener('click', () => { location.hash = ''; });
$('#undo').addEventListener('click', () => {
  if (mode !== 'tree' || !st.game.history().length) return;
  st.game.undo(); st.done = false; st.busy = false; st.last = null; st.hint = null; st.sel = null;
  tr.node = walkTo(st.game.history());
  treeStep();
});
$('#study').addEventListener('click', () => { tr.study = !tr.study; startRun(); });
$('#more5').addEventListener('click', () => goMore('more5'));
$('#godrill').addEventListener('click', () => goMore('drill'));
$('#gobranch').addEventListener('click', () => goMore('branches'));
$('#levels').addEventListener('click', openDrillMenu);
$('#again').addEventListener('click', () => startDrill(drill.level));
$('#addmissed').addEventListener('click', addMissed);
$('#random').addEventListener('click', () => {
  const cat = tab === 'basic' ? 'b' : 'a';
  const arr = tab === 'basic' ? DATA.basic : DATA.advanced;
  let pool = arr.map((_, i) => i).filter((i) => !learned.has(key(cat, i)));
  if (!pool.length) pool = arr.map((_, i) => i);
  location.hash = `${cat}/${pool[Math.floor(Math.random() * pool.length)]}`;
});
document.querySelectorAll('.nav button').forEach((b) => b.addEventListener('click', () => {
  if (document.body.classList.contains('playing') && window.matchMedia('(max-width: 800px)').matches && location.hash) location.hash = '';
  setTab(b.dataset.nav === 'openings' ? lastOpenings : b.dataset.nav);
}));
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
let t;
$('#search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(renderList, 120); });

function route() {
  if (quiz) clearTimeout(quiz.timer);
  if (location.hash === '#review') {
    if (tab !== 'today') setTab('today');
    if (!session) buildSession();
    nextCard();
    return;
  }
  session = null;
  if (location.hash === '#drill') { openDrillMenu(); return; }
  const cm = location.hash.match(/^#c\/([a-z]+)$/);
  if (cm && COUNTERS.find((c) => c.id === cm[1])) { if (tab !== 'counters') setTab('counters'); openCounter(cm[1]); return; }
  const tm = location.hash.match(/^#t\/(\d+)$/);
  if (tm && DATA.basic[+tm[1]]) { if (tab !== 'branches') setTab('branches'); openTree(+tm[1]); return; }
  const m = location.hash.match(/^#([ba])\/(\d+)$/);
  if (m) {
    const cat = m[1], i = +m[2];
    const arr = cat === 'b' ? DATA.basic : DATA.advanced;
    if (i < arr.length) {
      const want = cat === 'b' ? 'basic' : 'advanced';
      if (tab !== want) { current = entry(cat, i); mode = 'free'; setTab(want); }
      openLine(cat, i, 'free');
      return;
    }
  }
  close();
  renderToday();
}
window.addEventListener('hashchange', route);

fetch('openings.json?v=1796681439').then((r) => r.json()).then((d) => {
  DATA = d;
  buildNewOrder();
  buildGlobal();
  renderList();
  route();
}).catch(() => { $('#list').innerHTML = '<p class="more">The openings list did not load. Reload the page to try again.</p>'; });
