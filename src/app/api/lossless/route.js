import { NextResponse } from "next/server";

const BRIDGE_BASES = Array.from(
  new Set(
    [
      ...(process.env.LOSSLESS_PRIMARY_URL || "").split(","),
      ...(process.env.LOSSLESS_BRIDGE_URL || "").split(","),
      ...(process.env.LOSSLESS_BACKUP_BRIDGE_URL || "").split(","),
    ]
      .map((u) => u.trim().replace(/\/$/, ""))
      .filter(Boolean)
  )
);
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_SIZE = 400;
const resolutionCache = new Map();

const VARIANT_KEYWORDS = [
  "remix",
  "lofi",
  "lo-fi",
  "slowed",
  "reverb",
  "instrumental",
  "karaoke",
  "cover",
  "mashup",
  "unplugged",
  "acoustic",
  "8d",
  "live",
];

function decodeEntities(raw = "") {
  return String(raw)
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/");
}

function cleanTrackTitle(raw = "") {
  return decodeEntities(raw)
    .replace(/\s*\(From\s+[^)]+\)/gi, "")
    .replace(/\s*\[From\s+[^\]]+\]/gi, "")
    .replace(/\s*\((?:feat|ft)\.?[^)]+\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeText(str = "") {
  return decodeEntities(str)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(str = "") {
  return normalizeText(str)
    .split(" ")
    .filter((w) => w.length > 1);
}

function scoreCandidate(candidate, targetTitle, targetArtist, targetDuration) {
  const candTitleRaw = candidate?.title || "";
  const candArtistRaw = candidate?.artist || "";
  const normTargetTitle = normalizeText(cleanTrackTitle(targetTitle));
  const normCandTitle = normalizeText(cleanTrackTitle(candTitleRaw));

  if (!normCandTitle) return -100;

  let score = 0;

  // Title matching
  if (normCandTitle === normTargetTitle) {
    score += 70;
  } else if (
    normCandTitle.startsWith(normTargetTitle) ||
    normTargetTitle.startsWith(normCandTitle)
  ) {
    score += 45;
  } else {
    const targetWords = tokenize(normTargetTitle);
    const candWords = new Set(tokenize(normCandTitle));
    if (targetWords.length > 0) {
      const matched = targetWords.filter((w) => candWords.has(w)).length;
      const ratio = matched / targetWords.length;
      if (ratio === 0) return -100;
      score += Math.round(ratio * 40);
    }
  }

  // Penalize unwanted remix/lofi/instrumental/live versions unless target requests them
  const rawTargetLower = decodeEntities(targetTitle).toLowerCase();
  const rawCandLower = decodeEntities(candTitleRaw).toLowerCase();
  for (const kw of VARIANT_KEYWORDS) {
    if (rawCandLower.includes(kw) && !rawTargetLower.includes(kw)) {
      score -= 55;
      break;
    }
  }

  // Artist overlap
  const targetArtistTokens = tokenize(targetArtist);
  const candArtistTokens = new Set(tokenize(candArtistRaw));
  if (targetArtistTokens.length > 0 && candArtistTokens.size > 0) {
    const artistMatches = targetArtistTokens.filter((w) =>
      candArtistTokens.has(w)
    ).length;
    if (artistMatches > 0) {
      score += Math.min(35, artistMatches * 15);
    } else {
      score -= 15;
    }
  }

  // Duration closeness
  const candDuration = Number(candidate?.duration) || 0;
  if (targetDuration > 0 && candDuration > 0) {
    const diff = Math.abs(targetDuration - candDuration);
    if (diff <= 3) score += 30;
    else if (diff <= 7) score += 18;
    else if (diff <= 14) score += 5;
    else if (diff > 25) score -= 45;
  }

  // Format preference (prefer true lossless FLAC over MP3/AAC)
  const fmt = String(candidate?.format || "").toLowerCase();
  if (fmt === "flac") score += 20;
  else if (fmt && fmt !== "flac") score -= 25;

  // Source reliability preference
  if (candidate?.source === "monochrome") score += 25;
  else if (candidate?.source === "netease") score += 10;
  else if (candidate?.source === "archive") score += 2;
  else if (candidate?.source === "qqmusic") score -= 35;

  return score;
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function unwrapDirectMediaUrl(mediaUrl) {
  if (!mediaUrl || !mediaUrl.includes("/media/")) return mediaUrl;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(mediaUrl, {
      method: "HEAD",
      redirect: "manual",
      signal: controller.signal,
      cache: "no-store",
    });
    const location = res.headers.get("location");
    if (location && /^https?:\/\//i.test(location)) {
      return location;
    }
  } catch {
    // Keep original signed media URL if HEAD fails
  } finally {
    clearTimeout(timer);
  }
  return mediaUrl;
}

function getCached(key) {
  const entry = resolutionCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    resolutionCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (resolutionCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = resolutionCache.keys().next().value;
    if (oldestKey) resolutionCache.delete(oldestKey);
  }
  resolutionCache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export async function GET(request) {
  try {
    if (BRIDGE_BASES.length === 0) {
      return NextResponse.json({ found: false, url: null });
    }

    const { searchParams } = new URL(request.url);
    const title = (searchParams.get("title") || "").trim();
    const artist = (searchParams.get("artist") || "").trim();
    const duration = Number(searchParams.get("duration") || 0);
    const forDownload = searchParams.get("forDownload") === "1";
    const rawQuality = (searchParams.get("quality") || "lossless").trim();
    const quality = ["lossless", "high", "low"].includes(rawQuality)
      ? rawQuality
      : "lossless";

    if (!title) {
      return NextResponse.json({ found: false, url: null });
    }

    const cleanedTitle = cleanTrackTitle(title);
    const primaryArtist = decodeEntities(artist).split(",")[0]?.trim() || "";
    const cacheKey = `${normalizeText(cleanedTitle)}|${normalizeText(primaryArtist)}|${Math.round(duration)}|${quality}|${forDownload ? "dl" : "play"}`;

    const cached = getCached(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const queries = [];
    if (cleanedTitle && primaryArtist) {
      queries.push(`${cleanedTitle} ${primaryArtist}`);
    }
    if (cleanedTitle) {
      queries.push(cleanedTitle);
    }

    for (const bridgeBase of BRIDGE_BASES) {
      let tracks = [];
      for (const q of queries) {
        const searchData = await fetchJsonWithTimeout(
          `${bridgeBase}/search?q=${encodeURIComponent(q)}`,
          4000
        );
        if (Array.isArray(searchData?.tracks) && searchData.tracks.length > 0) {
          tracks = searchData.tracks;
          break;
        }
      }

      if (tracks.length === 0) continue;

      const ranked = tracks
        .map((t) => ({
          track: t,
          score: scoreCandidate(t, title, artist, duration),
        }))
        .filter((item) => item.score >= 40)
        .sort((a, b) => b.score - a.score);

      const primaryCandidates = ranked
        .filter((item) => item.track?.source !== "qqmusic")
        .slice(0, 2);
      const candidatesToTry =
        primaryCandidates.length > 0 ? primaryCandidates : ranked.slice(0, 2);

      const bridgeQuality =
        quality === "lossless" && bridgeBase.includes("catalystappsail.in")
          ? "max"
          : quality;

      for (let i = 0; i < candidatesToTry.length; i++) {
        const { track } = candidatesToTry[i];
        const streamData = await fetchJsonWithTimeout(
          `${bridgeBase}/stream/${encodeURIComponent(track.id)}?quality=${encodeURIComponent(bridgeQuality)}`,
          i === 0 ? 4500 : 3000
        );
        if (streamData?.url && !streamData?.encrypted) {
          const isHls =
            streamData.manifest === "hls" || /\.m3u8(\?|$)/i.test(streamData.url);
          if (forDownload && isHls) {
            continue;
          }
          const directUrl = await unwrapDirectMediaUrl(streamData.url);
          const result = {
            found: true,
            url: directUrl,
            format: streamData.format || track.format || "flac",
            manifest: isHls ? "hls" : streamData.manifest || "none",
            quality: streamData.quality || "Lossless FLAC",
            sampleRate: streamData.sampleRate || null,
            bitDepth: streamData.bitDepth || null,
            bitrate: streamData.bitrate || null,
            source: track.source || "lossless",
            matchedTitle: track.title || cleanedTitle,
            matchedArtist: track.artist || primaryArtist,
          };
          setCached(cacheKey, result);
          return NextResponse.json(result);
        }
      }
    }

    const miss = { found: false, url: null };
    setCached(cacheKey, miss);
    return NextResponse.json(miss);
  } catch {
    return NextResponse.json({ found: false, url: null });
  }
}
