/**
 * Chapter ordering + normalisation.
 *
 * The upstream API returns chapters newest-first, but this is NOT something we
 * can rely on: some manga come back oldest-first, some come back in a mixed
 * order. Deriving "chapter 1" from the array position therefore produces the
 * wrong chapter (that was the "Baca Chapter 1 jumps to the newest chapter" bug).
 *
 * Rule: always sort by the numeric chapter number, explicitly. Never by index.
 */

export interface Chapter {
  chapter_id: string
  name: string
  number: number
  date?: string | null
}

/** Pull a usable number out of the API's numeric-ish fields. */
function parseNumber(...candidates: unknown[]): number {
  for (const raw of candidates) {
    if (raw === null || raw === undefined) continue
    const n = parseFloat(String(raw).trim())
    if (Number.isFinite(n)) return n
  }
  return Number.NaN
}

/**
 * Extract the chapter number from an API chapter object, falling back to a
 * number embedded in the title (e.g. "Chapter 12.5 - Extra") if the dedicated
 * field is missing.
 */
export function chapterNumberOf(item: any): number {
  const direct = parseNumber(item?.chapter_number, item?.number, item?.chapter)
  if (Number.isFinite(direct)) return direct

  const title = String(item?.chapter_title || item?.title || item?.name || '')
  const match = title.match(/(\d+(?:\.\d+)?)/)
  return match ? parseFloat(match[1]) : Number.NaN
}

/**
 * Normalise a raw chapter array from the API into a consistent shape,
 * sorted ASCENDING (chapter 1 first, latest last), de-duplicated by id.
 */
export function normaliseChapters(raw: any): Chapter[] {
  // Unwrap the various envelope shapes the API uses.
  let list: any[] = []
  if (Array.isArray(raw)) list = raw
  else if (Array.isArray(raw?.data)) list = raw.data
  else if (Array.isArray(raw?.chapter_list)) list = raw.chapter_list
  else if (Array.isArray(raw?.data?.chapter_list)) list = raw.data.chapter_list
  else if (Array.isArray(raw?.chapters)) list = raw.chapters

  const mapped: Chapter[] = []
  const seen = new Set<string>()

  for (const item of list) {
    if (!item) continue
    const chapter_id = String(item.chapter_id || item.id || item.chapterId || '')
    if (!chapter_id || seen.has(chapter_id)) continue
    seen.add(chapter_id)

    const number = chapterNumberOf(item)
    const numLabel = Number.isFinite(number)
      ? String(number).replace(/\.0+$/, '')
      : ''
    const titlePart = String(item.chapter_title || item.title || item.name || '').trim()

    mapped.push({
      chapter_id,
      number: Number.isFinite(number) ? number : Number.POSITIVE_INFINITY,
      name: titlePart
        ? `Chapter ${numLabel} - ${titlePart}`
        : numLabel
          ? `Chapter ${numLabel}`
          : titlePart || 'Chapter',
      date: item.release_date || item.date || item.created_at || null,
    })
  }

  // Ascending by chapter number; ties keep a stable, id-based order so the
  // list never flips between renders.
  mapped.sort((a, b) => {
    if (a.number !== b.number) return a.number - b.number
    return a.chapter_id.localeCompare(b.chapter_id, undefined, { numeric: true })
  })

  return mapped
}

/** The true first chapter (chapter 1), or undefined for an empty list. */
export function firstChapter(chapters: Chapter[]): Chapter | undefined {
  // Prefer an exact 1 if one exists; otherwise take the lowest number present.
  const exact = chapters.find((c) => c.number === 1)
  return exact ?? chapters[0]
}

/** The true latest chapter (highest number). */
export function latestChapter(chapters: Chapter[]): Chapter | undefined {
  return chapters.length ? chapters[chapters.length - 1] : undefined
}
