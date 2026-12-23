import * as game from '../lib/engine.js';
import { load, save, withLock, configured } from '../lib/store.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => LETTERS[crypto.getRandomValues(new Uint32Array(1))[0] % LETTERS.length]).join('');

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const send = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
  if (req.method !== 'POST') return send(405, { error: 'POST only' });
  if (!configured()) return send(500, { error: 'Database not connected. Add Upstash Redis in Vercel (Storage tab) and redeploy.' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { action } = body;

    if (action === 'create') {
      const token = crypto.randomUUID();
      let code = newCode();
      while (await load(code)) code = newCode();
      const room = game.createRoom(code, body.name, token, body.settings);
      await save(room);
      return send(200, { token, state: game.view(room, 0, Date.now()) });
    }

    const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (action === 'join') {
      const token = crypto.randomUUID();
      const state = await withLock(code, async () => {
        const room = (await load(code)) || notFound();
        game.join(room, body.name, token);
        await save(room);
        return game.view(room, room.managers.length - 1, Date.now());
      });
      return send(200, { token, state });
    }

    const who = room => {
      const i = room.managers.findIndex(m => m.token === body.token);
      if (i < 0) throw new game.GameError('You are not in this room');
      return i;
    };

    // Polls only take the lock when a timer has expired.
    if (action === 'state') {
      let room = (await load(code)) || notFound();
      let idx = who(room);
      if (game.tick(structuredClone(room), Date.now())) {
        room = await withLock(code, async () => {
          const fresh = (await load(code)) || notFound();
          if (game.tick(fresh, Date.now())) await save(fresh);
          return fresh;
        });
      }
      return send(200, { state: game.view(room, idx, Date.now()) });
    }

    const state = await withLock(code, async () => {
      const room = (await load(code)) || notFound();
      const idx = who(room), now = Date.now();
      game.tick(room, now);
      if (action === 'start') game.start(room, idx, now);
      else if (action === 'bid') game.bid(room, idx, body.amount, now);
      else if (action === 'choose') game.choose(room, idx, Number(body.option), now);
      else throw new game.GameError('Unknown action');
      await save(room);
      return game.view(room, idx, now);
    });
    send(200, { state });
  } catch (err) {
    if (err instanceof game.GameError) return send(400, { error: err.message });
    console.error(err);
    send(500, { error: 'Server error, try again' });
  }
}

function notFound() { throw new game.GameError('Room not found (or it expired)'); }
