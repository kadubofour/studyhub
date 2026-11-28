// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'

const createCourse = vi.fn(async (_sb: unknown, input: { name: string; color: string; code?: string | null }) => ({ id: 'new', ...input }))
const updateCourse = vi.fn(async (..._a: unknown[]) => {})
vi.mock('@/lib/supabase/client', () => ({ supabase: () => ({}) }))
vi.mock('@/lib/data/courses', async orig => ({ ...(await orig<object>()), createCourse: (...a: [unknown, { name: string; color: string; code?: string | null }]) => createCourse(...a), updateCourse: (...a: unknown[]) => updateCourse(...a) }))
import { CourseFormDialog } from '@/components/course/CourseFormDialog'
import { ToastProvider } from '@/components/providers/ToastProvider'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
})
afterEach(() => { cleanup(); createCourse.mockClear(); updateCourse.mockClear() })

const biology = { id: 'c1', name: 'Biology', color: '#1D9E75', code: 'BIO 101' }
const show = (course: typeof biology | null, onSaved = vi.fn(), onClose = vi.fn()) => {
  render(<ToastProvider><CourseFormDialog open course={course} newColor="#BA7517" onClose={onClose} onSaved={onSaved} /></ToastProvider>)
  return { onSaved, onClose }
}
const save = async () => { await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save' })) }) }

describe('CourseFormDialog', () => {
  it('shows the name and the code of the course being edited', () => {
    show(biology)
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Biology')
    expect((screen.getByLabelText(/Course code/) as HTMLInputElement).value).toBe('BIO 101')
  })
  it('renames a course, leaving its code alone because it did not change', async () => {
    const { onSaved, onClose } = show(biology)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '  Cell Biology ' } })
    await save()
    expect(updateCourse).toHaveBeenCalledWith(expect.anything(), 'c1', { name: 'Cell Biology', color: '#1D9E75' })
    expect(onSaved).toHaveBeenCalledWith({ id: 'c1', name: 'Cell Biology', color: '#1D9E75', code: 'BIO 101' })
    expect(onClose).toHaveBeenCalled()
  })
  it('changes the code, and an empty code takes it away', async () => {
    const { onSaved } = show(biology)
    fireEvent.change(screen.getByLabelText(/Course code/), { target: { value: ' BIO 102 ' } })
    await save()
    expect(updateCourse).toHaveBeenLastCalledWith(expect.anything(), 'c1', { name: 'Biology', color: '#1D9E75', code: 'BIO 102' })
    expect(onSaved).toHaveBeenLastCalledWith(expect.objectContaining({ code: 'BIO 102' }))
    cleanup()
    const second = show(biology)
    fireEvent.change(screen.getByLabelText(/Course code/), { target: { value: '   ' } })
    await save()
    expect(updateCourse).toHaveBeenLastCalledWith(expect.anything(), 'c1', { name: 'Biology', color: '#1D9E75', code: null })
    expect(second.onSaved).toHaveBeenCalledWith(expect.objectContaining({ code: null }))
  })
  it('makes a new course with a code, in the colour it was given', async () => {
    const { onSaved } = show(null)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Sets and Logic' } })
    fireEvent.change(screen.getByLabelText(/Course code/), { target: { value: 'MATH 121' } })
    await save()
    expect(createCourse).toHaveBeenCalledWith(expect.anything(), { name: 'Sets and Logic', color: '#BA7517', code: 'MATH 121' })
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'new', code: 'MATH 121' }))
  })
  it('needs a name', () => {
    show(null)
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('says so and stays open when it cannot save', async () => {
    updateCourse.mockRejectedValueOnce(new Error('offline'))
    const { onClose, onSaved } = show(biology)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Cell Biology' } })
    await save()
    expect(onSaved).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByText("Couldn't save.")).toBeTruthy()
  })
})
