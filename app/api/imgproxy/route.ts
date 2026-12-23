import { NextRequest, NextResponse } from 'next/server'

// Image proxy to bypass hotlink protection from shngm.id
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url')
  if (!url) return new NextResponse('Missing url', { status: 400 })

  // Only allow shngm.id domains
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return new NextResponse('Invalid url', { status: 400 })
  }

  const allowed = ['shngm.id', 'shngm.io', 'shinigami.asia', 'shinigami.gg']
  const isAllowed = allowed.some(d => parsed.hostname.endsWith(d))
  if (!isAllowed) return new NextResponse('Forbidden', { status: 403 })

  try {
    const res = await fetch(url, {
      headers: {
        'Referer': 'https://app.shinigami.asia/',
        'Origin': 'https://app.shinigami.asia',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Sec-Fetch-Dest': 'image',
        'Sec-Fetch-Mode': 'no-cors',
        'Sec-Fetch-Site': 'cross-site',
        'DNT': '1',
        'Sec-GPC': '1',
      },
    })

    if (!res.ok) {
      return new NextResponse(`Upstream error ${res.status}`, { status: res.status })
    }

    const contentType = res.headers.get('content-type') || 'image/jpeg'
    const buffer = await res.arrayBuffer()

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (e: any) {
    return new NextResponse(`Proxy error: ${e.message}`, { status: 500 })
  }
}
