'use client'
import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { COURSE_COLORS } from '@/lib/colors'
import { cleanCode, createCourse, updateCourse } from '@/lib/data/courses'
import { supabase } from '@/lib/supabase/client'
import { useToast } from '@/components/providers/ToastProvider'
import type { Course } from '@/lib/types'

// Makes a course, or changes one's name, code and colour. `course` null is a new one (its colour is `newColor`).
// The form is cleared each time it opens, so give it a key that changes with the course being edited.
export function CourseFormDialog({ open, course, newColor, onClose, onSaved, onDelete }: {
  open: boolean; course: Course | null; newColor?: string; onClose: () => void; onSaved: (c: Course) => void; onDelete?: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState(course?.name ?? '')
  const [code, setCode] = useState(course?.code ?? '')
  const [color, setColor] = useState(course?.color ?? newColor ?? COURSE_COLORS[0])
  const [saving, setSaving] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const clean = name.trim()
    if (!clean || saving) return
    setSaving(true)
    try {
      if (!course) onSaved(await createCourse(supabase(), { name: clean, color, code }))
      else {
        // an empty code takes the code away; it is only sent when it changed, so a database without the column still renames
        const patch: Partial<Omit<Course, 'id'>> = { name: clean, color, ...(cleanCode(code) !== (course.code ?? null) ? { code: cleanCode(code) } : {}) }
        await updateCourse(supabase(), course.id, patch)
        onSaved({ ...course, name: clean, color, code: 'code' in patch ? patch.code : course.code })
      }
      onClose()
    } catch { toast('Couldn\'t save.') } finally { setSaving(false) }
  }

  return (
    <Dialog open={open} onClose={onClose} title={course ? 'Edit course' : 'New course'}>
      <form onSubmit={save} className="space-y-3">
        <label className="field"><span>Name</span><input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Biology" maxLength={80} /></label>
        <label className="field"><span>Course code <span className="font-normal text-muted">(optional)</span></span><input value={code} onChange={e => setCode(e.target.value)} placeholder="BIO 101" maxLength={20} /></label>
        <div className="flex gap-2" role="radiogroup" aria-label="Color">
          {COURSE_COLORS.map(c => (
            <button type="button" key={c} role="radio" aria-checked={color === c} aria-label={c} onClick={() => setColor(c)}
              className={`size-6 rounded-full ${color === c ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''}`} style={{ background: c }} />
          ))}
        </div>
        <div className="flex justify-between gap-2 pt-2">
          {course && onDelete ? <button type="button" className="btn text-danger" onClick={onDelete}>Delete</button> : <span />}
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button className="btn-primary" disabled={saving || !name.trim()}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </form>
    </Dialog>
  )
}
