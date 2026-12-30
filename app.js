{
const app = document.getElementById('app');
const KEY = 'pregame-imposter';
const CATS = Object.keys(WORDS);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

const SITE = 'Get Together';
// The menu on the front page. To add a game: add an entry here (color is one of
// coral, lilac, teal, pink) and show its screens in draw() when the hash is its id.
const GAMES = [
  { id: 'imposter', name: 'Imposter Game', players: '3–20 players', color: 'coral', art: () => CARDS,
    text: 'Everyone gets the same secret word, except the imposter. Find out who is faking it.' },
  { id: 'howmany', name: 'How Many of Us', players: 'New Year’s Eve', color: 'lilac', art: () => DOTS,
    text: 'Who really did what this year? Guess the number, then tell the truth. The phone stays on the table.' }
];

// phase: setup → handoff → pass → word (last three repeat for each player) → done → answer
let S = {
  count: 5, players: [], cats: CATS.slice(), known: CATS.slice(), used: [],
  phase: 'setup', turn: 0, imposter: 0, word: ''
};
let shownAt = 0;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const fill = () => { while (S.players.length < Imposter.MAX) S.players.push({ name: '', gap: 1 }); };
const nameOf = i => S.players[i].name.trim() || 'Player ' + (i + 1);

/* ---------- Drawings ---------- */
// Card colour follows the turn order, so it says nothing about the word.
const BACKS = ['coral', 'lilac', 'teal', 'pink'];

// Five cards, one of them different.
const CARDS = `<svg viewBox="0 0 500 170" aria-hidden="true">${[0, 1, 2, 3, 4].map(i =>
  `<rect x="${i * 102}" y="${i === 3 ? 0 : 40}" width="92" height="200" rx="18" fill="${i === 3 ? '#15151f' : '#faf9f4'}"/>`).join('')}</svg>`;

// Six people, three of them did it.
const DOTS = `<svg viewBox="0 0 500 130" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(i =>
  `<circle cx="${40 + i * 84}" cy="60" r="36" fill="${[1, 2, 4].includes(i) ? '#15151f' : 'none'}" stroke="#15151f" stroke-width="4"/>`).join('')}</svg>`;

/* ---------- Views ---------- */
const LOGO = `<svg viewBox="0 0 28 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="3.500"/><circle cx="18" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="3.500"/></svg>`;
const top = right => `<header class="top band"><a class="home-btn" href="#home"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17 10H4m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>All games</a>${right || ''}</header>`;

const home = () => `<main class="home band"><header><h1 tabindex="-1">${LOGO}${SITE}</h1>
  <p>Party games for one phone. Pick a game to start.</p></header>
  <nav class="menu" aria-label="Games">${GAMES.map(g => `<a class="tile" href="#${g.id}" style="--tile:var(--${g.color})">
    <h2>${g.name}</h2><p>${g.text}</p><div><span class="btn">Play</span><span>${g.players}</span></div>${g.art()}</a>`).join('')}
    <div class="tile soon"><h2>More games soon</h2><p>The next one will show up right here.</p></div></nav></main>
  <footer class="band">Play with any drink you like, or none at all. Look after your friends.</footer>`;

const setup = () => `${top()}<main class="setup band"><h1 tabindex="-1">Imposter Game</h1>
  <p>Everyone sees the same word, except the imposter. Fill in the names, then pass the phone around so each player can look in secret.</p>
  <div class="count"><h2 id="pl">Players</h2><div class="step" role="group" aria-labelledby="pl">
    <button data-do="less" aria-label="Fewer players" ${S.count <= Imposter.MIN ? 'disabled' : ''}>−</button>
    <output aria-live="polite">${S.count}</output>
    <button data-do="more" aria-label="More players" ${S.count >= Imposter.MAX ? 'disabled' : ''}>+</button></div></div>
  <ol class="names">${S.players.slice(0, S.count).map((p, i) => `<li><input id="name-${i}" data-name="${i}" value="${esc(p.name)}" placeholder="Player ${i + 1}" aria-label="Name of player ${i + 1}" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="next">
    ${S.count > Imposter.MIN ? `<button data-do="remove" data-i="${i}" aria-label="Remove ${esc(nameOf(i))}">×</button>` : ''}</li>`).join('')}</ol>
  <div class="count"><h2>Word categories</h2><button class="link" data-do="allcats">${S.cats.length === CATS.length ? 'Clear all' : 'Select all'}</button></div>
  <div class="cats">${CATS.map(c => `<button data-do="cat" data-c="${c}" aria-pressed="${S.cats.includes(c)}">${c}</button>`).join('')}</div>
  <div class="go"><button class="btn" data-do="start" ${S.cats.length ? '' : 'disabled style="opacity:.55"'}>${S.cats.length ? 'Play game' : 'Pick a category first'}</button></div></main>`;

const dots = () => `<div class="dots" role="img" aria-label="Player ${S.turn + 1} of ${S.count}">${Array.from({ length: S.count }, (_, i) => `<i class="${i <= S.turn ? 'on' : ''}"></i>`).join('')}</div>`;
const quit = '<button class="link" data-do="setup">Quit round</button>';

const handoff = () => `${top(quit)}<main class="round handoff band"><h1 tabindex="-1">Pass the phone to <span>${esc(nameOf(S.turn))}</span></h1>
  <div class="stack"><button class="btn" data-do="card">Open my card</button></div>${dots()}</main>`;

// The word is not in the page at all until the player taps the blank card.
const pass = () => `${top(quit)}<main class="round band"><h1 tabindex="-1">${esc(nameOf(S.turn))}’s card</h1>
  <button class="card" data-do="show" aria-label="Turn the card"><span class="face back" style="--back:var(--${BACKS[S.turn % BACKS.length]})"></span></button>
  <p>Tap the card to see your word</p>${dots()}</main>`;

const word = () => {
  const w = S.turn === S.imposter ? 'IMPOSTER' : S.word;
  const size = Math.min(w.length > 20 ? 40 : 56, Math.floor(430 / Math.max(...w.split(' ').map(x => x.length))));
  const last = S.turn + 1 === S.count;
  return `${top(quit)}<main class="round band"><h1 tabindex="-1">${esc(nameOf(S.turn))}’s card</h1>
  <button class="card open" data-do="hide"><span class="face back" style="--back:var(--${BACKS[S.turn % BACKS.length]})"></span><span class="face front"><b style="font-size:${size}px">${esc(w)}</b></span></button>
  <p>${last ? 'Tap again to hide it' : 'Tap again, then pass the phone on'}</p>${dots()}</main>`;
};

const done = () => `${top(quit)}<main class="round band"><h1 tabindex="-1">Everyone has seen their word</h1>
  <p>Now talk, and find the imposter.</p>
  <div class="stack"><button class="btn" data-do="answer">Reveal the imposter</button></div></main>`;

const answer = () => `${top()}<main class="round band"><h1 tabindex="-1">The imposter was</h1>
  <div class="answer"><strong>${esc(nameOf(S.imposter))}</strong>The word was<strong>${esc(S.word)}</strong></div>
  <div class="stack"><button class="btn" data-do="start">Next round</button><button class="btn alt" data-do="setup">Change players</button></div></main>`;

const draw = focus => {
  const inGame = location.hash === '#imposter';
  app.innerHTML = location.hash === '#howmany' ? HowMany.html(top, esc) : inGame ? { setup, handoff, pass, word, done, answer }[S.phase]() : home();
  if (focus) { scrollTo(0, 0); app.querySelector('h1').focus({ preventScroll: true }); }
};
const go = phase => { S.phase = phase; save(); shownAt = Date.now(); draw(true); };

/* ---------- Actions ---------- */
const act = {
  less() { S.count = Math.max(Imposter.MIN, S.count - 1); },
  more() { S.count = Math.min(Imposter.MAX, S.count + 1); },
  remove(b) { S.players.splice(+b.dataset.i, 1); S.count--; fill(); },
  cat(b) { const c = b.dataset.c; S.cats = S.cats.includes(c) ? S.cats.filter(x => x !== c) : [...S.cats, c]; },
  allcats() { S.cats = S.cats.length === CATS.length ? [] : CATS.slice(); }
};
const move = {
  setup: () => go('setup'),
  start() {
    S.imposter = Imposter.pickImposter(S.players.slice(0, S.count));
    S.word = Imposter.pickWord(S.cats, S.used);
    S.turn = 0;
    go('handoff');
  },
  card: () => go('pass'),
  show: () => go('word'),
  hide() { if (S.turn + 1 < S.count) { S.turn++; go('handoff'); } else go('done'); },
  answer: () => go('answer')
};

app.addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled) return;
  const d = b.dataset.do;
  if (act[d]) {
    const y = scrollY, sel = d === 'cat' ? `[data-c="${b.dataset.c}"]` : `[data-do="${d}"]`;
    act[d](b); save(); draw(); scrollTo(0, y);
    app.querySelector(sel)?.focus({ preventScroll: true });
  } else if (Date.now() - shownAt > 650) move[d](); // a double tap must not open the next player's word
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-hm]');
  if (b && !b.disabled && HowMany.do(b.dataset.hm)) draw(true);
});
app.addEventListener('input', e => {
  if (e.target.dataset.name) { S.players[e.target.dataset.name].name = e.target.value; save(); }
});
app.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.dataset.name) return;
  const next = document.getElementById('name-' + (+e.target.dataset.name + 1));
  next ? next.focus() : e.target.blur();
});
// Never leave a word on screen when the phone locks or the page is left.
const cover = () => { if (S.phase === 'word') { S.phase = 'pass'; save(); draw(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) cover(); });
addEventListener('hashchange', () => { cover(); draw(true); });

const boot = data => {
  let old = data?.players ? data : null;
  if (!old) try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (old?.players) {
    S = { ...S, ...old };
    // Switch on categories that were added after this browser last saved.
    const known = old.known || CATS.slice(0, 15);
    S.cats = S.cats.filter(c => WORDS[c]).concat(CATS.filter(c => !known.includes(c)));
    S.known = CATS.slice();
  }
  if (S.phase === 'word') S.phase = 'pass';
  fill();
  HowMany.load();
  draw();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
