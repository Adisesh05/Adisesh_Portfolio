import { randomBytes } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    topic: text('topic').notNull(),
    notes: text('notes'),
    startAt: timestamp('start_at', { withTimezone: true, mode: 'date' }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true, mode: 'date' }).notNull(),
    status: text('status').notNull().default('confirmed'),
    source: text('source').notNull().default('chatbot'),
    cancelToken: text('cancel_token').notNull().$defaultFn(() => randomBytes(24).toString('hex')),
    meetUrl: text('meet_url'),
    gcalEventId: text('gcal_event_id'),
    remindedAt: timestamp('reminded_at', { withTimezone: true, mode: 'date' }),
    lang: text('lang'),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    // Only confirmed bookings hold a time, so a cancelled slot can be booked again.
    uniqueIndex('bookings_start_confirmed_idx').on(table.startAt).where(sql`${table.status} = 'confirmed'`),
    uniqueIndex('bookings_cancel_token_idx').on(table.cancelToken),
  ],
)

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
})
