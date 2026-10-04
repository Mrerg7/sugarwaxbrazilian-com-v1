interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
}

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  // CSP kept permissive enough for Astro inline scripts + CF beacon, no external JS otherwise.
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' https://imagedelivery.net data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com https://static.cloudflareinsights.com; font-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto:",
};

// Naive in-memory rate limit (per-isolate, best-effort on free plan).
const hits = new Map<string, { count: number; reset: number }>();
function rateLimited(ip: string, limit = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now > rec.reset) {
    hits.set(ip, { count: 1, reset: now + windowMs });
    return false;
  }
  rec.count += 1;
  return rec.count > limit;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS,
    },
  });
}

function withSecurity(res: Response): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!out.headers.has(k)) out.headers.set(k, v);
  }
  return out;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 1) Canonical: www -> apex (301)
    if (url.hostname === 'www.sugarwaxbrazilian.com') {
      url.hostname = 'sugarwaxbrazilian.com';
      return Response.redirect(url.href, 301);
    }

    // 2) Health check (free-plan observability)
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json({ ok: true, service: 'sugarwaxbrazilian-com-v1', time: new Date().toISOString() });
    }

    // 3) Offer / contact intake (serverless function, Workers free plan — no KV/D1 required).
    //    Validates, rate-limits, and returns a tracking id. Wire to email/queue later via
    //    a `MAIL` binding or webhook without changing the frontend contract.
    if ((url.pathname === '/api/offer' || url.pathname === '/api/contact') && request.method === 'POST') {
      const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
      if (rateLimited(ip)) {
        return json({ ok: false, error: 'Too many requests. Please try again in a minute.' }, 429);
      }
      let body: Record<string, unknown> = {};
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return json({ ok: false, error: 'Invalid JSON body.' }, 400);
      }
      const name = String(body.name ?? '').trim().slice(0, 120);
      const email = String(body.email ?? '').trim().slice(0, 160);
      const type = String(body.type ?? 'offer').slice(0, 20); // offer | buy-now | agent
      const amount = Number(body.amount ?? 0);
      const message = String(body.message ?? '').trim().slice(0, 2000);
      const website = String(body.website ?? '').trim(); // honeypot

      if (website) return json({ ok: true, id: 'queued' }); // silent bot pass
      if (name.length < 2) return json({ ok: false, error: 'Please provide your name.' }, 400);
      if (!isValidEmail(email)) return json({ ok: false, error: 'Please provide a valid email.' }, 400);
      if ((type === 'offer' || type === 'buy-now') && (!Number.isFinite(amount) || amount < 100)) {
        return json({ ok: false, error: 'Offer must be at least $100.' }, 400);
      }
      if (message.length < 5) return json({ ok: false, error: 'Please add a short message.' }, 400);

      const id = `swb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      // Free-plan note: log for `wrangler tail`; attach email/queue sender here later.
      console.log(JSON.stringify({ event: 'inquiry', id, type, name, email, amount, path: url.pathname }));
      return json({ ok: true, id, next: 'mailto', mailto: 'sales@desertrich.com' });
    }

    // 4) Static assets with security headers
    if (request.method === 'GET' || request.method === 'HEAD') {
      const res = await env.ASSETS.fetch(request);
      return withSecurity(res);
    }

    return json({ ok: false, error: 'Method not allowed.' }, 405);
  },
};
