import { describe, it, expect } from 'vitest'
import { MAX_FOLDER_FILES, entriesOf, folderName, fromFileList, hasFolder, readEntries, sortFound, type Found } from '@/lib/import/folderFiles'

const file = (name: string, size = 10, type = '') => { const f = new File(['x'], name, { type }); Object.defineProperty(f, 'size', { value: size }); return f }
const found = (path: string, size = 10): Found => ({ file: file(path.split('/').pop()!, size), path })

// A fake file system, as a dropped folder gives it: files read at once, folders in batches until a read comes back empty
const fileEntry = (name: string, size = 10) => ({ isFile: true, isDirectory: false, name, file: (ok: (f: File) => void) => ok(file(name, size)) }) as unknown as FileSystemFileEntry
const dirEntry = (name: string, children: FileSystemEntry[], batch = 2) => {
  const entry = { isFile: false, isDirectory: true, name, createReader: () => {
    let at = 0
    return { readEntries: (ok: (e: FileSystemEntry[]) => void) => { const out = children.slice(at, at + batch); at += batch; ok(out) } }
  } }
  return entry as unknown as FileSystemDirectoryEntry
}

describe('fromFileList', () => {
  it('keeps where each file was in the chosen folder', () => {
    const f = file('slides.pdf')
    Object.defineProperty(f, 'webkitRelativePath', { value: 'Biology/Week 3/slides.pdf' })
    expect(fromFileList([f, file('loose.txt')]).map(x => x.path)).toEqual(['Biology/Week 3/slides.pdf', 'loose.txt'])
  })
})

describe('readEntries', () => {
  it('opens folders all the way down, reading each in as many batches as it takes', async () => {
    const tree = dirEntry('Biology', [fileEntry('a.pdf'), fileEntry('b.pdf'), dirEntry('Week 3', [fileEntry('c.docx'), fileEntry('d.txt'), fileEntry('e.pptx')]), fileEntry('f.md')])
    expect((await readEntries([tree])).map(f => f.path)).toEqual(['Biology/a.pdf', 'Biology/b.pdf', 'Biology/Week 3/c.docx', 'Biology/Week 3/d.txt', 'Biology/Week 3/e.pptx', 'Biology/f.md'])
  })
  it('takes loose files dropped beside a folder, and leaves out what cannot be read', async () => {
    const broken = { isFile: true, isDirectory: false, name: 'bad.pdf', file: (_ok: unknown, no: (e: Error) => void) => no(new Error('x')) } as unknown as FileSystemFileEntry
    const out = await readEntries([fileEntry('loose.pdf'), dirEntry('Notes', [broken, fileEntry('ok.pdf')])])
    expect(out.map(f => f.path)).toEqual(['loose.pdf', 'Notes/ok.pdf'])
  })
  it('stops looking in a folder with an enormous number of files', async () => {
    const many = dirEntry('Drive', Array.from({ length: 5000 }, (_, i) => fileEntry(`f${i}.pdf`)), 500)
    expect((await readEntries([many])).length).toBeLessThanOrEqual(2000)
  })
})

describe('entriesOf and hasFolder', () => {
  it('reads the entries of what was dropped at once, and sees a folder among them', () => {
    const dt = { items: [{ kind: 'file', webkitGetAsEntry: () => fileEntry('a.pdf') }, { kind: 'file', webkitGetAsEntry: () => dirEntry('D', []) }, { kind: 'string' }] } as unknown as DataTransfer
    const entries = entriesOf(dt)
    expect(entries).toHaveLength(2)
    expect(hasFolder(entries)).toBe(true)
    expect(hasFolder(entries.slice(0, 1))).toBe(false)
  })
  it('copes with a browser that gives no entries', () => {
    expect(entriesOf({ items: [{ kind: 'file' }] } as unknown as DataTransfer)).toEqual([])
    expect(entriesOf({} as DataTransfer)).toEqual([])
  })
})

describe('sortFound', () => {
  it('keeps what Studyhub can keep, saying what kind each is', () => {
    const { keep, skipped } = sortFound([found('a/x.pdf'), found('a/y.docx'), found('a/z.pptx'), found('a/n.txt'), found('a/p.png')])
    expect(keep.map(k => [k.path, k.kind])).toEqual([['a/x.pdf', 'pdf'], ['a/y.docx', 'docx'], ['a/z.pptx', 'pptx'], ['a/n.txt', 'text'], ['a/p.png', 'image']])
    expect(skipped).toEqual([])
  })
  it('leaves out hidden and leftover files without a word', () => {
    const { keep, skipped } = sortFound([found('a/.DS_Store'), found('a/~$draft.docx'), found('a/Thumbs.db'), found('.git/config'), found('a/real.pdf')])
    expect(keep.map(k => k.path)).toEqual(['a/real.pdf'])
    expect(skipped).toEqual([])
  })
  it('says why a file cannot be kept', () => {
    const { keep, skipped } = sortFound([found('a/talk.mp3'), found('a/old.doc'), found('a/old.ppt'), found('a/data.xlsx'), found('a/empty.pdf', 0), found('a/huge.pdf', 26 * 1024 * 1024)])
    expect(keep).toEqual([])
    expect(skipped.map(s => [s.path, s.why])).toEqual([
      ['a/talk.mp3', 'recordings go through Lectures'],
      ['a/old.doc', "old .doc files can't be read; save as .docx"],
      ['a/old.ppt', "old .ppt files can't be read; save as .pptx"],
      ['a/data.xlsx', 'not a file Studyhub can keep'],
      ['a/empty.pdf', 'empty'],
      ['a/huge.pdf', 'over 25 MB'],
    ])
  })
  it('keeps at most 100 files at a time, and says the rest were over the limit', () => {
    const list = Array.from({ length: MAX_FOLDER_FILES + 3 }, (_, i) => found(`a/f${i}.pdf`))
    const { keep, skipped } = sortFound(list)
    expect(keep).toHaveLength(MAX_FOLDER_FILES)
    expect(skipped).toHaveLength(3)
    expect(skipped[0].why).toMatch(/limit of 100/)
  })
})

describe('folderName', () => {
  it('is the folder that was chosen, or nothing for loose files', () => {
    expect(folderName([found('Biology/a.pdf'), found('Biology/Week 3/b.pdf')])).toBe('Biology')
    expect(folderName([found('a.pdf'), found('b.pdf')])).toBeNull()
  })
})
