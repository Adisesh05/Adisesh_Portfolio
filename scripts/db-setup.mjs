// Applies db/schema.sql to the database in DATABASE_URL and checks it works.
// Usage: node --env-file=.env.local scripts/db-setup.mjs
import { readFileSync } from 'node:fs'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}

const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  await client.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  const tables = await client.query("select table_name from information_schema.tables where table_schema = 'public' order by 1")
  console.log('Tables:', tables.rows.map((row) => row.table_name).join(', '))

  // Round trip: write a row, read it back, remove it.
  const probe = await client.query(
    "insert into bookings (name, email, topic, start_at, end_at, status) values ('Setup check', 'setup@example.com', 'schema check', now() + interval '400 days', now() + interval '400 days 30 minutes', 'confirmed') returning id, cancel_token",
  )
  const back = await client.query('select count(*)::int as n from bookings where id = $1', [probe.rows[0].id])
  await client.query('delete from bookings where id = $1', [probe.rows[0].id])
  console.log(back.rows[0].n === 1 ? 'Write, read and delete all work.' : 'Round trip failed.')
} finally {
  await client.end()
}
