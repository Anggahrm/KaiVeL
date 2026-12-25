import { normaliseChapters, firstChapter, latestChapter } from './lib/chapters.ts'

// Realistic API shapes we need to survive.
const newestFirst = [
  { chapter_id: 'c100', chapter_number: '100', chapter_title: 'Klimaks' },
  { chapter_id: 'c12',  chapter_number: '12.5', chapter_title: 'Ekstra' },
  { chapter_id: 'c12b', chapter_number: '12.0', chapter_title: '' },
  { chapter_id: 'c2',  chapter_number: '2', chapter_title: '' },
  { chapter_id: 'c1',  chapter_number: '1', chapter_title: 'Awal' },
]

// Same data, shuffled — order must not matter.
const shuffled = [newestFirst[2], newestFirst[4], newestFirst[0], newestFirst[3], newestFirst[1]]

// API variant: no chapter_number at all, number only in the title.
const titleOnly = [
  { id: 'x3', title: 'Chapter 3' },
  { id: 'x1', title: 'Chapter 1' },
  { id: 'x2', title: 'Chapter 2' },
]

// Enveloped response.
const enveloped = { data: { chapter_list: newestFirst } }

let failures = 0
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) failures++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`)
  if (!ok) console.log(`        expected ${JSON.stringify(expected)}\n        actual   ${JSON.stringify(actual)}`)
}

const a = normaliseChapters(newestFirst)
check('newest-first input -> ascending by number',
  a.map(c => c.number), [1, 2, 12, 12.5, 100])

const b = normaliseChapters(shuffled)
check('shuffled input -> same ascending order',
  b.map(c => c.chapter_id), ['c1', 'c2', 'c12b', 'c12', 'c100'])

check('firstChapter is chapter 1 (not the newest)',
  firstChapter(a)?.chapter_id, 'c1')
check('latestChapter is the highest number',
  latestChapter(a)?.chapter_id, 'c100')

const t = normaliseChapters(titleOnly)
check('number parsed from title when field missing',
  t.map(c => c.number), [1, 2, 3])
check('firstChapter from title-only input', firstChapter(t)?.chapter_id, 'x1')

const e = normaliseChapters(enveloped)
check('enveloped response unwrapped + sorted',
  e.map(c => c.chapter_id), ['c1', 'c2', 'c12b', 'c12', 'c100'])

check('empty input -> empty list', normaliseChapters(null).length, 0)

// De-duplication: the API sometimes repeats a chapter.
check('duplicate chapter_id removed',
  normaliseChapters([{ chapter_id: 'd', chapter_number: '1' }, { chapter_id: 'd', chapter_number: '1' }]).length, 1)

// Prev/next navigation semantics on the normalised (ascending) list.
const idxOfCh12 = a.findIndex(c => c.chapter_id === 'c12b')
const prev = idxOfCh12 > 0 ? a[idxOfCh12 - 1] : null
const next = idxOfCh12 < a.length - 1 ? a[idxOfCh12 + 1] : null
check('prev of ch12 is ch2 (older)', prev?.chapter_id, 'c2')
check('next of ch12 is ch12.5 (newer)', next?.chapter_id, 'c12')

const idxFirst = a.findIndex(c => c.chapter_id === 'c1')
check('chapter 1 has no prev', idxFirst > 0 ? a[idxFirst - 1] : null, null)
check('chapter 1 has a next', idxFirst < a.length - 1 ? a[idxFirst + 1]?.chapter_id : null, 'c2')

console.log(failures === 0 ? '\nALL TESTS PASSED' : `\n${failures} TEST(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
