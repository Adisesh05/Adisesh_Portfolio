import { connection } from 'next/server'
import { ConnectPanel } from '@/components/connect-panel'
import { getAvailableSlots } from '@/lib/bookings'
import { dateKeyFor, scheduling } from '@/lib/scheduling'

export async function ConnectSection() {
  await connection()

  let slots: Awaited<ReturnType<typeof getAvailableSlots>> = []
  let calendarUnavailable = false
  try {
    slots = await getAvailableSlots(scheduling.searchDays)
  } catch (error) {
    calendarUnavailable = true
    console.log('[portfolio] Could not load schedule slots:', error instanceof Error ? error.message : error)
  }

  return <ConnectPanel slots={slots} todayKey={dateKeyFor(Date.now())} calendarUnavailable={calendarUnavailable} />
}
