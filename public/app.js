const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const store = {
  get() { try { return JSON.parse(sessionStorage.getItem('bxi') || localStorage.getItem('bxi')); } catch { return null; } },
  set(v) { try { for (const s of [sessionStorage, localStorage]) v ? s.setItem('bxi', JSON.stringify(v)) : s.removeItem('bxi'); } catch {} },
};
let session = store.get();   // { code, token }
let state = null, offset = 0, lastHtml = '', timerTotal = 1, lastDeadline = 0, busy = false, version = 0;
const openSquads = new Set();

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(() => (t.style.display = 'none'), 3500);
}

async function api(body) {
  const res = await fetch('/api/game', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({ error: 'Server unreachable' }));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function apply(s) {
  state = s;
  offset = s.now - Date.now();
  if (s.deadline !== lastDeadline) { lastDeadline = s.deadline; timerTotal = Math.max(1000, s.deadline - s.now); }
  render();
}

async function act(body) {
  if (busy) return;
  busy = true;
  try {
    const data = await api({ ...body, code: body.code || session?.code, token: session?.token });
    version++;
    if (data.token) { session = { code: data.state.code, token: data.token }; store.set(session); }
    apply(data.state);
  } catch (e) { toast(e.message); }
  busy = false;
}

async function poll() {
  if (session && !busy) {
    const v = version;
    try {
      const data = await api({ action: 'state', ...session });
      if (v === version && session) apply(data.state);
    } catch (e) {
      if (/not found|not in this room/i.test(e.message)) leave();
      toast(e.message);
    }
  }
  const fast = state && ['bidding', 'reveal', 'card'].includes(state.phase);
  setTimeout(poll, document.hidden ? 5000 : fast ? 1200 : 2000);
}

function leave() { session = null; state = null; store.set(null); version++; render(); }

const select = (id, label, options) => `<label for="${id}">${label}</label><select id="${id}">${options.map(([v, t, d]) => `<option value="${v}" ${d ? 'selected' : ''}>${t}</option>`).join('')}</select>`;

function home() {
  const invite = new URLSearchParams(location.search).get('room') || '';
  return `<div class="panel"><h2>Buy players you can't see</h2>
    <p class="muted">Every lot is a mystery footballer with 2 or 3 clues. Win the bidding to learn who you signed. Build an XI (1 GK, 4 DEF, 3 MID, 3 FWD) and survive the board's finance cards.</p>
    <label for="name">Your manager name</label><input id="name" maxlength="16" autocomplete="nickname"></div>
  <div class="cols">
    <div class="panel"><h2>Join a friend</h2><label for="code">Room code</label>
      <input id="code" maxlength="5" value="${esc(invite)}" style="text-transform:uppercase">
      <p></p><button data-do="join">Join room</button></div>
    <div class="panel"><h2>Host a new game</h2>
      ${select('budget', 'Budget', [[300,'300M (tight)'],[500,'500M',true],[700,'700M (rich)']])}
      ${select('seconds', 'Time per lot', [[20,'20 seconds'],[30,'30 seconds',true],[45,'45 seconds'],[60,'60 seconds']])}
      ${select('mode', 'Auction style', [['sealed','Sealed bids (one secret bid each)',true],['live','Live bidding (outbid each other)']])}
      ${select('reveal', 'Who learns the name?', [['winner','Only the winner (until full time)',true],['all','Everyone, after each lot']])}
      <p></p><button data-do="create">Create room</button></div>
  </div>`;
}

function lobby(s) {
  const host = s.me === 0;
  return `<div class="panel" style="text-align:center"><p class="muted">Share this code</p><div class="code">${s.code}</div>
    <button class="ghost" data-do="copy">Copy invite link</button></div>
    <div class="panel"><h2>Managers (${s.managers.length}/8)</h2>
    <ul>${s.managers.map((m, i) => `<li>${esc(m.name)}${i === 0 ? ' (host)' : ''}${i === s.me ? ' - you' : ''}</li>`).join('')}</ul>
    <p class="muted">${s.settings.budget}M budget, ${s.settings.seconds}s per lot, ${s.settings.mode} bids.</p>
    ${host ? `<button data-do="start" ${s.managers.length < 2 ? 'disabled' : ''}>${s.managers.length < 2 ? 'Waiting for a second manager' : 'Start auction'}</button>` : '<p>Waiting for the host to start…</p>'}
    </div><button class="ghost" data-do="leave">Leave</button>`;
}

function lotPanel(s) {
  const l = s.lot, me = s.managers[s.me], name = i => esc(s.managers[i].name);
  let body;
  if (s.phase === 'reveal') {
    const r = l.result;
    body = r.winner === null ? '<div class="mystery">UNSOLD</div>'
      : `<div class="mystery">${r.name ? esc(r.name) : '???'}</div>
         <p><b>${name(r.winner)}</b> signs him for <b>${r.price}M</b>${r.rating ? ` · rating ${r.rating}` : ''}</p>
         ${r.name ? '' : '<p class="muted">Only the winner knows who he is.</p>'}`;
    if (r.bids.length) body += `<p class="muted">Bids: ${r.bids.sort((a, b) => b.amount - a.amount).map(b => `${name(b.idx)} ${b.amount ? b.amount + 'M' : 'passed'}`).join(' · ')}</p>`;
  } else {
    body = `<div class="mystery">? ? ?</div>`;
  }
  let controls = '';
  if (s.phase === 'bidding') {
    const sealed = s.settings.mode === 'sealed';
    if (l.banned) controls = '<p><b>Transfer ban:</b> you sit this one out.</p>';
    else if (!l.canBid) controls = `<p class="muted">You can't bid: your ${l.pos} slots are full or you're out of money.</p>`;
    else if (sealed && l.myBid !== null) controls = `<p><b>${l.myBid ? `Your sealed bid: ${l.myBid}M` : 'You passed'}</b></p>`;
    else if (!sealed && l.top?.idx === s.me) controls = '<p><b>You are winning this one.</b></p>';
    else {
      const floor = (l.top?.amount || 0) + 1;
      const quick = sealed ? [10, 25, 50, 80] : [floor, floor + 4, floor + 9, floor + 24];
      controls = `<div class="row"><input id="amount" type="number" inputmode="numeric" min="1" max="${me.maxBid}" placeholder="Bid in M (max ${me.maxBid})" aria-label="Your bid in millions"><button data-do="bid" style="width:auto">Bid</button></div>
        <div class="quick">${quick.map(q => `<button class="ghost" data-do="quick" data-v="${q}" ${q > me.maxBid ? 'disabled' : ''}>${q}M</button>`).join('')}</div>
        ${sealed ? '<p></p><button class="ghost" data-do="pass">Pass</button>' : ''}`;
    }
    if (l.top) controls = `<p>Highest: <b>${l.top.amount}M</b> by ${name(l.top.idx)}</p>` + controls;
    else if (sealed) controls += `<p class="muted">${l.submitted.length} bid(s) in</p>`;
  }
  return `<div class="panel lot"><div class="muted">Lot ${s.lotNo}</div><span class="pos">${l.pos}</span>${body}
    <ul class="hints">${l.hints.map(h => `<li>${esc(h)}</li>`).join('')}${l.secret ? `<li class="secret">Scout says: ${esc(l.secret)}</li>` : ''}</ul>
    <div class="timer"><i id="bar"></i></div><div id="secs" class="muted"></div>${controls}</div>`;
}

function cardPanel(s) {
  const c = s.card;
  return `<div class="panel card"><p class="muted">Board room: ${esc(s.managers[c.idx].name)} draws a card</p>
    <div class="mystery">${esc(c.title)}</div><p>${esc(c.text)}</p>
    ${c.options ? c.options.map((o, i) => `<button data-do="choose" data-v="${i}" ${o.ok ? '' : 'disabled'}>${esc(o.label)}</button>`).join('') : ''}
    ${c.outcome && c.outcome !== c.text ? `<p><b>${esc(c.outcome)}</b></p>` : ''}
    ${!c.outcome && !c.options ? '<p class="muted">Deciding…</p>' : ''}
    <div class="timer"><i id="bar"></i></div><div id="secs" class="muted"></div></div>`;
}

const ORDER = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
const squadTable = m => m.squad.length
  ? `<table><tr><th>Pos</th><th>Player</th><th class="n">Rating</th><th class="n">Paid</th></tr>${[...m.squad].sort((a, b) => ORDER[a.pos] - ORDER[b.pos])
      .map(p => `<tr><td>${p.pos}</td><td>${esc(p.name)}</td><td class="n">${p.rating ?? '?'}</td><td class="n">${p.price}M</td></tr>`).join('')}</table>`
  : '<p class="muted">No signings yet.</p>';

function status(m) {
  const f = m.fx, out = [];
  if (f.ban) out.push('transfer ban on your next lot');
  if (f.capLots) out.push(`${f.cap}M bid cap (${f.capLots} lots)`);
  if (f.scout) out.push(`scout active (${f.scout} lots)`);
  if (f.demand) out.push(`sign someone within ${f.demand} lots or pay 25M`);
  return out.length ? `<p><b>Active:</b> ${out.join(', ')}</p>` : '';
}

function sidebar(s) {
  const me = s.managers[s.me];
  return `<div class="panel"><h2>Your club: ${me.budget}M left · ${me.count}/11</h2>${status(me)}${squadTable(me)}</div>
    <div class="panel"><h2>Rivals</h2>${s.managers.map((m, i) => i === s.me ? '' :
      `<details data-i="${i}" ${openSquads.has(i) ? 'open' : ''}><summary>${esc(m.name)}: ${m.budget}M · ${m.count}/11</summary>${squadTable(m)}</details>`).join('')}
    <h2 style="margin-top:14px">News</h2><ul class="log">${[...s.log].reverse().map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}

function finished(s) {
  const table = s.managers.map((m, i) => ({ ...m, i })).sort((a, b) => b.score.total - a.score.total);
  return `<div class="panel card"><p class="muted">Full time</p><div class="mystery">${esc(table[0].name)} wins!</div>
    <table><tr><th>Manager</th><th class="n">Rating</th><th class="n">Chem.</th><th class="n">Bank</th><th class="n">Board</th><th class="n">Total</th></tr>
    ${table.map(m => `<tr><td>${esc(m.name)}</td><td class="n">${m.score.rating}</td><td class="n">+${m.score.chemistry}</td><td class="n">+${m.score.bank}</td><td class="n">${m.score.penalty > 0 ? '-' : '+'}${Math.abs(m.score.penalty)}</td><td class="n"><b>${m.score.total}</b></td></tr>`).join('')}</table></div>
    <div class="cols">${table.map(m => `<div class="panel"><h2>${esc(m.name)}</h2>${squadTable(m)}</div>`).join('')}</div>
    <button data-do="leave">New game</button>`;
}

function render() {
  let html;
  if (!session) html = home();
  else if (!state) html = '<div class="panel">Connecting…</div>';
  else if (state.phase === 'lobby') html = lobby(state);
  else if (state.phase === 'finished') html = finished(state);
  else html = `<div class="cols"><div>${state.phase === 'card' ? cardPanel(state) : lotPanel(state)}</div></div><div class="cols">${sidebar(state)}</div>`;
  document.getElementById('roomTag').textContent = state ? `Room ${state.code}` : '';
  if (html === lastHtml) return tickTimer();

  // Keep what the player is typing across refreshes.
  const old = document.getElementById('amount');
  const keep = old && { v: old.value, f: document.activeElement === old, lot: old.dataset.lot };
  lastHtml = html;
  app.innerHTML = html;
  const input = document.getElementById('amount');
  if (input) {
    input.dataset.lot = state.lotNo;
    if (keep && keep.lot === String(state.lotNo)) { input.value = keep.v; if (keep.f) input.focus(); }
  }
  tickTimer();
}

function tickTimer() {
  const bar = document.getElementById('bar');
  if (!bar || !state) return;
  const left = Math.max(0, state.deadline - (Date.now() + offset));
  bar.style.width = `${Math.min(100, (left / timerTotal) * 100)}%`;
  document.getElementById('secs').textContent = `${Math.ceil(left / 1000)}s`;
}
setInterval(tickTimer, 250);

app.addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (!b) return;
  const val = id => document.getElementById(id)?.value;
  const what = b.dataset.do;
  if (what === 'create') act({ action: 'create', name: val('name'), settings: { budget: val('budget'), seconds: val('seconds'), mode: val('mode'), reveal: val('reveal') } });
  if (what === 'join') act({ action: 'join', name: val('name'), code: val('code').toUpperCase() });
  if (what === 'start') act({ action: 'start' });
  if (what === 'bid') { const n = Number(val('amount')); n > 0 ? act({ action: 'bid', amount: n }) : toast('Type a bid first'); }
  if (what === 'quick') document.getElementById('amount').value = b.dataset.v;
  if (what === 'pass') act({ action: 'bid', amount: 0 });
  if (what === 'choose') act({ action: 'choose', option: Number(b.dataset.v) });
  if (what === 'leave') leave();
  if (what === 'copy') navigator.clipboard?.writeText(`${location.origin}/?room=${state.code}`).then(() => (b.textContent = 'Link copied'), () => toast(`Share this code: ${state.code}`));
});
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'amount') app.querySelector('[data-do="bid"]').click(); });
app.addEventListener('toggle', e => { const i = Number(e.target.dataset.i); e.target.open ? openSquads.add(i) : openSquads.delete(i); }, true);

// An invite link for a different room beats a remembered one.
const invited = new URLSearchParams(location.search).get('room');
if (invited && session && session.code !== invited.toUpperCase()) session = null;
render();
poll();
