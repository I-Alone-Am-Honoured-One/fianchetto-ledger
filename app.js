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

let DATA = null;
let tab = 'today';
let current = null; // {cat, i, name, eco, line[], side, family}
let mode = 'free'; // free | play (review) | name (quiz) | done
const st = { game: null, idx: 0, side: 'w', sel: null, last: null, hint: null, misses: 0, mistakes: 0, busy: false, done: false, bad: null, anim: null, guided: false };

// ---------- storage ----------
function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
const learned = new Set(load('fl-learned', []));
const saveLearned = () => store('fl-learned', [...learned]);
const srs = Object.assign({ cards: {}, perDay: 5, newDay: 0, newCount: 0 }, load('fl-srs', {}));
const saveSrs = () => store('fl-srs', srs);
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

function newLeft() {
  if (srs.newDay !== today()) { srs.newDay = today(); srs.newCount = 0; saveSrs(); }
  return Math.max(0, srs.perDay - srs.newCount);
}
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
    const [name, eco, mv, side, count] = DATA.basic[i];
    return { cat, i, name, eco, line: mv.split(' '), side, family: name, count };
  }
  const [name, eco, mv, side] = DATA.advanced[i];
  return { cat, i, name, eco, line: mv.split(' '), side, family: name.split(':')[0] };
}
const key = (cat, i) => cat + i;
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
  for (const l of byFam.values()) l.sort((a, b) => DATA.advanced[a][2].length - DATA.advanced[b][2].length);
  let added = true;
  for (let round = 0; added; round++) {
    added = false;
    for (const l of byFam.values()) if (l[round] !== undefined) { order.push('a' + l[round]); added = true; }
  }
  NEW_ORDER = order;
}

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
function pickNew(n) {
  const out = [];
  for (const k of NEW_ORDER) {
    if (out.length >= n) break;
    if (!srs.cards['p:' + k]) out.push(k);
  }
  return out;
}
function buildSession() {
  const q = mixQueue(dueIds().map((id) => ({ id, tries: 0 })));
  const fresh = pickNew(newLeft()).map((k) => ({ id: 'p:' + k, guided: true, isNew: true, tries: 0 }));
  fresh.forEach((c, n) => q.splice(Math.min(q.length, n * 3), 0, c)); // spread new lines through the reviews
  session = { queue: q };
}
function startSession() {
  if (location.hash === '#review') { buildSession(); nextCard(); } else location.hash = 'review';
}
function nextCard() {
  if (!session || !session.queue.length) return sessionDone();
  const c = session.queue[0];
  const k = c.id.slice(2);
  if (c.isNew && c.guided && !srs.cards[c.id]) {
    newLeft(); srs.newCount++;
    srs.cards[c.id] = { int: 0, ease: 2.4, reps: 0, lapses: 0, due: today() };
    saveSrs();
  }
  if (c.id[0] === 'p') openLine(k[0], +k.slice(1), 'play', !!c.guided);
  else openQuiz(k[0], +k.slice(1));
}
function finishCard(g) {
  const c = session.queue.shift();
  const back = (item) => session.queue.splice(Math.min(session.queue.length, 3), 0, item);
  if (c.guided) back({ id: c.id, isNew: true, tries: 0 });
  else {
    grade(c.id, g);
    if (g === 0 && c.tries < 3) back({ id: c.id, tries: c.tries + 1 });
  }
  showSessionLabel();
}
function sessionDone() {
  session = null; mode = 'done'; current = null;
  showDesk();
  $('#session').hidden = true;
  $('#choices').hidden = true;
  $('#oname').textContent = 'Done for today';
  const tomorrow = Object.values(srs.cards).filter((c) => c.due <= today() + 1).length;
  $('#ometa').textContent = tomorrow ? `${tomorrow} ${tomorrow === 1 ? 'card is' : 'cards are'} due tomorrow.` : 'Nothing is due tomorrow.';
  st.side = 'w'; buildCoords();
  st.game = new Chess(); st.done = true; st.last = null; st.hint = null; st.sel = null;
  render();
  say('Come back tomorrow for the next round. Short daily sessions work better than long ones.');
  setControls({ hint: false, restart: false, flip: false, replay: false, next: false });
  renderToday();
}
function showSessionLabel() {
  if (!session) return;
  const left = session.queue.length;
  $('#session').hidden = false;
  $('#session').textContent = `Today's practice: ${left} ${left === 1 ? 'card' : 'cards'} left`;
}

