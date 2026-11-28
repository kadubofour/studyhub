import { describe, it, expect } from 'vitest'
import { newUser } from './helpers'

describe('course code', () => {
  it('a course has no code until it is given one, and a code can be set, changed and cleared', async () => {
    const A = await newUser()
    const made = await A.sb.from('courses').insert({ name: 'Sets and Logic', color: '#1D9E75' }).select('id,code').single()
    expect(made.error).toBeNull()
    expect(made.data!.code).toBeNull()
    expect((await A.sb.from('courses').update({ code: 'MATH 121' }).eq('id', made.data!.id)).error).toBeNull()
    expect((await A.sb.from('courses').select('code').eq('id', made.data!.id).single()).data!.code).toBe('MATH 121')
    expect((await A.sb.from('courses').update({ code: null }).eq('id', made.data!.id)).error).toBeNull()
    expect((await A.sb.from('courses').select('code').eq('id', made.data!.id).single()).data!.code).toBeNull()
  })
  it('a code is 1 to 20 characters: an empty one or a long one is refused', async () => {
    const A = await newUser()
    expect((await A.sb.from('courses').insert({ name: 'Bio', color: '#1D9E75', code: '   ' })).error).not.toBeNull()
    expect((await A.sb.from('courses').insert({ name: 'Bio', color: '#1D9E75', code: 'x'.repeat(21) })).error).not.toBeNull()
    expect((await A.sb.from('courses').insert({ name: 'Bio', color: '#1D9E75', code: 'x'.repeat(20) })).error).toBeNull()
  })
  it('two courses can share a code, and another student cannot change it', async () => {
    const A = await newUser(), B = await newUser()
    const one = await A.sb.from('courses').insert({ name: 'Sets', color: '#1D9E75', code: 'MATH 121' }).select('id').single()
    expect((await A.sb.from('courses').insert({ name: 'Sets again', color: '#1D9E75', code: 'MATH 121' })).error).toBeNull()
    await B.sb.from('courses').update({ code: 'HACKED' }).eq('id', one.data!.id)
    expect((await A.sb.from('courses').select('code').eq('id', one.data!.id).single()).data!.code).toBe('MATH 121')
  })
})
