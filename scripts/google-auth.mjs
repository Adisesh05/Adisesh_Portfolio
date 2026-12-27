// One-time sign-in that lets the site create Google Meet links and calendar events.
// Usage: node --env-file=.env.local scripts/google-auth.mjs
// Sign in with the Google account that should own the calls. The refresh token is written straight into
// .env.local (never printed). Add http://localhost:53682/callback as an authorised redirect URI first.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createCipheriv, createHash, randomBytes } from 'node:crypto'
import pg from 'pg'

const id = process.env.GOOGLE_CLIENT_ID
const secret = process.env.GOOGLE_CLIENT_SECRET
if (!id || !secret) {
  console.error('Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local first.')
  process.exit(1)
}
const redirect = 'http://localhost:53682/callback'
const scope = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/meetings.space.created',
].join(' ')
const url =
  'https://accounts.google.com/o/oauth2/v2/auth?' +
  new URLSearchParams({ client_id: id, redirect_uri: redirect, response_type: 'code', scope, access_type: 'offline', prompt: 'consent' })

console.log('\nOpen this link, sign in with the account that should host the calls, and allow access:\n\n' + url + '\n')

const server = createServer(async (req, res) => {
  const u = new URL(req.url, redirect)
  if (u.pathname !== '/callback') return res.writeHead(404).end()
  const code = u.searchParams.get('code')
  if (!code) return res.writeHead(400).end('No code received.')
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: redirect, grant_type: 'authorization_code' }),
    })
    const data = await r.json()
    if (!data.refresh_token) throw new Error(data.error_description || 'Google returned no refresh token')
    let env = readFileSync('.env.local', 'utf8')
    env = env.replace(/^GOOGLE_REFRESH_TOKEN=.*\r?\n?/m, '')
    if (!env.endsWith('\n')) env += '\n'
    writeFileSync('.env.local', env + `GOOGLE_REFRESH_TOKEN=${data.refresh_token}\n`)
    // Save in the database as well, so the live site picks the new token up without a redeploy.
    if (process.env.DATABASE_URL) {
      const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
      await client.connect()
      const put = 'insert into app_state (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value, updated_at = now()'
      const key = createHash('sha256').update(secret).digest()
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', key, iv)
      const enc = Buffer.concat([cipher.update(data.refresh_token, 'utf8'), cipher.final()])
      const packed = 'enc:' + [iv, cipher.getAuthTag(), enc].map((b) => b.toString('base64')).join('.')
      await client.query(put, ['google_refresh_token', packed])
      await client.query(put, ['google_token_issued_at', new Date().toISOString()])
      await client.query("delete from app_state where key = 'google_renew_notice'")
      await client.end()
      console.log('Saved the token to the database too, so the live site uses it right away.')
    }
    res.end('Done. You can close this tab and go back to the terminal.')
    console.log('Saved GOOGLE_REFRESH_TOKEN to .env.local.')
  } catch (error) {
    res.writeHead(500).end('Failed, see the terminal.')
    console.error('Failed:', error.message)
  } finally {
    server.close()
  }
})
server.listen(53682)
