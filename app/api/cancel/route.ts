import { cancelBooking } from '@/lib/bookings'
import { guardJson } from '@/lib/security'

export const maxDuration = 30

export async function POST(request: Request) {
  const gate = await guardJson(request, { name: 'cancel', perClient: 10, global: 60, windowMs: 60 * 60_000, maxBytes: 1_000 })
  if (!gate.ok) return gate.response

  const token = typeof (gate.body as { token?: unknown } | null)?.token === 'string' ? (gate.body as { token: string }).token : ''
  const outcome = await cancelBooking(token)

  if (outcome.ok) return Response.json({ ok: true })
  switch (outcome.error) {
    case 'already_cancelled':
      return Response.json({ error: 'This call was already cancelled.' }, { status: 409 })
    case 'past':
      return Response.json({ error: 'This call has already happened.' }, { status: 409 })
    case 'not_found':
      return Response.json({ error: 'This cancel link is not valid.' }, { status: 404 })
    default:
      return Response.json({ error: 'The call could not be cancelled right now. Please try again shortly.' }, { status: 503 })
  }
}
