// Vercel serverless function: GET -> { n }, POST { delta: 1 | -1 } -> { n }
// Stores one number in Upstash Redis (Vercel Marketplace). No names, emails or IPs are kept;
// a hashed IP is held for 10 seconds only to stop rapid repeat clicks.
const crypto = require('crypto');

// Finds the Upstash REST URL/token whatever prefix Vercel gave them
// (KV_REST_API_URL, STORAGE_KV_REST_API_URL, UPSTASH_REDIS_REST_URL, ...).
function findEnv() {
  const env = process.env, keys = Object.keys(env);
  for (const k of keys) {
    let t = null;
    if (/KV_REST_API_URL$/.test(k)) t = k.replace(/URL$/, 'TOKEN');
    else if (/REDIS_REST_URL$/.test(k)) t = k.replace(/URL$/, 'TOKEN');
    if (t && env[k] && env[t]) return [env[k].replace(/\/+$/, ''), env[t]];
  }
  return [null, null];
}
const [URL, TOKEN] = findEnv();
const KEY = 'stemflow:endorse';

async function redis(...parts) {
  const r = await fetch(URL + '/' + parts.map(encodeURIComponent).join('/'), {
    headers: { Authorization: 'Bearer ' + TOKEN },
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL || !TOKEN) {
    // Names only (never values), to help see what Vercel injected.
    const seen = Object.keys(process.env).filter(k => /KV|REDIS|UPSTASH/i.test(k)).sort();
    return res.status(503).json({ error: 'not configured', env_names_seen: seen, vercel_env: process.env.VERCEL_ENV || null });
  }
  try {
    if (req.method === 'GET') {
      const v = await redis('get', KEY);
      return res.status(200).json({ n: Number(v) || 0 });
    }
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      const up = body && Number(body.delta) > 0;
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      const h = crypto.createHash('sha256').update('stemflow:' + ip).digest('hex').slice(0, 16);
      const ok = await redis('set', 'stemflow:rl:' + h, '1', 'EX', '10', 'NX');
      if (ok !== 'OK') {
        const v = await redis('get', KEY);
        return res.status(429).json({ n: Number(v) || 0 });
      }
      let n = await redis(up ? 'incr' : 'decr', KEY);
      if (n < 0) { await redis('set', KEY, '0'); n = 0; }
      return res.status(200).json({ n });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(502).json({ error: 'storage unavailable' });
  }
};
