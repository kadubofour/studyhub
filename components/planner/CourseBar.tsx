'use client'
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { CourseFormDialog } from '@/components/course/CourseFormDialog'
import { COURSE_COLORS } from '@/lib/colors'
import { deleteCourse } from '@/lib/data/courses'
import { supabase } from '@/lib/supabase/client'
import { useToast } from '@/components/providers/ToastProvider'
import type { Course } from '@/lib/types'
import { useEdgeFade } from '@/lib/ui/useEdgeFade'

// `unsorted` adds an "Unsorted" chip for what is in no course (the Library); while it is active no course chip is
export function CourseBar({ courses, selected, onSelect, onChange, unsorted }: {
  courses: Course[]; selected: string | null; onSelect: (id: string | null) => void; onChange: (c: Course[]) => void
  unsorted?: { active: boolean; onClick: () => void }
}) {
  const none = !!unsorted?.active
  const { ref: rowRef, more: rowMore } = useEdgeFade<HTMLDivElement>()
  const toast = useToast()
  const [editing, setEditing] = useState<Course | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Course | null>(null)

  const openNew = () => setEditing('new')
  const openEdit = (c: Course) => setEditing(c)

  async function remove(deleteContents: boolean) {
    if (!deleting) return
    try {
      await deleteCourse(supabase(), deleting.id, { deleteContents })
      onChange(courses.filter(c => c.id !== deleting.id))
      if (selected === deleting.id) onSelect(null)
      setDeleting(null); setEditing(null)
    } catch { toast('Couldn\'t delete the course.') }
  }

  // Course filters: a coloured square + name; the active one gets a tinted background in its colour (the text stays the normal colour, which is always readable)
  const chip = (active: boolean) => `choice inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition ${active ? 'border-transparent font-medium' : 'border-line bg-raised hover:bg-surface'}`
  const tint = (color: string, active: boolean) => (active ? { background: `color-mix(in srgb, ${color} 16%, transparent)` } : undefined)

  return (
    <div ref={rowRef} data-more={rowMore || undefined} className="no-scrollbar -mx-4 mb-3 flex items-center gap-1.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&>button]:shrink-0 [&>button]:whitespace-nowrap">
      <button className={chip(selected === null && !none)} aria-pressed={selected === null && !none} style={tint('var(--accent)', selected === null && !none)} onClick={() => onSelect(null)}>All</button>
      {unsorted && <button className={chip(none)} aria-pressed={none} style={tint('var(--muted)', none)} onClick={unsorted.onClick}>Unsorted</button>}
      {courses.map(c => (
        <button key={c.id} className={chip(selected === c.id && !none)} aria-pressed={selected === c.id && !none} style={tint(c.color, selected === c.id && !none)} onClick={() => onSelect(c.id)}
          onDoubleClick={() => openEdit(c)} onContextMenu={e => { e.preventDefault(); openEdit(c) }}
          title="Double-click to edit">
          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: c.color }} />{c.code && <span className="text-muted">{c.code}</span>}{c.name}
        </button>
      ))}
      <button className="btn-ghost" onClick={openNew}><Plus size={14} aria-hidden />Course</button>
      {selected && !none && <button className="btn-ghost" onClick={() => openEdit(courses.find(c => c.id === selected)!)}>Edit</button>}

      {editing !== null && (
        <CourseFormDialog key={editing === 'new' ? 'new' : editing.id} open course={editing === 'new' ? null : editing} newColor={COURSE_COLORS[courses.length % COURSE_COLORS.length]}
          onClose={() => setEditing(null)} onDelete={editing === 'new' ? undefined : () => setDeleting(editing)}
          onSaved={c => onChange(editing === 'new' ? [...courses, c] : courses.map(x => (x.id === c.id ? c : x)))} />
      )}

      <Dialog open={deleting !== null} onClose={() => setDeleting(null)} title={`Delete ${deleting?.name ?? 'course'}?`}>
        <p className="mb-4 text-sm text-muted">Its classes will be removed. What should happen to its tasks, decks and notes?</p>
        <div className="flex flex-col gap-2">
          <button className="btn" onClick={() => remove(false)}>Keep them (no course)</button>
          <button className="btn text-danger" onClick={() => remove(true)}>Delete its tasks, decks and notes</button>
          <button className="btn-ghost justify-center" onClick={() => setDeleting(null)}>Cancel</button>
        </div>
      </Dialog>
    </div>
  )
}