// ---------- lists ----------
function renderToday() {
  if (tab !== 'today' || !DATA) return;
  const box = $('#todaybox');
  const due = dueIds().length;
  const nl = Math.min(newLeft(), pickNew(99).length);
  const plays = Object.keys(srs.cards).filter((id) => id[0] === 'p' && srs.cards[id].reps > 0).length;
  const names = Object.keys(srs.cards).filter((id) => id[0] === 'n' && srs.cards[id].reps > 0).length;
  const strong = Object.values(srs.cards).filter((c) => c.int >= 21).length;
  const big = due + nl ? `${due} to review and ${nl} new ${nl === 1 ? 'line' : 'lines'}.` : 'All done for today.';
  box.innerHTML = `
    <p class="big">${big}</p>
    ${due + nl ? '<button class="btn primary" id="start">Start practice</button>' : '<p class="muted">Come back tomorrow, or pick any opening from Basic or Advanced.</p>'}
    <label class="set">New lines per day
      <select id="perday">${[0, 3, 5, 8, 12].map((n) => `<option${n === srs.perDay ? ' selected' : ''}>${n}</option>`).join('')}</select>
    </label>
    <div class="stats">
      <p>${plays} ${plays === 1 ? 'line' : 'lines'} you can play, ${names} ${names === 1 ? 'name' : 'names'} you can recognise, ${strong} held for three weeks or more.</p>
      <p>New lines start with the most common openings. A line comes back after 1 day, then 3, then longer each time you get it right. Miss it and it comes back sooner. Once you can play a line, you also get quizzed on its name.</p>
    </div>`;
  const s = box.querySelector('#start');
  if (s) s.addEventListener('click', startSession);
  box.querySelector('#perday').addEventListener('change', (e) => { srs.perDay = +e.target.value; saveSrs(); renderToday(); });
}

function renderList() {
  const isToday = tab === 'today';
  $('#todaybox').hidden = !isToday;
  $('#tools').hidden = isToday;
  $('#tally').hidden = isToday;
  const list = $('#list');
  list.innerHTML = '';
  if (isToday) { $('#tabnote').textContent = 'A short daily session of reviews and a few new lines.'; renderToday(); return; }
  const q = $('#search').value.trim().toLowerCase();
  $('#tabnote').textContent = tab === 'basic'
    ? 'The first moves of each opening, up to where it splits into variations.'
    : 'Every named variation, grouped by opening. Open a group to see its lines.';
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
    const fill = () => { if (d.dataset.filled) return; d.dataset.filled = 1; idxs.forEach((i) => d.append(rowEl('a', i))); };
    d.addEventListener('toggle', () => d.open && fill());
    if (d.open) fill();
    frag.append(d);
  }
  list.append(frag);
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
    : plies(e.line.length);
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

function setTab(t) {
  tab = t;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', x.dataset.tab === t));
  renderList();
}

// ---------- desk ----------
function showDesk() {
  document.body.classList.add('playing');
  $('#empty').hidden = true;
  $('#desk').hidden = false;
  if (window.matchMedia('(max-width: 800px)').matches) window.scrollTo(0, 0);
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
  } else {
    showSessionLabel();
    setControls({ hint: !guided, restart: false, flip: false, replay: false, next: false });
    $('#next').textContent = 'Continue';
  }
  markRow();
  restart();
}

