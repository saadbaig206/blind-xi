import { PLAYERS } from './players.js';
import { CARDS } from './cards.js';

export const SLOTS = { GK: 1, DEF: 4, MID: 3, FWD: 3 };
export const SQUAD_SIZE = 11;
export const CARD_EVERY = 3;
const REVEAL_MS = 7000;
const CARD_MS = 25000;
const MAX_MANAGERS = 8;

const rand = () => Math.random();
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export class GameError extends Error {}
const fail = msg => { throw new GameError(msg); };

const newManager = (name, token) => ({
  name: String(name || '').trim().slice(0, 16) || fail('Enter your name'),
  token, budget: 0, squad: [], penalty: 0, signings: 0,
  fx: { ban: 0, cap: 0, capLots: 0, scout: 0, demand: 0 },
});

export function createRoom(code, name, token, opts = {}) {
  const pick = (v, allowed, d) => (allowed.includes(v) ? v : d);
  return {
    code, phase: 'lobby',
    settings: {
      budget: pick(Number(opts.budget), [300, 500, 700], 500),
      seconds: pick(Number(opts.seconds), [20, 30, 45, 60], 30),
      mode: pick(opts.mode, ['sealed', 'live'], 'sealed'),
      reveal: pick(opts.reveal, ['winner', 'all'], 'winner'),
    },
    managers: [newManager(name, token)],
    used: [], lot: null, lotNo: 0, cardQueue: [], card: null, log: [], deadline: 0, cardsDeck: [],
  };
}

export function join(room, name, token) {
  if (room.phase !== 'lobby') fail('This game has already started');
  if (room.managers.length >= MAX_MANAGERS) fail('Room is full (8 managers max)');
  const m = newManager(name, token);
  if (room.managers.some(x => x.name.toLowerCase() === m.name.toLowerCase())) fail('That name is taken');
  room.managers.push(m);
}

const count = (m, pos) => m.squad.filter(p => p.pos === pos).length;
const needs = (m, pos) => count(m, pos) < SLOTS[pos];

// Highest bid allowed: always keep 1M for each other empty slot.
export function maxBid(m) {
  const reserve = Math.max(0, SQUAD_SIZE - m.squad.length - 1);
  let max = Math.max(0, m.budget - reserve);
  if (m.fx.capLots > 0) max = Math.min(max, m.fx.cap);
  return max;
}

// pub is what rivals read when the full text names a player only `who` should know.
const log = (room, text, who = null, pub = text) => {
  room.log.push({ text, who, pub });
  if (room.log.length > 40) room.log.shift();
};
const NAMES_PLAYER = ['injury', 'form', 'bid'];
const cardNews = (room, idx, card, outcome, head) => log(room, `${head} ${outcome}`, idx,
  NAMES_PLAYER.includes(card.id) ? `${head} The dressing room is keeping it quiet.` : `${head} ${outcome}`);

export function start(room, idx, now) {
  if (idx !== 0) fail('Only the host can start');
  if (room.phase !== 'lobby') fail('Already started');
  if (room.managers.length < 2) fail('You need at least 2 managers');
  for (const m of room.managers) m.budget = room.settings.budget;
  log(room, 'The auction has started.');
  nextLot(room, now);
}

function fillSquad(room, m) {
  for (const pos of Object.keys(SLOTS)) {
    while (needs(m, pos)) {
      m.squad.push({ name: `Academy ${pos} ${count(m, pos) + 1}`, pos, rating: 65, nation: '', price: 0 });
    }
  }
}

function nextLot(room, now) {
  // Weight positions by how many empty slots are left across all managers.
  const open = {};
  for (const pos of Object.keys(SLOTS)) {
    const left = PLAYERS.some(p => p.pos === pos && !room.used.includes(p.id));
    if (!left) continue;
    const n = room.managers.filter(m => maxBid(m) >= 1 || m.fx.capLots > 0)
      .reduce((s, m) => s + Math.max(0, SLOTS[pos] - count(m, pos)), 0);
    if (n) open[pos] = n;
  }
  const total = Object.values(open).reduce((a, b) => a + b, 0);
  if (!total) return finish(room);

  let r = rand() * total, pos;
  for (pos of Object.keys(open)) { r -= open[pos]; if (r < 0) break; }
  const pool = PLAYERS.filter(p => p.pos === pos && !room.used.includes(p.id));
  const player = pool[Math.floor(rand() * pool.length)];
  room.used.push(player.id);

  const hintCount = rand() < 0.5 ? 2 : 3;
  const picked = shuffle([0, 1, 2]).slice(0, hintCount).sort();

  const eligible = [], banned = [];
  room.managers.forEach((m, i) => {
    if (!needs(m, pos)) return;
    if (m.fx.ban > 0) { m.fx.ban -= 1; banned.push(i); return; }
    if (maxBid(m) >= 1) eligible.push(i);
  });

  room.lotNo += 1;
  room.lot = {
    id: player.id, pos, hints: picked.map(h => player.hints[h]),
    eligible, banned, bids: {}, result: null,
    scouts: eligible.filter(i => room.managers[i].fx.scout > 0),
  };
  room.phase = 'bidding';
  room.deadline = now + (eligible.length ? room.settings.seconds * 1000 : 3000);
}

