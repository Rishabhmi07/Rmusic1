import axios from "axios";

const DEFAULT_SAAVN_BASE = "https://jiosaavn-api.mishra939rishu-d09.workers.dev";

function getBaseUrl() {
  if (typeof window !== "undefined") {
    return "/api/saavn";
  }
  const envUrl = (process.env.NEXT_PUBLIC_SAAVN_API || "").trim();
  const root = envUrl || DEFAULT_SAAVN_BASE;
  return `${root.replace(/\/$/, "")}/api`;
}

async function apiGet(path, params = {}) {
  try {
    const base = getBaseUrl();
    const res = await axios.get(`${base}${path}`, {
      params,
      timeout: 12000,
    });
    return res.data;
  } catch {
    return { success: false, data: null };
  }
}

export async function globalSearch(query) {
  if (!query?.trim()) return null;
  const res = await apiGet("/search", { query: query.trim() });
  return res?.success ? res.data : null;
}

export async function searchSongs(query, page = 0, limit = 20) {
  if (!query?.trim()) return { total: 0, results: [] };
  const res = await apiGet("/search/songs", {
    query: query.trim(),
    page,
    limit,
  });
  return res?.success && res?.data ? res.data : { total: 0, results: [] };
}

export async function searchAlbums(query, page = 0, limit = 16) {
  if (!query?.trim()) return { total: 0, results: [] };
  const res = await apiGet("/search/albums", {
    query: query.trim(),
    page,
    limit,
  });
  return res?.success && res?.data ? res.data : { total: 0, results: [] };
}

export async function searchArtists(query, page = 0, limit = 16) {
  if (!query?.trim()) return { total: 0, results: [] };
  const res = await apiGet("/search/artists", {
    query: query.trim(),
    page,
    limit,
  });
  return res?.success && res?.data ? res.data : { total: 0, results: [] };
}

export async function searchPlaylists(query, page = 0, limit = 16) {
  if (!query?.trim()) return { total: 0, results: [] };
  const res = await apiGet("/search/playlists", {
    query: query.trim(),
    page,
    limit,
  });
  return res?.success && res?.data ? res.data : { total: 0, results: [] };
}

export async function getSongById(id) {
  if (!id) return null;
  const res = await apiGet(`/songs/${encodeURIComponent(id)}`);
  if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
    return res.data[0];
  }
  return null;
}

export async function getSongSuggestions(id, limit = 10, fallbackArtist = "") {
  if (id) {
    const res = await apiGet(`/songs/${encodeURIComponent(id)}/suggestions`, {
      limit,
    });
    if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
      return res.data;
    }
  }
  if (fallbackArtist) {
    const fallback = await searchSongs(fallbackArtist, 0, limit);
    return (fallback?.results || []).filter((s) => s.id !== id);
  }
  return [];
}

function normalizeSongTitle(name = "") {
  return name
    .toLowerCase()
    .replace(/&amp;|&quot;|&#039;|&apos;/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/-.*/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export async function getRelatedSongs(song, excludeIds = [], limit = 12) {
  if (!song?.id) return [];

  const excluded = new Set([song.id, ...excludeIds]);
  const baseTitle = normalizeSongTitle(song.name || "");
  const collected = [];
  const seenTitles = new Set(baseTitle ? [baseTitle] : []);

  const addCandidate = (candidate) => {
    if (!candidate?.id || excluded.has(candidate.id)) return;
    const norm = normalizeSongTitle(candidate.name || "");
    if (norm && seenTitles.has(norm)) return;
    excluded.add(candidate.id);
    if (norm) seenTitles.add(norm);
    collected.push(candidate);
  };

  // 1. Try JioSaavn song suggestions endpoint
  const sugRes = await apiGet(
    `/songs/${encodeURIComponent(song.id)}/suggestions`,
    { limit }
  );
  if (sugRes?.success && Array.isArray(sugRes.data)) {
    sugRes.data.forEach(addCandidate);
  }

  // 2. Fetch popular songs from the song's primary/all artists (not the search query!)
  const artistList = [
    ...(song.artists?.primary || []),
    ...(song.artists?.featured || []),
  ];
  const uniqueArtistIds = [...new Set(artistList.map((a) => a?.id).filter(Boolean))].slice(0, 2);

  for (const artistId of uniqueArtistIds) {
    if (collected.length >= limit) break;
    const artistSongsRes = await apiGet(
      `/artists/${encodeURIComponent(artistId)}/songs`,
      { page: 0, sortBy: "popularity", sortOrder: "desc" }
    );
    const artistSongs = artistSongsRes?.data?.songs || [];
    artistSongs.forEach(addCandidate);
  }

  // 3. Language/mood chart fallback if still fewer than limit
  if (collected.length < limit) {
    const lang = song.language || "hindi";
    const chartRes = await searchSongs(`${lang} top hits`, 0, limit + 6);
    (chartRes?.results || []).forEach(addCandidate);
  }

  return collected.slice(0, limit);
}

export async function getLyrics(song) {
  if (!song) return { success: false, syncedLyrics: null, plainLyrics: null };
  try {
    const artist =
      song.artists?.primary?.map((a) => a.name).join(", ") ||
      song.primaryArtists ||
      "";
    const res = await axios.get("/api/lyrics", {
      params: {
        id: song.id || "",
        title: song.name || "",
        artist,
      },
      timeout: 10000,
    });
    return res.data;
  } catch {
    return { success: false, syncedLyrics: null, plainLyrics: null };
  }
}

export async function getAlbumById(id) {
  if (!id) return null;
  const res = await apiGet("/albums", { id });
  return res?.success ? res.data : null;
}

export async function getPlaylistById(id, page = 0, limit = 50) {
  if (!id) return null;
  const res = await apiGet("/playlists", { id, page, limit });
  return res?.success ? res.data : null;
}

export async function getArtistById(id, page = 0, songCount = 20, albumCount = 12) {
  if (!id) return null;
  const res = await apiGet(`/artists/${encodeURIComponent(id)}`, {
    page,
    songCount,
    albumCount,
  });
  return res?.success ? res.data : null;
}

export async function getHomeData(language = "hindi") {
  const langQuery = language && language !== "all" ? language : "hindi";
  const [trendingSongsRes, topPlaylistsRes, newAlbumsRes, topArtistsRes] =
    await Promise.all([
      searchSongs(`${langQuery} top hits`, 0, 16),
      searchPlaylists(`${langQuery} top charts`, 0, 12),
      searchAlbums(`${langQuery} 2025`, 0, 12),
      searchArtists(`${langQuery} singer`, 0, 12),
    ]);

  return {
    trendingSongs: trendingSongsRes?.results || [],
    playlists: topPlaylistsRes?.results || [],
    albums: newAlbumsRes?.results || [],
    artists: topArtistsRes?.results || [],
  };
}

export async function resolveLosslessStream(
  song,
  signal,
  { forDownload = false } = {}
) {
  if (!song?.name) return { found: false, url: null };
  try {
    const artist =
      song.artists?.primary?.map((a) => a.name).join(", ") ||
      song.primaryArtists ||
      song.artist ||
      "";
    const res = await axios.get("/api/lossless", {
      params: {
        title: song.name,
        artist,
        duration: Number(song.duration) || 0,
        quality: "lossless",
        ...(forDownload ? { forDownload: "1" } : {}),
      },
      signal,
      timeout: 8500,
    });
    return res?.data?.found && res?.data?.url
      ? res.data
      : { found: false, url: null };
  } catch {
    return { found: false, url: null };
  }
}
