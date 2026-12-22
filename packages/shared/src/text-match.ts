// Forgiving text search used by every search box: all the words typed must
// appear, and if nothing matches exactly, small spelling mistakes are allowed.

const fold = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const wordsOf = (v: string) => fold(v).split(/\s+/).filter(Boolean)

/** How many typing mistakes a word of this length may have. Short words and anything with digits must match exactly. */
function allowance(word: string): number {
  if (/\d/.test(word) || word.length < 4) return 0
  return word.length < 8 ? 1 : 2
}

/** Whether `typed` is close to `target`, or to the start of it, so half-typed words match too. */
function isClose(typed: string, target: string): boolean {
  const max = allowance(typed)
  if (max === 0 || typed[0] !== target[0]) return false
  // Edit distance, one row at a time. The last row holds the distance to every prefix of target.
  let row = Array.from({ length: target.length + 1 }, (_, i) => i)
  for (let i = 1; i <= typed.length; i++) {
    const next = [i]
    for (let j = 1; j <= target.length; j++) {
      next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (typed[i - 1] === target[j - 1] ? 0 : 1)))
    }
    row = next
  }
  return Math.min(...row) <= max
}

/**
 * Items whose text holds every word of the query. Spelling is only relaxed
 * when nothing matches as typed, so exact searches never get extra results.
 */
export function searchItems<T>(items: T[], query: string, textOf: (item: T) => (string | undefined)[]): T[] {
  const words = wordsOf(query)
  if (words.length === 0) return items
  const rows = items.map((item) => ({ item, text: fold(textOf(item).filter(Boolean).join(' ')) }))
  const exact = rows.filter((r) => words.every((w) => r.text.includes(w)))
  if (exact.length > 0) return exact.map((r) => r.item)
  return rows
    .filter((r) => {
      const parts = r.text.split(/[^\p{L}\p{N}]+/u)
      return words.every((w) => r.text.includes(w) || parts.some((p) => isClose(w, p)))
    })
    .map((r) => r.item)
}
