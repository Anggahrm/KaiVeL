'use client'

import Link from 'next/link'
import { useState } from 'react'

interface Chapter {
  chapter_id: string
  name: string
  number?: number
  date?: string | null
}

interface Props {
  mangaId: string
  /** Must already be sorted ASCENDING (chapter 1 first) — see lib/chapters.ts */
  chapters: Chapter[]
  readChapters?: string[]
}

function fmt(d: string) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch { return d }
}

export default function ChapterList({ mangaId, chapters, readChapters = [] }: Props) {
  // Order: 'newest' = latest first (default, matches what readers expect on a
  // detail page), 'oldest' = chapter 1 first, for reading from the start.
  const [order, setOrder] = useState<'newest' | 'oldest'>('newest')
  const [showAll, setShowAll] = useState(false)

  const LIMIT = 50
  const ordered = order === 'newest' ? [...chapters].reverse() : chapters
  const visible = showAll ? ordered : ordered.slice(0, LIMIT)

  // "New" = the 3 highest chapter numbers, computed once (not per row).
  const newThreshold = (() => {
    const nums = chapters
      .map(c => c.number)
      .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
      .sort((a, b) => b - a)
    return nums.length ? nums[Math.min(2, nums.length - 1)]! : null
  })()

  if (!chapters.length) {
    return (
      <div className="empty" style={{ padding: '32px 0' }}>
        <div className="empty-text">Belum ada chapter</div>
      </div>
    )
  }

  return (
    <div>
      {/* Order toggle — so chapter 1 is always reachable without expanding */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button
          onClick={() => { setOrder('oldest'); setShowAll(false) }}
          className={`btn ${order === 'oldest' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ fontSize: 12, padding: '6px 12px' }}
        >
          Chapter 1 →
        </button>
        <button
          onClick={() => { setOrder('newest'); setShowAll(false) }}
          className={`btn ${order === 'newest' ? 'btn-primary' : 'btn-ghost'}`}
          style={{ fontSize: 12, padding: '6px 12px' }}
        >
          Terbaru →
        </button>
      </div>

      <div className="chapter-list">
        {visible.map((ch) => {
          const isRead = readChapters.includes(ch.chapter_id)
          // "New" = one of the 3 highest chapter numbers, independent of order.
          const isNew = newThreshold !== null &&
            typeof ch.number === 'number' && ch.number >= newThreshold
          return (
            <Link key={ch.chapter_id} href={`/manga/${mangaId}/${ch.chapter_id}`} className={`chapter-item${isRead ? ' read' : ''}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {isNew && !isRead && <span className="chapter-new" />}
                <div>
                  <div className="chapter-name">{ch.name}</div>
                  {ch.date && <div className="chapter-date">{fmt(ch.date)}</div>}
                </div>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--gray-3)', flexShrink: 0 }}>
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </Link>
          )
        })}
      </div>

      {ordered.length > LIMIT && (
        <button onClick={() => setShowAll(!showAll)} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}>
          {showAll ? 'Tampilkan lebih sedikit' : `Tampilkan semua ${ordered.length} chapter`}
        </button>
      )}
    </div>
  )
}
