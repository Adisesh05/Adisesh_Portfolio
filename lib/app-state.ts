import { pool } from '@/lib/db'

export async function getState(key: string): Promise<{ value: string; updatedAt: Date } | null> {
  const { rows } = await pool.query('select value, updated_at from app_state where key = $1', [key])
  return rows[0] ? { value: rows[0].value as string, updatedAt: rows[0].updated_at as Date } : null
}

export async function setState(key: string, value: string) {
  await pool.query(
    'insert into app_state (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value, updated_at = now()',
    [key, value],
  )
}
