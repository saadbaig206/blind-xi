// Plays many full games with random bots and checks the rules hold.
import assert from 'node:assert/strict';
import * as g from '../lib/engine.js';
import { PLAYERS } from '../lib/players.js';

let lots = 0, cards = new Set();
for (let n = 0; n < 600; n++) {
  const size = 2 + (n % 7);
  const room = g.createRoom('TEST', 'P0', 't0', {
    mode: n % 2 ? 'live' : 'sealed', reveal: n % 3 ? 'winner' : 'all', budget: [300, 500, 700][n % 3],
  });
  for (let i = 1; i < size; i++) g.join(room, `P${i}`, `t${i}`);
  let now = 1000;
  g.start(room, 0, now);
  for (let step = 0; room.phase !== 'finished'; step++) {
    assert.ok(step < 5000, 'game never ended');
    if (room.phase === 'bidding') {
      for (const i of [...room.lot.eligible]) {
        if (room.phase !== 'bidding' || Math.random() < 0.2) continue;
        const max = g.maxBid(room.managers[i]);
        const amount = Math.floor(Math.random() * (Math.min(max, 80) + 1));
        try { g.bid(room, i, amount, ++now); } catch (e) { assert.ok(e instanceof g.GameError); }
      }
    }
    if (room.phase === 'card') {
      cards.add(room.card.id);
      if (!room.card.outcome) {
        try { g.choose(room, room.card.idx, Math.floor(Math.random() * 2), ++now); }
        catch (e) { assert.ok(e instanceof g.GameError); }
      }
    }
    // Hidden information must never reach a rival.
    if (room.phase !== 'finished' && room.settings.reveal === 'winner') {
      room.managers.forEach((_, me) => {
        const json = JSON.stringify(g.view(room, me, now));
        const mine = new Set(room.managers[me].squad.map(p => p.name));
        const secret = room.managers.flatMap(m => m.squad.map(p => p.name)).filter(x => !x.startsWith('Academy') && !mine.has(x));
        if (room.lot && room.lot.result?.winner !== me) secret.push(PLAYERS[room.lot.id].name);
        // Names sold earlier can stay in your own news feed; check the data fields.
        for (const s of secret) assert.ok(!json.includes(`"${s}"`) && !json.includes(`${s} is `), `leak: ${s}`);
        assert.ok(!json.includes('"token"'));
      });
    }
    now = Math.max(now, room.deadline) + 1;
    g.tick(room, now);
    for (const m of room.managers) {
      assert.ok(m.budget >= 0, 'negative budget');
      assert.ok(m.squad.length <= 11, 'squad too big');
    }
  }
  for (const m of room.managers) {
    for (const [pos, k] of Object.entries(g.SLOTS)) assert.equal(m.squad.filter(p => p.pos === pos).length, k);
  }
  lots += room.lotNo;
}
const per = {};
for (const p of PLAYERS) { per[p.pos] = (per[p.pos] || 0) + 1; assert.equal(p.hints.length, 3, p.name); assert.ok(p.rating > 50, p.name); }
assert.equal(new Set(PLAYERS.map(p => p.name)).size, PLAYERS.length);
console.log('OK: 600 games, avg lots', (lots / 600).toFixed(1), '| cards seen', cards.size, '| players', PLAYERS.length, per);
