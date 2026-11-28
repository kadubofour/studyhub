const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** The course a message names ("teach me math 121", "the Biology notes", "BIO 101"): the one whose whole name or code is in it, the longest if several.
 *  Names and codes under 3 letters are not matched. */
export function courseNamed<T extends { id: string; name: string; code?: string | null }>(message: string, courses: T[]): T | null {
  const said = ` ${plain(message)} `
  let best: T | null = null
  let bestLength = 0
  for (const c of courses) {
    for (const said_ of [c.name, c.code ?? '']) {
      const name = plain(said_)
      if (name.length < 3 || !said.includes(` ${name} `)) continue
      if (!best || name.length > bestLength) { best = c; bestLength = name.length }
    }
  }
  return best
}
