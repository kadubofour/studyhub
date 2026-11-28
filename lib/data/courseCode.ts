import type { PostgrestError } from '@supabase/supabase-js'
import { must } from './util'

// The course code: a course's code beside its name (MATH 121). Kept apart from the rest of the course data so the server can use it too.
export const COURSE_COLS = 'id,name,color,code'
const COLS_WITHOUT_CODE = 'id,name,color'

/** Reads courses with their codes. A database that has not had the course-code migration yet has no such column: courses then read without it, instead of not at all. */
export async function withCode<T>(read: (cols: string) => PromiseLike<{ data: unknown; error: PostgrestError | null }>): Promise<T> {
  const first = await read(COURSE_COLS)
  if (first.error && /\bcode\b/.test(first.error.message)) return must(await read(COLS_WITHOUT_CODE) as { data: T | null; error: PostgrestError | null })
  return must(first as { data: T | null; error: PostgrestError | null })
}

/** What a course's code is saved as: trimmed, and nothing at all when it is empty */
export const cleanCode = (code: string | null | undefined): string | null => code?.trim().slice(0, 20) || null
