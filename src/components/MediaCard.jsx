"use client";

import Link from "next/link";
import { FaPlay } from "react-icons/fa";
import { decodeHtml, getArtistNames, getImageUrl } from "@/lib/utils";

export default function MediaCard({ item, type = "album" }) {
  const resolvedType = item?.type || type;
  const href =
    resolvedType === "artist"
      ? `/artist/${item.id}`
      : resolvedType === "playlist"
      ? `/playlist/${item.id}`
      : `/album/${item.id}`;

  const title = decodeHtml(item?.name || item?.title || "Untitled");
  const subtitle =
    resolvedType === "artist"
      ? "Artist"
      : resolvedType === "playlist"
      ? item?.songCount
        ? `${item.songCount} Songs`
        : decodeHtml(item?.language || "Playlist")
      : getArtistNames(item);

  const imageUrl = getImageUrl(item?.image, "500x500");
  const isArtist = resolvedType === "artist";

  return (
    <Link
      href={href}
      className="group block bg-[#121214] hover:bg-[#18181b] border border-zinc-800/80 hover:border-zinc-700 rounded-lg p-2.5 sm:p-3 transition-colors"
    >
      <div
        className={`relative aspect-square w-full overflow-hidden bg-zinc-800 mb-2.5 sm:mb-3 ${
          isArtist ? "rounded-full" : "rounded-md"
        }`}
      >
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {!isArtist && (
          <div className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-zinc-100 text-zinc-950 flex items-center justify-center opacity-100 md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0 transition-all duration-150">
            <FaPlay className="text-xs ml-0.5" />
          </div>
        )}
      </div>
      <h3
        className={`text-sm font-medium text-zinc-100 truncate ${
          isArtist ? "text-center" : ""
        }`}
      >
        {title}
      </h3>
      <p
        className={`text-xs text-zinc-400 truncate mt-0.5 capitalize ${
          isArtist ? "text-center" : ""
        }`}
      >
        {subtitle}
      </p>
    </Link>
  );
}
