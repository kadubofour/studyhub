import { describe, it, expect } from 'vitest'
import { courseNamed } from '@/lib/ai/courseNamed'

const courses = [{ id: 'm', name: 'MATH 121' }, { id: 'b', name: 'Biology' }, { id: 'bi', name: 'Biology II' }, { id: 'x', name: 'IT' }, { id: 'c', name: 'Café Studies' }]

describe('the course a message names', () => {
  it('finds it by its whole name, in any case and punctuation', () => {
    expect(courseNamed('you should be teaching math 121', courses)?.id).toBe('m')
    expect(courseNamed('Teach me MATH-121, please!', courses)?.id).toBe('m')
    expect(courseNamed('cafe studies notes', courses)?.id).toBe('c')
  })
  it('takes the longest name when one is inside another', () => {
    expect(courseNamed('start biology II', courses)?.id).toBe('bi')
    expect(courseNamed('start biology', courses)?.id).toBe('b')
  })
  it('needs the whole name as whole words, and ignores very short names', () => {
    expect(courseNamed('mathematics 1210', courses)).toBeNull()
    expect(courseNamed('what is IT about', courses)).toBeNull()
    expect(courseNamed('', courses)).toBeNull()
  })
})

describe('a course named by its code', () => {
  const coded = [{ id: 'm', name: 'Sets and Logic', code: 'MATH 121' }, { id: 'b', name: 'Biology', code: 'BIO 101' }, { id: 'n', name: 'Chemistry', code: null }]
  it('finds it by its code, in any case', () => {
    expect(courseNamed('teach me math-121', coded)?.id).toBe('m')
    expect(courseNamed('the bio 101 slides', coded)?.id).toBe('b')
  })
  it('still finds it by its name, and takes the longer of a name and a code both said', () => {
    expect(courseNamed('start Sets and Logic', coded)?.id).toBe('m')
    expect(courseNamed('BIO 101 Biology', coded)?.id).toBe('b')
  })
  it('does not match a code that is too short, or a course with none', () => {
    expect(courseNamed('what is it', [{ id: 'x', name: 'Intro', code: 'IT' }])).toBeNull()
    expect(courseNamed('start chemistry', coded)?.id).toBe('n')
  })
})
