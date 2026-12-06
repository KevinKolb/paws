// Paws media gate (Cloudflare Worker "paws-media-gate", bound to the private R2 bucket "paws-media").
// Adapted from bab-media-gate in boring-ass-books. Deploys are manual (Kevin).
//
//   GET  /naps/<slug>/<NNN>.mp3      public   a finished nap, cleaned audio      (R2 key naps/<slug>/<NNN>.mp3)
//   GET  /naps/<slug>/<NNN>.mp4      public   the same nap as video               (R2 key naps/<slug>/<NNN>.mp4)
//   GET  /samples/<slug>.mp4|.mp3    public   short samples for review            (R2 key samples/<slug>.*)
//        add ?dl=1 to download instead of streaming (only when DOWNLOADS is on)
//   PUT  /put/<r2 key>               farm     upload; needs  Authorization: Bearer <UPLOAD_SECRET>
//
// Settings on the Worker (Settings > Variables and Secrets):
//   Binding  MEDIA          R2 bucket  paws-media
//   Secret   UPLOAD_SECRET  long random text; the farm computers use it to upload
// Cloudflare's free plan refuses uploads over 100 MB. Nap audio (64 kbit/s mono) is about 29 MB an hour, so it fits.
// Site video does not: at 720p and ~0.8 Mbit/s an hour is ~360 MB, so the farm uploads video naps of 15 minutes or less.
//
// Supporter codes (ad-free downloads) can come later from the bedtime-code logic in bab-media-gate.

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, HEAD, PUT, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type, range',
  'access-control-expose-headers': 'content-length, content-range, accept-ranges',
};

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'content-type': 'application/json' } });

// Free streaming from day one. Downloads stay off until supporter codes exist.
const FREE_STREAMING = true;
const DOWNLOADS = false;

const TYPES = { mp3: 'audio/mpeg', mp4: 'video/mp4', jpg: 'image/jpeg' };

async function serve(env, req, key, cache, download) {
  const head = await env.MEDIA.head(key);
  if (!head) return json({ error: 'not found' }, 404);
  const size = head.size;
  const h = new Headers(CORS);
  h.set('content-type', TYPES[key.split('.').pop()] || 'application/octet-stream');
  h.set('accept-ranges', 'bytes');
  h.set('cache-control', cache);
  h.set('etag', head.httpEtag);
  if (download) h.set('content-disposition', `attachment; filename="paws-${key.split('/').slice(1).join('-')}"`);

  // Only answer with a partial response when the browser actually sent a Range header.
  const m = (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] !== '' || m[2] !== '')) {
    let start, end;
    if (m[1] === '') { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
    else { start = parseInt(m[1], 10); end = m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1); }
    if (start >= size || start > end) {
      h.set('content-range', `bytes */${size}`);
      return new Response(null, { status: 416, headers: h });
    }
    h.set('content-range', `bytes ${start}-${end}/${size}`);
    h.set('content-length', String(end - start + 1));
    if (req.method === 'HEAD') return new Response(null, { status: 206, headers: h });
    const obj = await env.MEDIA.get(key, { range: { offset: start, length: end - start + 1 } });
    return new Response(obj.body, { status: 206, headers: h });
  }

  h.set('content-length', String(size));
  if (req.method === 'HEAD') return new Response(null, { status: 200, headers: h });
  const obj = await env.MEDIA.get(key);
  return new Response(obj.body, { status: 200, headers: h });
}

const KEY = /^naps\/[a-z0-9-]+\/[0-9]{3}\.(mp3|mp4)$|^samples\/[a-z0-9-]+\.(mp3|mp4)$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = decodeURIComponent(url.pathname);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    if (req.method === 'PUT' && path.startsWith('/put/')) {
      if (!env.UPLOAD_SECRET || req.headers.get('authorization') !== `Bearer ${env.UPLOAD_SECRET}`) return json({ error: 'forbidden' }, 403);
      const key = path.slice(5);
      if (!KEY.test(key)) return json({ error: 'bad key' }, 400);
      await env.MEDIA.put(key, req.body, { httpMetadata: { contentType: TYPES[key.split('.').pop()] } });
      return json({ ok: true, key });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return json({ error: 'method not allowed' }, 405);

    const key = path.slice(1);
    if (KEY.test(key)) {
      const dl = url.searchParams.get('dl') === '1';
      if (dl && !DOWNLOADS) return json({ error: 'Downloads are not available yet.' }, 403);
      if (!FREE_STREAMING) return json({ error: 'Streaming is paused.' }, 403);
      return serve(env, req, key, key.startsWith('samples/') ? 'public, max-age=3600' : 'public, max-age=86400', dl);
    }

    return json({ error: 'not found' }, 404);
  },
};
