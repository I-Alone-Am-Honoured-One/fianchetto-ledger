import { Chess } from './vendor/chess.js';

const $ = (s) => document.querySelector(s);
const FILES = 'abcdefgh';
const strip = (s) => s.replace(/[+#!?]/g, '');

let DATA = null;
let tab = 'basic';
let current = null; // {cat, i, name, eco, line[], side, family}
const st = { game: null, idx: 0, side: 'w', sel: null, last: null, hint: null, misses: 0, mistakes: 0, busy: false, done: false, bad: null };

// ---------- progress (per browser) ----------
const learned = new Set();
try { JSON.parse(localStorage.getItem('fl-learned') || '[]').forEach((k) => learned.add(k)); } catch {}
const saveLearned = () => { try { localStorage.setItem('fl-learned', JSON.stringify([...learned])); } catch {} };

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
const plies = (n) => `${n} ${n === 1 ? 'move' : 'moves'}`;

// ---------- list ----------
function renderList() {
  const q = $('#search').value.trim().toLowerCase();
  const list = $('#list');
  list.innerHTML = '';
  $('#tabnote').textContent = tab === 'basic'
    ? 'The first moves of each opening, up to where it splits into variations.'
    : 'Every named variation, grouped by opening. Open a group to see its lines.';
  const cat = tab === 'basic' ? 'b' : 'a';
  const arr = tab === 'basic' ? DATA.basic : DATA.advanced;
  const got = arr.reduce((n, _, i) => n + (learned.has(key(cat, i)) ? 1 : 0), 0);
  $('#tally').textContent = `${got} of ${arr.length.toLocaleString('en')} lines played without a mistake`;

  if (tab === 'basic' || q.length >= 2) {
    const frag = document.createDocumentFragment();
    let shown = 0, total = 0;
    arr.forEach((r, i) => {
      if (q && !(r[0].toLowerCase().includes(q) || r[1].toLowerCase() === q)) return;
      total++;
      if (shown < 250) { frag.append(rowEl(cat, i, q && cat === 'a' ? r[0] : null)); shown++; }
    });
    list.append(frag);
    if (!total) list.innerHTML = `<p class="more">No opening matches “${escapeHtml(q)}”. Try a shorter word, or an ECO code like B90.</p>`;
    else if (total > shown) list.insertAdjacentHTML('beforeend', `<p class="more">Showing ${shown} of ${total}. Type more of the name to narrow it down.</p>`);
    return;
  }
  // advanced, grouped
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
  if (current && current.cat === cat && current.i === i) b.setAttribute('aria-current', 'true');
  let label = e.name;
  if (cat === 'a' && !fullName) label = e.name.includes(':') ? e.name.split(':').slice(1).join(':').trim() : 'Main line';
  const sub = cat === 'b'
    ? `${plies(e.line.length)}${e.count > 1 ? `, ${e.count} variations in Advanced` : ''}`
    : plies(e.line.length);
  b.innerHTML = `<span class="nm${learned.has(key(cat, i)) ? ' done' : ''}">${escapeHtml(label)}</span><span class="eco">${e.eco}</span><span class="sm">${sub}</span>`;
  b.addEventListener('click', () => { location.hash = `${cat}/${i}`; });
  return b;
}

function escapeHtml(s) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ---------- practice ----------
function open(cat, i) {
  current = entry(cat, i);
  st.side = current.side;
  document.body.classList.add('playing');
  $('#empty').hidden = true;
  $('#desk').hidden = false;
  $('#oname').textContent = current.name;
  document.querySelectorAll('.row[aria-current]').forEach((r) => r.removeAttribute('aria-current'));
  const row = document.querySelector(`.row[data-k="${key(cat, i)}"]`);
  if (row) row.setAttribute('aria-current', 'true');
  restart();
  if (window.matchMedia('(max-width: 800px)').matches) window.scrollTo(0, 0);
}

function close() {
  current = null;
  document.body.classList.remove('playing');
  $('#desk').hidden = true;
  $('#empty').hidden = false;
}

function restart() {
  st.game = new Chess();
  Object.assign(st, { idx: 0, sel: null, last: null, hint: null, misses: 0, mistakes: 0, done: false, busy: false });
  const sideName = st.side === 'w' ? 'White' : 'Black';
  const yours = current.line.filter((_, k) => (k % 2 === 0) === (st.side === 'w')).length;
  $('#ometa').textContent = `ECO ${current.eco}. You play ${sideName}, ${plies(yours)} to find.`;
  buildCoords();
  if (yours === 0) { st.done = true; render(); say('This line has no moves for this side. Switch sides to practice it.'); return; }
  if (st.side === 'b') { st.busy = true; render(); say('White moves first.'); setTimeout(reply, 450); }
  else { render(); say('Your move.'); }
}

function userTurn() { return !st.done && !st.busy && st.game.turn() === st.side; }

function tryMove(from, to) {
  if (!userTurn()) return;
  let mv;
  try { mv = st.game.move({ from, to, promotion: 'q' }); } catch { st.sel = null; render(); return; }
  if (strip(mv.san) === strip(current.line[st.idx])) {
    st.idx++; st.last = [from, to]; st.sel = null; st.hint = null; st.misses = 0;
    if (st.idx >= current.line.length) return finish();
    say('Correct.');
    st.busy = true; render();
    setTimeout(reply, 380);
  } else {
    st.game.undo();
    st.misses++; st.mistakes++; st.sel = null; st.bad = to;
    if (st.misses >= 2) {
      const m = nextMove();
      st.hint = [m.from];
      say(`${mv.san} is not the book move. The piece on ${m.from} moves next.`, true);
    } else say(`${mv.san} is not the book move. Try again.`, true);
    render();
    st.bad = null;
  }
}

function nextMove() {
  const g = new Chess(st.game.fen());
  return g.move(current.line[st.idx]);
}

function reply() {
  const m = st.game.move(current.line[st.idx]);
  st.idx++; st.last = [m.from, m.to]; st.busy = false;
  if (st.idx >= current.line.length) return finish();
  render();
}

function finish() {
  st.done = true; st.busy = false;
  const k = key(current.cat, current.i);
  if (st.mistakes === 0) { learned.add(k); saveLearned(); say('Line complete with no mistakes.'); }
  else say(`Line complete with ${st.mistakes} ${st.mistakes === 1 ? 'mistake' : 'mistakes'}. Restart to play it clean.`);
  render();
  const row = document.querySelector(`.row[data-k="${k}"] .nm`);
  if (row && learned.has(k)) row.classList.add('done');
  updateTally();
}

function updateTally() {
  const cat = tab === 'basic' ? 'b' : 'a';
  const arr = tab === 'basic' ? DATA.basic : DATA.advanced;
  const got = arr.reduce((n, _, i) => n + (learned.has(key(cat, i)) ? 1 : 0), 0);
  $('#tally').textContent = `${got} of ${arr.length.toLocaleString('en')} lines played without a mistake`;
}

function say(t, err = false) { const s = $('#status'); s.textContent = t; s.classList.toggle('err', err); }

// ---------- board ----------
const board = $('#board');
function sqAt(r, c) { // r,c are visual 0..7 from top-left
  return st.side === 'w' ? FILES[c] + (8 - r) : FILES[7 - c] + (r + 1);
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
  renderMoves();
  $('#hint').disabled = !userTurn();
  $('#next').classList.toggle('primary', st.done);
}

function pieceName(p) { return (p.color === 'w' ? 'white ' : 'black ') + { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[p.type]; }

function renderMoves() {
  const out = [];
  const cell = (k) => (k < st.idx ? current.line[k] : '<span class="blank"></span>');
  for (let k = 0; k < current.line.length; k += 2) {
    out.push(`<span class="pair"><span class="n">${k / 2 + 1}.</span> ${cell(k)}${k + 1 < current.line.length ? ' ' + cell(k + 1) : ''}</span>`);
  }
  $('#moves').innerHTML = out.join(' ');
}

// pointer: tap-tap and drag
let drag = null;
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
  st.hint = [m.from, m.to]; st.mistakes++; st.sel = null;
  say(`The book move is ${m.san}. Play it on the board.`);
  render();
});
$('#restart').addEventListener('click', restart);
$('#flip').addEventListener('click', () => { st.side = st.side === 'w' ? 'b' : 'w'; restart(); });
$('#next').addEventListener('click', () => {
  const len = current.cat === 'b' ? DATA.basic.length : DATA.advanced.length;
  location.hash = `${current.cat}/${(current.i + 1) % len}`;
});
$('#back').addEventListener('click', () => { history.length > 1 && location.hash ? history.back() : (location.hash = ''); });
$('#random').addEventListener('click', () => {
  const cat = tab === 'basic' ? 'b' : 'a';
  const arr = tab === 'basic' ? DATA.basic : DATA.advanced;
  let pool = arr.map((_, i) => i).filter((i) => !learned.has(key(cat, i)));
  if (!pool.length) pool = arr.map((_, i) => i);
  location.hash = `${cat}/${pool[Math.floor(Math.random() * pool.length)]}`;
});
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
  tab = b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', x === b));
  renderList();
}));
let t;
$('#search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(renderList, 120); });

function route() {
  const m = location.hash.match(/^#([ba])\/(\d+)$/);
  if (m) {
    const cat = m[1], i = +m[2];
    const arr = cat === 'b' ? DATA.basic : DATA.advanced;
    if (i < arr.length) {
      const want = cat === 'b' ? 'basic' : 'advanced';
      if (tab !== want) { tab = want; document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', x.dataset.tab === want)); current = entry(cat, i); renderList(); }
      open(cat, i); return;
    }
  }
  close();
}
window.addEventListener('hashchange', route);

fetch('openings.json').then((r) => r.json()).then((d) => {
  DATA = d;
  renderList();
  route();
}).catch(() => { $('#list').innerHTML = '<p class="more">The openings list did not load. Reload the page to try again.</p>'; });
