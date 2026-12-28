// Rate limiting. The shared limiter keeps counters in the database so every serverless instance sees
// the same numbers; the in-memory one is the fallback if the database cannot be reached.
import { createHash } from 'node:crypto'
import { pool } from '@/lib/db'

const SHARED_SQL = `
  insert into rate_limits as r (key, window_start, hits) values ($1, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => $2::double precision) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => $2::double precision) then now() else r.window_start end
  returning hits`

/** Counts one hit in a fixed window shared by all instances. Returns false once the limit is passed. */
export async function checkRateLimitShared(key: string, limit: number, windowMs: number) {
  const hashed = createHash('sha256').update(key).digest('hex').slice(0, 32)
  try {
    const { rows } = await pool.query(SHARED_SQL, [hashed, windowMs / 1000])
    if (Math.random() < 0.01) {
      void pool.query("delete from rate_limits where window_start < now() - interval '1 day'").catch(() => {})
    }
    return Number(rows[0]?.hits ?? 1) <= limit
  } catch {
    return checkRateLimit(key, limit, windowMs)
  }
}


type Bucket = { hits: number[] }

const buckets = new Map<string, Bucket>()

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  const bucket = buckets.get(key) ?? { hits: [] }
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs)

  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket)
    return false
  }

  bucket.hits.push(now)
  buckets.set(key, bucket)

  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (v.hits.every((t) => now - t >= windowMs)) buckets.delete(k)
    }
  }

  return true
}

