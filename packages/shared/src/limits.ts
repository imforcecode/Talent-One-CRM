// Input limits used by every form, on web and phone. The server checks the
// same limits; these keep people from pasting a novel into a name field.

export const LIMITS = {
  name: 80,
  email: 254,
  phone: 20,
  title: 80,
  company: 120,
  short: 120,
  subject: 150,
  url: 300,
  note: 2000,
  message: 5000,
  search: 100,
  money: 12,
  count: 6,
} as const

/** Keeps digits only: for counts, amounts and phone-number keypads. */
export const digitsOnly = (v: string, max: number = LIMITS.money) => v.replace(/\D/g, '').slice(0, max)

/** Phone numbers: digits, one leading +, spaces. */
export const phoneChars = (v: string) => v.replace(/[^\d+ ]/g, '').replace(/(?!^)\+/g, '').replace(/ {2,}/g, ' ').slice(0, LIMITS.phone)

/** Removes control characters and trims to a length. */
export const cleanText = (v: string, max: number) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, max)

export const isEmail = (v: string) => v.length <= LIMITS.email && /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}$/i.test(v)

/** Only https links, never javascript: or data: links. */
export const isSafeUrl = (v: string) => {
  if (v.length > LIMITS.url) return false
  try { const u = new URL(v); return u.protocol === 'https:' } catch { return false }
}