export function bid(room, idx, amount, now) {
  if (room.phase !== 'bidding' || now > room.deadline) fail('Bidding is closed');
  const { lot } = room, m = room.managers[idx];
  if (!lot.eligible.includes(idx)) fail('You cannot bid on this lot');
  amount = Number(amount);
  if (!Number.isInteger(amount) || amount < 0) fail('Bid whole millions');
  if (amount > maxBid(m)) fail(`Your maximum is ${maxBid(m)}M`);

  if (room.settings.mode === 'sealed') {
    if (lot.bids[idx]) fail('Your sealed bid is already in');
    lot.bids[idx] = { amount, at: now };
    if (lot.eligible.every(i => lot.bids[i])) resolve(room, now);
  } else {
    const top = leader(lot);
    if (top && top.idx === idx) fail('You are already the highest bidder');
    if (amount <= (top ? top.amount : 0)) fail('Bid higher than the current bid');
    lot.bids[idx] = { amount, at: now };
    room.deadline = Math.max(room.deadline, now + 10000);
  }
}

function leader(lot) {
  return Object.entries(lot.bids)
    .map(([i, b]) => ({ idx: Number(i), ...b }))
    .filter(b => b.amount > 0)
    .sort((a, b) => b.amount - a.amount || a.at - b.at)[0];
}

function resolve(room, now) {
  const { lot } = room;
  const player = PLAYERS[lot.id];
  const win = leader(lot);

  lot.eligible.forEach(i => {
    const m = room.managers[i];
    if (m.fx.capLots > 0) m.fx.capLots -= 1;
    if (m.fx.scout > 0) m.fx.scout -= 1;
    if (m.fx.demand > 0) {
      if (win && win.idx === i) m.fx.demand = 0;
      else if (--m.fx.demand === 0) {
        m.budget = Math.max(0, m.budget - 25);
        log(room, `${m.name} ignored the board's demand and is fined 25M.`);
      }
    }
  });

  if (win) {
    const m = room.managers[win.idx];
    m.budget -= win.amount;
    m.squad.push({ name: player.name, pos: player.pos, rating: player.rating, nation: player.nation, price: win.amount });
    m.signings += 1;
    log(room, `${m.name} won a ${lot.pos} for ${win.amount}M.`);
    if (m.signings % CARD_EVERY === 0) room.cardQueue.push(win.idx);
  } else {
    log(room, `No bids: the mystery ${lot.pos} went unsold.`);
  }
  lot.result = { winner: win ? win.idx : null, price: win ? win.amount : 0 };
  room.phase = 'reveal';
  room.deadline = now + REVEAL_MS;
}

function drawCard(room, now) {
  const idx = room.cardQueue.shift();
  const m = room.managers[idx];
  if (!room.cardsDeck.length) room.cardsDeck = shuffle(CARDS.map(c => c.id));
  const cardId = room.cardsDeck.pop();
  const card = CARDS.find(c => c.id === cardId);
  room.card = { idx, id: card.id, outcome: null };
  room.phase = 'card';
  room.deadline = now + CARD_MS;
  if (card.apply) {
    const extra = card.apply(m, { rand });
    room.card.outcome = extra || card.text;
    room.deadline = now + REVEAL_MS;
    cardNews(room, idx, card, extra || card.text, `${m.name} drew "${card.title}".`);
  }
}

const canTake = (m, opt) => !opt.needs || maxBid({ ...m, fx: { capLots: 0 } }) >= opt.needs;

export function choose(room, idx, option, now) {
  if (room.phase !== 'card' || room.card.idx !== idx || room.card.outcome) fail('Nothing to decide');
  const card = CARDS.find(c => c.id === room.card.id);
  const m = room.managers[idx];
  const opt = card.options[option] || fail('Unknown option');
  if (!canTake(m, opt)) fail('You cannot afford that');
  const extra = opt.run(m, { rand });
  room.card.outcome = extra || opt.label;
  room.deadline = now + REVEAL_MS;
  cardNews(room, idx, card, extra || opt.label, `${m.name} - ${card.title}:`);
}

