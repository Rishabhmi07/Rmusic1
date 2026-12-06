export function decodeHtml(text) {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/");
}

export function formatDuration(seconds) {
  if (!seconds || Number.isNaN(Number(seconds))) return "0:00";
  const total = Math.floor(Number(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export function getImageUrl(images, preferredQuality = "500x500") {
  if (!images) return "/icon.svg";
  if (typeof images === "string") return images;
  if (!Array.isArray(images) || images.length === 0) return "/icon.svg";
  const match = images.find((img) => img?.quality === preferredQuality);
  if (match?.url) return match.url;
  const last = images[images.length - 1];
  return last?.url || last?.link || "/icon.svg";
}

export function getAudioUrl(downloadUrls, preferredQuality = "320kbps") {
  if (!Array.isArray(downloadUrls) || downloadUrls.length === 0) return "";
  const match = downloadUrls.find((d) => d?.quality === preferredQuality);
  if (match?.url) return match.url;
  const fallbackOrder = ["320kbps", "160kbps", "96kbps", "48kbps", "12kbps"];
  for (const q of fallbackOrder) {
    const found = downloadUrls.find((d) => d?.quality === q);
    if (found?.url) return found.url;
  }
  const last = downloadUrls[downloadUrls.length - 1];
  return last?.url || last?.link || "";
}

export function getArtistNames(item) {
  if (!item) return "Unknown Artist";
  if (typeof item.artist === "string" && item.artist.trim()) {
    return decodeHtml(item.artist);
  }
  if (item.artists?.primary && Array.isArray(item.artists.primary) && item.artists.primary.length > 0) {
    return item.artists.primary.map((a) => decodeHtml(a.name)).join(", ");
  }
  if (item.artists?.all && Array.isArray(item.artists.all) && item.artists.all.length > 0) {
    return item.artists.all
      .slice(0, 3)
      .map((a) => decodeHtml(a.name))
      .join(", ");
  }
  if (typeof item.primaryArtists === "string" && item.primaryArtists.trim()) {
    return decodeHtml(item.primaryArtists);
  }
  return "Unknown Artist";
}

export function formatPlayCount(count) {
  if (!count) return "";
  const n = Number(count);
  if (Number.isNaN(n)) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M plays`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K plays`;
  return `${n} plays`;
}
