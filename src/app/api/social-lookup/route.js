import { NextResponse } from 'next/server';
import { readErpStoreAsync } from '../../../lib/erpStore';

function parseCompactCount(str) {
  if (!str) return null;
  const match = String(str).match(/([\d.,]+)\s*([KMB])?/i);
  if (!match) return null;
  const num = parseFloat(match[1].replace(/,/g, ''));
  if (Number.isNaN(num)) return null;
  const suffix = (match[2] || '').toUpperCase();
  if (suffix === 'M') return Math.round(num * 1000000);
  if (suffix === 'K') return Math.round(num * 1000);
  if (suffix === 'B') return Math.round(num * 1000000000);
  return Math.round(num);
}

async function fetchInstagramProfileLive(cleanHandle) {
  // 1. Optional Official Meta Business Discovery API (free with Meta Business token)
  const metaToken = process.env.META_IG_ACCESS_TOKEN;
  const metaBizId = process.env.META_IG_BUSINESS_ID;
  if (metaToken && metaBizId) {
    try {
      const apiRes = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(
          metaBizId
        )}?fields=business_discovery.username(${encodeURIComponent(
          cleanHandle
        )}){followers_count,name}&access_token=${encodeURIComponent(metaToken)}`
      );
      if (apiRes.ok) {
        const d = await apiRes.json();
        const bd = d?.business_discovery;
        if (bd?.followers_count !== undefined) {
          return {
            followers: Number(bd.followers_count) || 0,
            name: bd.name || cleanHandle,
            source: 'meta_business_discovery',
          };
        }
      }
    } catch {
      // fall through to Apify / public meta
    }
  }

  // 2. Optional Apify Instagram Profile Scraper (works on any public IG profile)
  const apifyToken = process.env.APIFY_API_TOKEN;
  if (apifyToken) {
    try {
      const apifyRes = await fetch(
        `https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?token=${encodeURIComponent(
          apifyToken
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usernames: [cleanHandle] }),
        }
      );
      if (apifyRes.ok) {
        const items = await apifyRes.json();
        const first = items?.[0];
        if (first?.followersCount !== undefined) {
          return {
            followers: Number(first.followersCount) || 0,
            name: first.fullName || cleanHandle,
            source: 'apify_scraper',
          };
        }
      }
    } catch {
      // fall through to public meta
    }
  }

  // 3. Free public Instagram meta tag lookup
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://www.instagram.com/${encodeURIComponent(cleanHandle)}/`, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    clearTimeout(timeout);
    if (res.ok) {
      const html = await res.text();
      const m = html.match(/([\d.,]+\s*[KMB]?)\s+Followers/i);
      const count = m?.[1] ? parseCompactCount(m[1]) : null;
      const titleMatch = html.match(/<title>(.*?)<\/title>/i);
      const parsedName = titleMatch?.[1]
        ? titleMatch[1].split('(')[0].replace(/&#064;/g, '@').trim()
        : cleanHandle;
      if (count) {
        return {
          followers: count,
          name: parsedName || cleanHandle,
          source: 'instagram_public_meta',
        };
      }
    }
  } catch {
    // ignore timeout/network
  }

  return null;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const platform = searchParams.get('platform') || 'instagram';
  const handleParam = searchParams.get('handle') || searchParams.get('url') || '';
  const cleanHandle = handleParam
    .replace(/^https?:\/\/(www\.)?(instagram\.com|youtube\.com)\//i, '')
    .split('/')[0]
    .split('?')[0]
    .replace(/^@/, '')
    .trim();

  if (!cleanHandle) {
    return NextResponse.json({ followers: null, name: '' });
  }

  const store = await readErpStoreAsync();
  const existing = store.creators.find(
    (c) => c.handle.toLowerCase() === cleanHandle.toLowerCase()
  );
  if (existing && existing.followers > 0) {
    return NextResponse.json({
      platform,
      handle: cleanHandle,
      followers: existing.followers,
      name: existing.name,
      source: 'verified_directory',
    });
  }

  if (platform === 'instagram') {
    const live = await fetchInstagramProfileLive(cleanHandle);
    if (live) {
      return NextResponse.json({
        platform: 'instagram',
        handle: cleanHandle,
        followers: live.followers,
        name: live.name,
        source: live.source,
      });
    }
  }

  return NextResponse.json({ platform, handle: cleanHandle, followers: null, name: '' });
}

export async function POST(request) {
  const { platform, url } = await request.json();
  const cleanUrl = String(url || '').trim();
  const store = await readErpStoreAsync();

  if (!cleanUrl) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  if (platform === 'instagram') {
    const handle = cleanUrl
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
      .split('/')[0]
      .split('?')[0]
      .replace(/^@/, '')
      .trim();

    if (!handle) {
      return NextResponse.json({ error: 'Invalid Instagram URL' }, { status: 400 });
    }

    const existing = store.creators.find(
      (c) => c.handle.toLowerCase() === handle.toLowerCase()
    );

    if (existing && existing.followers > 0) {
      return NextResponse.json({
        platform: 'instagram',
        handle,
        count: existing.followers,
        source: 'verified_directory',
        message: `Fetched verified count for @${handle}`,
      });
    }

    const live = await fetchInstagramProfileLive(handle);
    if (live) {
      return NextResponse.json({
        platform: 'instagram',
        handle,
        count: live.followers,
        name: live.name,
        source: live.source,
        message: `Fetched live followers for @${handle}`,
      });
    }

    return NextResponse.json({
      platform: 'instagram',
      handle,
      count: null,
      source: 'parsed_handle',
      message: `Handle @${handle} detected. Enter follower count manually or add META_IG_ACCESS_TOKEN / APIFY_API_TOKEN in .env.`,
    });
  }

  if (platform === 'youtube') {
    const handle = cleanUrl
      .replace(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i, '')
      .split('/')[0]
      .split('?')[0]
      .replace(/^@/, '')
      .trim();

    const existing = store.creators.find(
      (c) =>
        (c.youtubeUrl && c.youtubeUrl.toLowerCase().includes(handle.toLowerCase())) ||
        c.handle.toLowerCase() === handle.toLowerCase()
    );
    if (existing?.youtubeSubscribers) {
      return NextResponse.json({
        platform: 'youtube',
        handle,
        count: existing.youtubeSubscribers,
        source: 'verified_directory',
        message: `Fetched subscribers for YouTube @${handle}`,
      });
    }

    // Attempt lightweight public HTML subscriber extraction when reachable
    try {
      const target = cleanUrl.startsWith('http')
        ? cleanUrl
        : `https://www.youtube.com/@${handle}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(target, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      clearTimeout(timeout);
      if (res.ok) {
        const html = await res.text();
        const subMatch = html.match(/"subscriberCountText":\s*\{"simpleText":"([^"]+)"\}/);
        if (subMatch?.[1]) {
          const parsedCount = parseCompactCount(subMatch[1]);
          if (parsedCount !== null) {
            return NextResponse.json({
              platform: 'youtube',
              handle,
              count: parsedCount,
              source: 'youtube_public',
              message: `Fetched live YouTube subscribers: ${subMatch[1]}`,
            });
          }
        }
      }
    } catch {
      // fallback below if offline or timeout
    }

    return NextResponse.json({
      platform: 'youtube',
      handle,
      count: null,
      source: 'parsed_handle',
      message: `YouTube channel @${handle} detected. Enter/confirm your subscriber count below.`,
    });
  }

  return NextResponse.json({ error: 'Unsupported platform' }, { status: 400 });
}
