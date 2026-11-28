import { describe, it, expect, vi } from 'vitest'
import { cleanCode, withCode } from '@/lib/data/courseCode'
import { courseTitle } from '@/lib/course/label'
import { createCourse, listCourses, updateCourse } from '@/lib/data/courses'

vi.mock('@/lib/course/events', () => ({ announceCoursesChanged: vi.fn(), announceTimetableChanged: vi.fn() }))

describe('cleanCode', () => {
  it('trims a code, cuts it at 20 characters, and makes an empty one nothing', () => {
    expect(cleanCode('  MATH 121 ')).toBe('MATH 121')
    expect(cleanCode('x'.repeat(30))).toHaveLength(20)
    expect(cleanCode('   ')).toBeNull()
    expect(cleanCode('')).toBeNull()
    expect(cleanCode(undefined)).toBeNull()
  })
})

describe('courseTitle', () => {
  it('puts the code before the name, when there is one', () => {
    expect(courseTitle({ name: 'Sets and Logic', code: 'MATH 121' })).toBe('MATH 121 · Sets and Logic')
    expect(courseTitle({ name: 'Biology', code: null })).toBe('Biology')
    expect(courseTitle({ name: 'Biology' })).toBe('Biology')
  })
})

describe('withCode', () => {
  it('reads with the code', async () => {
    const read = vi.fn(async (_cols: string) => ({ data: [{ id: 'c1' }], error: null }))
    expect(await withCode(read)).toEqual([{ id: 'c1' }])
    expect(read).toHaveBeenCalledWith('id,name,color,code')
  })
  it('reads again without it from a database that has no such column yet', async () => {
    const read = vi.fn(async (cols: string) => (cols.includes('code') ? { data: null, error: { message: 'column courses.code does not exist' } } : { data: [{ id: 'c1' }], error: null }))
    expect(await withCode(read as never)).toEqual([{ id: 'c1' }])
    expect(read).toHaveBeenLastCalledWith('id,name,color')
  })
  it('passes any other failure on', async () => {
    await expect(withCode(async () => ({ data: null, error: { message: 'JWT expired' } }) as never)).rejects.toBeTruthy()
  })
})

// A stand-in for the query builder: records what was written
const builder = (rows: unknown, error: { message: string } | null = null) => {
  const calls: { insert?: unknown; update?: unknown; select?: string } = {}
  const b: Record<string, unknown> = {}
  b.select = (c: string) => { calls.select = c; return b }
  b.insert = (v: unknown) => { calls.insert = v; return b }
  b.update = (v: unknown) => { calls.update = v; return b }
  b.eq = () => b; b.order = () => b
  b.single = () => b
  b.then = (res: (v: unknown) => unknown) => res({ data: rows, error })
  return { b, calls }
}

describe('course data with a code', () => {
  it('lists courses with their codes', async () => {
    const { b, calls } = builder([{ id: 'c1', name: 'Sets', color: '#111111', code: 'MATH 121' }])
    const out = await listCourses({ from: () => b } as never)
    expect(calls.select).toBe('id,name,color,code')
    expect(out[0].code).toBe('MATH 121')
  })
  it('makes a course with a trimmed code, and touches no code at all when there is none', async () => {
    const withIt = builder({ id: 'c1', name: 'Sets', color: '#111111', code: 'MATH 121' })
    await createCourse({ from: () => withIt.b } as never, { name: 'Sets', color: '#111111', code: ' MATH 121 ' })
    expect(withIt.calls.insert).toEqual({ name: 'Sets', color: '#111111', code: 'MATH 121' })
    const without = builder({ id: 'c2', name: 'Bio', color: '#111111' })
    await createCourse({ from: () => without.b } as never, { name: 'Bio', color: '#111111', code: '  ' })
    expect(without.calls.insert).toEqual({ name: 'Bio', color: '#111111' }) // a database without the column still takes it
  })
  it('changes a name and a code, and clears a code with null', async () => {
    const one = builder(null)
    await updateCourse({ from: () => one.b } as never, 'c1', { name: 'Sets and Logic', code: 'MATH 121' })
    expect(one.calls.update).toEqual({ name: 'Sets and Logic', code: 'MATH 121' })
    const two = builder(null)
    await updateCourse({ from: () => two.b } as never, 'c1', { code: null })
    expect(two.calls.update).toEqual({ code: null })
  })
})
