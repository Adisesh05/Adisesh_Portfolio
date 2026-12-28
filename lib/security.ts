import { checkRateLimitShared } from '@/lib/rate-limit'

type GuardOptions = {
  name: string
  /** Max requests per client within the window. */
  perClient: number
  /** Max requests across every client within the window: stops forged client IDs from bypassing the per-client cap. */
  global: number
  windowMs: number
  maxBytes: number
}

function deny(status: number, error: string) {
  return Response.json({ error }, { status })
}

// Behind a trusted proxy (Vercel, or TRUST_PROXY=true) the first X-Forwarded-For entry is the real client.
// Anywhere else that header is attacker-controlled, so every caller shares one bucket instead.
function clientKey(request: Request) {
  const trusted = process.env.TRUST_PROXY === 'true' || Boolean(process.env.VERCEL)
  if (!trusted) return 'shared'
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'shared'
}

function sameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return request.headers.get('sec-fetch-site') !== 'cross-site'
  try {
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/**
 * Shared gate for every public POST endpoint: same-origin only, JSON only, size-capped,
 * rate-limited per client and globally. Returns the parsed body, or a Response to send back.
 */
export async function guardJson(
  request: Request,
  options: GuardOptions,
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  if (!sameOrigin(request)) return { ok: false, response: deny(403, 'Request not allowed.') }

  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return { ok: false, response: deny(415, 'Send JSON.') }
  }

  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > options.maxBytes) return { ok: false, response: deny(413, 'Request too large.') }

  const [globalOk, clientOk] = await Promise.all([
    checkRateLimitShared(`${options.name}:global`, options.global, options.windowMs),
    checkRateLimitShared(`${options.name}:${clientKey(request)}`, options.perClient, options.windowMs),
  ])
  if (!globalOk) {
    return { ok: false, response: deny(429, 'This is getting a lot of traffic right now. Please try again in a few minutes.') }
  }
  if (!clientOk) {
    return { ok: false, response: deny(429, 'Too many requests. Please try again in a few minutes.') }
  }

  let text: string
  try {
    text = await request.text()
  } catch {
    return { ok: false, response: deny(400, 'Invalid request.') }
  }
  if (text.length > options.maxBytes) return { ok: false, response: deny(413, 'Request too large.') }

  try {
    return { ok: true, body: JSON.parse(text) }
  } catch {
    return { ok: false, response: deny(400, 'Invalid request.') }
  }
}
