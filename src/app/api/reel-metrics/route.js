import { NextResponse } from 'next/server';
import { readErpStore, writeErpStore } from '../../../lib/erpStore';
import {
  detectPlatformFromUrl,
  extractYouTubeVideoId,
} from '../../../utils/helpers';

export async function POST(request) {
  const { campaignId, rowId, reelUrl, igMediaId } = await request.json();
  const store = readErpStore();
  const platform = detectPlatformFromUrl(reelUrl);

  if (!reelUrl) {
    return NextResponse.json({ error: 'Reel / Video URL is required' }, { status: 400 });
  }

  let fetchedViews = null;
  let source = 'detected_only';
  let note = '';

  // 1. Free YouTube Data API v3 (when youtubeApiKey is configured in Settings or env)
  if (platform === 'YouTube') {
    const ytKey = store.settings?.youtubeApiKey || process.env.YOUTUBE_API_KEY || '';
    const videoId = extractYouTubeVideoId(reelUrl);
    if (ytKey && videoId) {
      try {
        const res = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(
            videoId
          )}&key=${encodeURIComponent(ytKey)}`
        );
        if (res.ok) {
          const data = await res.json();
          const viewCount = data?.items?.[0]?.statistics?.viewCount;
          if (viewCount !== undefined) {
            fetchedViews = Number(viewCount) || 0;
            source = 'youtube_data_api_v3';
            note = `Fetched live YouTube views (${fetchedViews}) via Free YouTube Data API v3`;
          }
        }
      } catch {
        // fallback note below
      }
    }
    if (fetchedViews === null && videoId) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        const watchRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        });
        clearTimeout(timeout);
        if (watchRes.ok) {
          const html = await watchRes.text();
          const m =
            html.match(/"viewCount":"(\d+)"/) ||
            html.match(/itemprop="interactionCount"\s+content="(\d+)"/i);
          if (m?.[1]) {
            fetchedViews = Number(m[1]) || 0;
            source = 'youtube_public_meta';
            note = `Fetched live YouTube views (${fetchedViews.toLocaleString('en-IN')})`;
          }
        }
      } catch {
        // fallback note below
      }
    }
    if (fetchedViews === null) {
      note =
        'Detected YouTube URL. Add free YOUTUBE_API_KEY in .env for guaranteed view sync.';
    }
  }

  // 2. Free Meta Instagram Graph API (when metaAccessToken is configured in Settings or env)
  if (platform === 'Instagram') {
    const metaToken =
      store.settings?.metaAccessToken || process.env.META_IG_ACCESS_TOKEN || '';
    if (metaToken && igMediaId) {
      try {
        const res = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(
            igMediaId
          )}/insights?metric=plays,reach&access_token=${encodeURIComponent(metaToken)}`
        );
        if (res.ok) {
          const data = await res.json();
          const playsObj = data?.data?.find((d) => d.name === 'plays');
          const reachObj = data?.data?.find((d) => d.name === 'reach');
          const val = playsObj?.values?.[0]?.value ?? reachObj?.values?.[0]?.value;
          if (val !== undefined) {
            fetchedViews = Number(val) || 0;
            source = 'meta_graph_api';
            note = `Fetched live Instagram Reel views (${fetchedViews.toLocaleString('en-IN')}) via Meta Graph API`;
          }
        }
      } catch {
        // fallback below
      }
    }
    if (fetchedViews === null) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        const igRes = await fetch(reelUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        });
        clearTimeout(timeout);
        if (igRes.ok) {
          const html = await igRes.text();
          const vm =
            html.match(/"video_view_count":(\d+)/) ||
            html.match(/"play_count":(\d+)/) ||
            html.match(/([\d.,]+\s*[KMB]?)\s+views/i);
          if (vm?.[1]) {
            const raw = vm[1].replace(/,/g, '').trim();
            const mult = raw.toUpperCase().endsWith('M')
              ? 1000000
              : raw.toUpperCase().endsWith('K')
              ? 1000
              : 1;
            fetchedViews = Math.round(parseFloat(raw) * mult) || 0;
            source = 'instagram_public_meta';
            note = `Fetched Instagram Reel views (${fetchedViews.toLocaleString('en-IN')})`;
          }
        }
      } catch {
        // fallback note below
      }
    }
    if (fetchedViews === null) {
      note = metaToken
        ? 'Detected Instagram Reel. Provide the IG Media ID or enter views manually.'
        : 'Detected Instagram Reel. Instagram blocks unauthenticated view scraping — add META_IG_ACCESS_TOKEN in .env or enter views manually.';
    }
  }

  if (campaignId && rowId) {
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        trackerRows: camp.trackerRows.map((row) =>
          row.id === rowId
            ? {
                ...row,
                platform,
                ...(fetchedViews !== null ? { views: fetchedViews } : {}),
              }
            : row
        ),
      };
    });
    writeErpStore(store);
  }

  return NextResponse.json({
    platform,
    fetchedViews,
    source,
    note,
    campaigns: store.campaigns,
  });
}
