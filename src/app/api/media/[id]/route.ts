import { NextResponse } from 'next/server';
import { apiUrl } from '@/lib/api';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid media ID' }, { status: 404 });
  }

  try {
    const upstream = await fetch(apiUrl(`/api/media/${encodeURIComponent(id)}`), {
      cache: 'force-cache',
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: 'Media not found' }, { status: 404 });
    }

    const headers = new Headers();
    headers.set(
      'Content-Type',
      upstream.headers.get('content-type') || 'image/webp'
    );
    headers.set(
      'Cache-Control',
      upstream.headers.get('cache-control') ||
        'public, max-age=31536000, immutable'
    );
    headers.set('X-Content-Type-Options', 'nosniff');

    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load media' },
      { status: 502 }
    );
  }
}