function close() {
  current = null; mode = 'free';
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
  $('#ometa').textContent = `${st.guided ? 'New line. ' : ''}ECO ${current.eco}. You play ${sideName}, ${plies(yours)} to find.`;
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

function userTurn() { return (mode === 'free' || mode === 'play') && !st.done && !st.busy && st.game.turn() === st.side; }

function tryMove(from, to) {
  if (!userTurn()) return;
  let mv;
  try { mv = st.game.move({ from, to, promotion: 'q' }); } catch { st.sel = null; render(); return; }
  if (strip(mv.san) === strip(current.line[st.idx])) {
    st.idx++; st.last = [from, to]; st.sel = null; st.hint = null; st.misses = 0;
    if (st.idx >= current.line.length) return finish();
    say('Correct.');
    st.busy = true; render();
    setTimeout(reply, 420);
  } else {
    st.game.undo();
    st.misses++; st.mistakes++; st.sel = null; st.bad = to;
    if (st.guided) {
      const m = nextMove();
      st.hint = [m.from, m.to];
      say(`Not that one. Play ${m.san}, marked on the board.`, true);
    } else if (st.misses >= 2) {
      const m = nextMove();
      st.hint = [m.from];
      say(`${mv.san} is not the book move. The piece on ${m.from} moves next.`, true);
    } else say(`${mv.san} is not the book move. Try again.`, true);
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
  if (!st.guided && st.mistakes === 0) { learned.add(k); saveLearned(); }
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
function openQuiz(cat, i) {
  mode = 'name';
  current = entry(cat, i);
  st.side = current.side; st.guided = false;
  showDesk(); showSessionLabel();
  $('#oname').textContent = 'Which opening is this?';
  $('#ometa').textContent = 'Watch the moves, then pick the name.';
  setControls({ hint: false, restart: false, flip: false, replay: true, next: false });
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
}
function playOut() {
  clearTimeout(quiz.timer);
  st.game = new Chess();
  Object.assign(st, { idx: 0, sel: null, last: null, hint: null, done: true, anim: null });
  render();
  say('Watch.');
  const step = () => {
    if (mode !== 'name') return;
    if (st.idx >= current.line.length) {
      if (!quiz.answered) {
        say('Which opening is this?');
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
  if (st.sel && sq !== st.sel && !(p && p.color === st.side)) { tryMove(st.sel, sq); return; }
  if (p && p.color === st.side) {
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
    if (to && to !== d.from) tryMove(d.from, to); else render();
  }
}
board.addEventListener('pointerup', endDrag);
board.addEventListener('pointercancel', endDrag);

// ---------- controls ----------
$('#hint').addEventListener('click', () => {
  if (!userTurn()) return;
  const m = nextMove();
  st.hint = [m.from, m.to]; st.mistakes += 2; st.sel = null;
  say(`The book move is ${m.san}. Play it on the board.`);
  render();
});
$('#restart').addEventListener('click', restart);
$('#flip').addEventListener('click', () => { st.side = st.side === 'w' ? 'b' : 'w'; restart(); });
$('#replay').addEventListener('click', () => { if (quiz && !quiz.answered) playOut(); });
$('#next').addEventListener('click', () => {
  if (mode === 'play' || mode === 'name') { nextCard(); return; }
  const len = current.cat === 'b' ? DATA.basic.length : DATA.advanced.length;
  location.hash = `${current.cat}/${(current.i + 1) % len}`;
});
$('#back').addEventListener('click', () => { location.hash = ''; });
$('#random').addEventListener('click', () => {
  const cat = tab === 'basic' ? 'b' : 'a';
  const arr = tab === 'basic' ? DATA.basic : DATA.advanced;
  let pool = arr.map((_, i) => i).filter((i) => !learned.has(key(cat, i)));
  if (!pool.length) pool = arr.map((_, i) => i);
  location.hash = `${cat}/${pool[Math.floor(Math.random() * pool.length)]}`;
});
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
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

fetch('openings.json').then((r) => r.json()).then((d) => {
  DATA = d;
  buildNewOrder();
  renderList();
  route();
}).catch(() => { $('#list').innerHTML = '<p class="more">The openings list did not load. Reload the page to try again.</p>'; });
