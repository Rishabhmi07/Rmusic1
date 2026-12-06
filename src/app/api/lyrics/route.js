import { NextResponse } from "next/server";

const SAAVN_BASE =
  (process.env.NEXT_PUBLIC_SAAVN_API || "").trim() ||
  "https://jiosaavn-api.mishra939rishu-d09.workers.dev";

function cleanTitle(raw = "") {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s*\(From\s+[^)]+\)/gi, "")
    .replace(/\s*\([^)]*(?:feat|ft|version|remix|lofi|slowed|reverb)[^)]*\)/gi, "")
    .replace(/\s*-\s*(?:From|Remix|Slowed|Lofi|Unplugged).*$/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchLrcLib(trackName, artistName) {
  const params = new URLSearchParams({ track_name: trackName });
  if (artistName) params.set("artist_name", artistName);
  const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) return null;
  const items = await res.json();
  if (!Array.isArray(items) || items.length === 0) return null;
  const withSynced = items.find((i) => i?.syncedLyrics);
  if (withSynced) return withSynced;
  const withPlain = items.find((i) => i?.plainLyrics);
  return withPlain || null;
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";
    const title = searchParams.get("title") || "";
    const artist = searchParams.get("artist") || "";

    // 1. Try JioSaavn upstream if supported
    if (id) {
      try {
        const saavnRes = await fetch(
          `${SAAVN_BASE.replace(/\/$/, "")}/api/songs/${encodeURIComponent(id)}?lyrics=true`,
          { next: { revalidate: 3600 } }
        );
        if (saavnRes.ok) {
          const saavnJson = await saavnRes.json();
          const songData = Array.isArray(saavnJson?.data)
            ? saavnJson.data[0]
            : saavnJson?.data;
          if (songData?.lyrics) {
            return NextResponse.json({
              success: true,
              syncedLyrics: null,
              plainLyrics: String(songData.lyrics).replace(/<br\s*\/?>/gi, "\n"),
              source: "jiosaavn",
            });
          }
        }
      } catch {
        // Ignore upstream errors and fall through to LRCLIB
      }
    }

    // 2. Try LRCLIB with cleaned title + primary artist, then title-only fallback
    const cleaned = cleanTitle(title);
    const primaryArtist = artist.split(",")[0]?.trim() || "";

    if (cleaned) {
      let match = await fetchLrcLib(cleaned, primaryArtist);
      if (!match && primaryArtist) {
        match = await fetchLrcLib(cleaned, "");
      }
      if (!match && title && title !== cleaned) {
        match = await fetchLrcLib(title, primaryArtist);
      }

      if (match) {
        return NextResponse.json({
          success: true,
          syncedLyrics: match.syncedLyrics || null,
          plainLyrics: match.plainLyrics || null,
          trackName: match.trackName || cleaned,
          artistName: match.artistName || primaryArtist,
          source: "lrclib",
        });
      }
    }

    return NextResponse.json({
      success: false,
      syncedLyrics: null,
      plainLyrics: null,
      message: "Lyrics not found for this track",
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        syncedLyrics: null,
        plainLyrics: null,
        message: error?.message || "Failed to fetch lyrics",
      },
      { status: 500 }
    );
  }
}