export function scoreOf(m) {
  const rating = m.squad.reduce((s, p) => s + p.rating, 0) / SQUAD_SIZE;
  const nations = {};
  for (const p of m.squad) if (p.nation) nations[p.nation] = (nations[p.nation] || 0) + 1;
  const chemistry = Math.min(5, Object.values(nations).reduce((s, n) => s + (n - 1) * 0.5, 0));
  const bank = Math.min(3, m.budget / 50);
  const total = rating + chemistry + bank - m.penalty;
  const r = n => Math.round(n * 10) / 10;
  return { rating: r(rating), chemistry: r(chemistry), bank: r(bank), penalty: m.penalty, total: r(total) };
}

function finish(room) {
  room.managers.forEach(m => fillSquad(room, m));
  room.phase = 'finished';
  room.lot = null;
  room.card = null;
  room.deadline = 0;
  log(room, 'Full time! All squads are revealed.');
}

/** Moves the game forward when a timer has run out. Returns true if changed. */
export function tick(room, now) {
  if (!['bidding', 'reveal', 'card'].includes(room.phase) || now < room.deadline) return false;
  if (room.phase === 'bidding') { resolve(room, now); return true; }
  if (room.phase === 'card' && !room.card.outcome) {
    // Timed out: take the option that changes the least.
    const card = CARDS.find(c => c.id === room.card.id);
    const safe = { ffp: 0, sponsor: 0, bid: 0, academy: 1, loan: 1 }[card.id] ?? 0;
    choose(room, room.card.idx, safe, now);
    return true;
  }
  room.card = null;
  if (room.cardQueue.length) drawCard(room, now);
  else if (room.managers.every(m => m.squad.length >= SQUAD_SIZE)) finish(room);
  else nextLot(room, now);
  return true;
}

/** What one manager is allowed to see. Hidden names never leave the server. */
export function view(room, idx, now) {
  const done = room.phase === 'finished';
  const openInfo = done || room.settings.reveal === 'all';
  const hide = p => ({ pos: p.pos, price: p.price, name: '???', rating: null });
  const me = room.managers[idx];

  let lot = null;
  if (room.lot) {
    const l = room.lot, p = PLAYERS[l.id];
    const live = room.settings.mode === 'live';
    const top = leader(l);
    const sawIt = l.result && (openInfo || l.result.winner === idx);
    lot = {
      pos: l.pos, hints: l.hints,
      secret: l.scouts.includes(idx) ? `Nationality: ${p.nation}` : null,
      canBid: l.eligible.includes(idx),
      banned: l.banned.includes(idx),
      myBid: l.bids[idx]?.amount ?? null,
      submitted: Object.keys(l.bids).map(Number),
      top: live && top ? { idx: top.idx, amount: top.amount } : null,
      result: l.result && {
        ...l.result,
        name: sawIt ? p.name : null,
        rating: sawIt ? p.rating : null,
        bids: Object.entries(l.bids).map(([i, b]) => ({ idx: Number(i), amount: b.amount })),
      },
    };
  }

  let card = null;
  if (room.card) {
    const c = CARDS.find(x => x.id === room.card.id);
    const mine = room.card.idx === idx;
    // Outcomes can name a player, so hide them from rivals in winner-only mode.
    const secretText = NAMES_PLAYER.includes(c.id) && !mine && !openInfo;
    card = {
      idx: room.card.idx, title: c.title, text: c.text,
      outcome: secretText && room.card.outcome ? 'The dressing room is keeping it quiet.' : room.card.outcome,
      options: mine && !room.card.outcome && c.options
        ? c.options.map(o => ({ label: o.label, ok: canTake(me, o) })) : null,
    };
  }

  return {
    code: room.code, phase: room.phase, settings: room.settings, me: idx, now,
    deadline: room.deadline, lotNo: room.lotNo, lot, card,
    log: room.log.slice(-12).map(e => (openInfo || e.who === idx ? e.text : e.pub)),
    managers: room.managers.map((m, i) => ({
      name: m.name, budget: m.budget, count: m.squad.length,
      squad: m.squad.map(p => (openInfo || i === idx ? p : hide(p))),
      score: done ? scoreOf(m) : null,
      maxBid: i === idx && room.phase !== 'lobby' ? maxBid(m) : null,
      fx: i === idx ? m.fx : null,
    })),
  };
}
