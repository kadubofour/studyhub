import type { SupabaseClient } from '@supabase/supabase-js'
import type { Course } from '../types'
import { announceCoursesChanged, announceTimetableChanged } from '@/lib/course/events'
import { check, must } from './util'
import { cleanCode, withCode } from './courseCode'

export { cleanCode, withCode }

export async function listCourses(sb: SupabaseClient): Promise<Course[]> {
  return (await withCode<Course[] | null>(cols => sb.from('courses').select(cols).order('created_at'))) ?? []
}

export async function createCourse(sb: SupabaseClient, input: { name: string; color: string; code?: string | null }): Promise<Course> {
  const code = cleanCode(input.code)
  const row = { name: input.name, color: input.color, ...(code ? { code } : {}) } // no code column is touched when there is none
  const course = await withCode<Course>(cols => sb.from('courses').insert(row).select(cols).single())
  announceCoursesChanged()
  return course
}

export async function updateCourse(sb: SupabaseClient, id: string, patch: Partial<Omit<Course, 'id'>>): Promise<void> {
  check(await sb.from('courses').update(patch).eq('id', id))
  announceCoursesChanged()
}

export async function deleteCourse(sb: SupabaseClient, id: string, opts: { deleteContents: boolean }): Promise<void> {
  if (opts.deleteContents) {
    for (const table of ['tasks', 'notes', 'decks'] as const) {
      check(await sb.from(table).delete().eq('course_id', id))
    }
  }
  // tasks/notes/decks: ON DELETE SET NULL; classes: ON DELETE CASCADE
  check(await sb.from('courses').delete().eq('id', id))
  announceCoursesChanged()
  announceTimetableChanged() // its classes went with it
}
