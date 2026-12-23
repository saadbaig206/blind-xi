// Upstash Redis (REST) on Vercel; plain memory when running locally.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL = 60 * 60 * 6; // rooms expire after 6 idle hours

const memory = new Map();
const locks = new Map();

async function redis(...cmd) {
  const res = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(cmd),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(`Redis: ${data.error || res.status}`);
  return data.result;
}

export const configured = () => Boolean(URL_ && TOKEN) || !process.env.VERCEL;

export async function load(code) {
  if (!URL_) return memory.has(code) ? JSON.parse(memory.get(code)) : null;
  const raw = await redis('GET', `bxi:${code}`);
  return raw ? JSON.parse(raw) : null;
}

export async function save(room) {
  const raw = JSON.stringify(room);
  if (!URL_) return void memory.set(room.code, raw);
  await redis('SET', `bxi:${room.code}`, raw, 'EX', TTL);
}

// One writer per room at a time, so simultaneous bids are never lost.
export async function withLock(code, fn) {
  if (!URL_) {
    const prev = locks.get(code) || Promise.resolve();
    const run = prev.then(fn, fn);
    locks.set(code, run.catch(() => {}));
    return run;
  }
  const key = `bxi:lock:${code}`, id = crypto.randomUUID();
  for (let i = 0; i < 60; i++) {
    if (await redis('SET', key, id, 'NX', 'PX', 5000)) {
      try { return await fn(); }
      finally {
        await redis('EVAL', "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) end return 0", 1, key, id);
      }
    }
    await new Promise(r => setTimeout(r, 80));
  }
  throw new Error('Room is busy, try again');
}
