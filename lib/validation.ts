import { z } from 'zod'

// No commas, quotes, angle brackets or whitespace: a comma in the local part would make a mail
// library treat one field as several recipients.
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

export const emailField = z.string().trim().max(160).regex(EMAIL, 'Enter a valid email address')

// Single-line text: control characters (including line breaks) never belong in names or subjects.
export const singleLine = (min: number, max: number, minMessage: string) =>
  z
    .string()
    .trim()
    .min(min, minMessage)
    .max(max)
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), 'Remove line breaks and special characters')

export function fieldErrorsFrom(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = typeof issue.path[0] === 'string' ? issue.path[0] : 'form'
    if (!fieldErrors[key]) fieldErrors[key] = issue.message
  }
  return fieldErrors
}
