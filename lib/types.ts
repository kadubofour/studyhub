export type TaskType = 'assignment' | 'exam' | 'reading' | 'other'
export type Priority = 'low' | 'normal' | 'high'
export type ExamKind = 'quiz' | 'test' | 'midterm' | 'final' | 'practical' | 'oral'
export type ClassKind = 'lecture' | 'lab' | 'tutorial' | 'seminar' | 'other'
export type EditorMode = 'rich' | 'markdown'
export type ThemePref = 'light' | 'dark' | 'system'
export type { AccentName, ContentWidth, FontName, LookName } from './appearance'
import type { AccentName, ContentWidth, FontName, LookName } from './appearance'

export interface Profile {
  id: string
  display_name: string | null
  /** Shown under the name on the profile; both optional */
  school: string | null
  programme: string | null
  /** The avatar's background, one of AVATAR_COLORS */
  avatar_color: string
  timezone: string
  daily_goal_minutes: number
  focus_minutes: number
  short_break_minutes: number
  long_break_minutes: number
  long_break_every: number
  default_editor_mode: EditorMode
  theme: ThemePref
  accent: AccentName
  font: FontName
  look: LookName
  /** How wide the content is: 'focused', 'wide' or 'full' */
  content_width: ContentWidth
  /** Turn maths typed without dollars (x^2) into equations as you type */
  auto_math: boolean
  onboarded: boolean
  /** The student's friend code (8 characters); only new_friend_code() changes it */
  friend_code: string
  /** Whether the student's numbers are shown on friends' and groups' boards */
  show_on_boards: boolean
}
// code: the course's code beside its name (MATH 121), when it has one
export interface Course { id: string; name: string; color: string; code?: string | null }
export interface Task {
  id: string; course_id: string | null; title: string; type: TaskType
  due_at: string | null; priority: Priority; done_at: string | null; created_at: string
  /** Only exams have these (all optional): see lib/exams.ts */
  exam_kind?: ExamKind | null; duration_min?: number | null; location?: string | null; covers?: string | null; weight_pct?: number | null
}
export interface ClassSlot {
  id: string; course_id: string; day_of_week: number; start_time: string; end_time: string
  location: string | null; kind: ClassKind
}
export interface Notebook { id: string; name: string; created_at?: string; /** The student's General notebook, where what was made without choosing one goes; it cannot be deleted */ is_default?: boolean; /** the course it belongs to, whose colour it takes */ course_id?: string | null }
export interface NoteSummary { id: string; course_id: string | null; title: string; updated_at: string; notebook_id?: string | null; /** The start of the note's text (lists only; not in search results) */ preview?: string | null }
export interface Note extends NoteSummary { content_md: string; /** Pen and highlighter drawn on the note, in the note's own coordinates (see lib/markup/ink) */ ink?: import('./markup/marks').Mark[] }
export interface Deck { id: string; course_id: string | null; name: string; created_at?: string; notebook_id?: string | null }
export interface DeckWithDue extends Deck { due: number; total: number }
export interface Card {
  id: string; deck_id: string; front: string; back: string; due_at: string
  interval_days: number; ease: number; reps: number; lapses: number
}
export interface Review { id: string; card_id: string; rating: 1 | 2 | 3 | 4; reviewed_at: string }
export interface FocusSession { id: string; started_at: string; ended_at: string; minutes: number; completed: boolean }
export type { Question, QuestionType, AnswerRecord, Quiz, QuizAttempt } from './quiz/types'
