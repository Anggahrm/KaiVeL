import { NextRequest, NextResponse } from 'next/server'
import { getChapterList } from '@/lib/api'
import { normaliseChapters } from '@/lib/chapters'

export async function GET(_: NextRequest, { params }: { params: Promise<{ mangaId: string }> }) {
  try {
    const { mangaId } = await params
    const raw = await getChapterList(mangaId)

    // normaliseChapters sorts ascending by chapter number and de-duplicates,
    // so the client never has to guess the order from array position.
    const chapters = normaliseChapters(raw)

    return NextResponse.json({ chapters, total: chapters.length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
