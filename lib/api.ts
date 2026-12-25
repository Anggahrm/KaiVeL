const BASE = process.env.SHINIGAMI_API_URL || 'https://api.shngm.io'
const ORIGIN = process.env.SHINIGAMI_ORIGIN || 'https://app.shinigami.asia'

const HEADERS = {
  Accept: 'application/json',
  DNT: '1',
  Origin: ORIGIN,
  'Sec-GPC': '1',
  'X-Requested-With': 'KaiVelApp',
}

export async function shngmFetch(path: string, params?: Record<string, string | number>) {
  const url = new URL(`${BASE}${path}`)
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)))
  }

  let lastErr: unknown
  // Two attempts: the upstream occasionally returns a transient 5xx.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url.toString(), {
        headers: HEADERS,
        // Cache successful responses; don't cache failures, so recovery is quick.
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) throw new Error(`API error ${res.status}: ${path}`)
      return await res.json()
    } catch (e) {
      lastErr = e
      if (attempt === 0) await new Promise(r => setTimeout(r, 300))
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`API error: ${path}`)
}

/** Shape callers can render without special-casing failures. */
export interface MangaListResponse {
  data: any[]
  meta: { page: number; total_page: number; total_record: number }
}

export const EMPTY_LIST: MangaListResponse = {
  data: [],
  meta: { page: 1, total_page: 1, total_record: 0 },
}

/**
 * Like shngmFetch, but returns `fallback` instead of throwing.
 * Use for anything rendered on a page that must not 500 when the upstream is down.
 */
export async function shngmFetchSafe<T = MangaListResponse>(
  path: string,
  params?: Record<string, string | number>,
  fallback: T = EMPTY_LIST as unknown as T,
): Promise<T> {
  try {
    return (await shngmFetch(path, params)) as T
  } catch (e) {
    console.error(`[api] ${path} gagal:`, e instanceof Error ? e.message : e)
    return fallback
  }
}

// ── Manga List ────────────────────────────────
export async function getPopular(page = 1, limit = 30) {
  return shngmFetchSafe('/v1/manga/list', { page, page_size: limit, sort: 'popularity' })
}

export async function getLatest(page = 1, limit = 30) {
  return shngmFetchSafe('/v1/manga/list', { page, page_size: limit, sort: 'latest' })
}

export async function searchManga(q: string, page = 1, limit = 30) {
  return shngmFetchSafe('/v1/manga/list', { page, page_size: limit, q })
}

export async function getMangaByGenre(genre: string, page = 1, limit = 30) {
  return shngmFetchSafe('/v1/manga/list', { page, page_size: limit, genre })
}

export async function getMangaByCountry(countryId: string, page = 1, limit = 30) {
  return shngmFetchSafe('/v1/manga/list', { page, page_size: limit, country_id: countryId })
}

// Filter by format slug (manhwa/manhua/manga) — parameter yang benar dari API
export async function getMangaByFormat(format: string, page = 1, limit = 30, sort = 'popular') {
  return shngmFetchSafe('/v1/manga/list', {
    page,
    page_size: limit,
    format,
    sort: sort === 'latest' ? 'latest' : 'popularity',
  })
}

// ── Manga Detail ──────────────────────────────
export async function getMangaDetail(mangaId: string) {
  return shngmFetch(`/v1/manga/detail/${mangaId}`)
}

// ── Chapters ──────────────────────────────────
export async function getChapterList(mangaId: string) {
  return shngmFetch(`/v1/chapter/${mangaId}/list`, { page_size: 3000 })
}

// ── Chapter Pages ─────────────────────────────
export async function getChapterPages(chapterId: string) {
  return shngmFetch(`/v1/chapter/detail/${chapterId}`)
}
