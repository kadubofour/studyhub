import { fileKind } from './fileKind'
import type { MaterialKind } from '@/lib/data/materials'

// Taking in a whole folder (or several files at once): the files found with where they were, and which of them can be kept.

export type Found = { file: File; path: string } // path: where the file was, from the folder that was chosen, e.g. "Biology/Week 3/slides.pdf"
export type Keepable = { file: File; kind: MaterialKind; path: string }
export type Skipped = { path: string; why: string }

export const MAX_FOLDER_FILES = 100 // kept from one folder at a time
export const MAX_FILE_BYTES = 25 * 1024 * 1024 // what the files bucket takes
const MAX_ENTRIES = 2000 // looked at in one dropped folder, so a folder with a whole drive in it cannot freeze the page

/** The files of a chosen folder (or of a multiple choice), with where each was */
export const fromFileList = (list: FileList | File[]): Found[] =>
  Array.from(list).map(file => ({ file, path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name }))

/** The entries of what was dropped, taken at once: they are gone when the drop's event has finished */
export const entriesOf = (dt: DataTransfer): FileSystemEntry[] =>
  Array.from(dt.items ?? []).flatMap(i => (i.kind === 'file' ? [i.webkitGetAsEntry?.() ?? null] : [])).filter((e): e is FileSystemEntry => !!e)

export const hasFolder = (entries: FileSystemEntry[]) => entries.some(e => e.isDirectory)

const fileOf = (e: FileSystemFileEntry) => new Promise<File>((res, rej) => e.file(res, rej))
const batchOf = (r: FileSystemDirectoryReader) => new Promise<FileSystemEntry[]>((res, rej) => r.readEntries(res, rej))

/** Every file inside what was dropped, folders opened all the way down. A folder that cannot be read is skipped, not fatal. */
export async function readEntries(entries: FileSystemEntry[]): Promise<Found[]> {
  const out: Found[] = []
  let seen = 0
  async function walk(e: FileSystemEntry, base: string): Promise<void> {
    if (seen++ >= MAX_ENTRIES) return
    const path = base ? `${base}/${e.name}` : e.name
    if (e.isFile) {
      try { out.push({ file: await fileOf(e as FileSystemFileEntry), path }) } catch { /* a file that cannot be read is left out */ }
    } else if (e.isDirectory) {
      const reader = (e as FileSystemDirectoryEntry).createReader()
      try {
        // readEntries gives a batch at a time (about a hundred): ask again until it is empty
        for (let batch = await batchOf(reader); batch.length; batch = await batchOf(reader)) for (const child of batch) await walk(child, path)
      } catch { /* a folder that cannot be read is left out */ }
    }
  }
  for (const e of entries) await walk(e, '')
  return out
}

const HIDDEN = /(^|\/)(\.[^/]*|~\$[^/]*|Thumbs\.db|desktop\.ini)(\/|$)/i // .DS_Store, anything in a .git folder, Office's lock files, Windows' leftovers
const OLD = /\.(doc|ppt)$/i

/** Which of the files can be kept in the Library, and why the others cannot. Hidden and leftover files are dropped without a mention. */
export function sortFound(found: Found[]): { keep: Keepable[]; skipped: Skipped[] } {
  const keep: Keepable[] = []
  const skipped: Skipped[] = []
  for (const { file, path } of found) {
    if (HIDDEN.test(path)) continue
    const kind = fileKind(file)
    if (!kind) { skipped.push({ path, why: OLD.test(file.name) ? `old ${OLD.exec(file.name)![0]} files can't be read; save as ${OLD.exec(file.name)![0]}x` : 'not a file Studyhub can keep' }); continue }
    if (kind === 'audio') { skipped.push({ path, why: 'recordings go through Lectures' }); continue }
    if (file.size === 0) { skipped.push({ path, why: 'empty' }); continue }
    if (file.size > MAX_FILE_BYTES) { skipped.push({ path, why: 'over 25 MB' }); continue }
    if (keep.length >= MAX_FOLDER_FILES) { skipped.push({ path, why: `over the limit of ${MAX_FOLDER_FILES} at a time` }); continue }
    keep.push({ file, kind, path })
  }
  return { keep, skipped }
}

/** The name of the folder that was chosen, for the dialog: the first folder in the paths, else null (a handful of single files) */
export const folderName = (found: Found[]): string | null => {
  const first = found.find(f => f.path.includes('/'))?.path.split('/')[0]
  return first ?? null
}
