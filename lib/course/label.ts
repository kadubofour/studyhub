import type { Course } from '@/lib/types'

/** A course as a title: its code before its name when it has one ("BIO 101 · Biology"), else its name */
export const courseTitle = (c: Pick<Course, 'name' | 'code'>) => (c.code ? `${c.code} · ${c.name}` : c.name)
