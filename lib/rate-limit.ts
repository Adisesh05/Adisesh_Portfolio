// Small in-memory sliding-window limiter. Enough to blunt accidental floods and casual abuse
// on a single instance; swap for a shared store (e.g. Redis) if the app scales horizontally.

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

