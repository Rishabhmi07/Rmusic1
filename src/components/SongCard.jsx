"use client";

import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import {
  FaPlay,
  FaPause,
  FaHeart,
  FaRegHeart,
  FaPlus,
  FaDownload,
} from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";
import toast from "react-hot-toast";
import {
  playSong,
  togglePlayPause,
  addToQueue,
} from "@/redux/features/playerSlice";
import { openAddToPlaylistModal } from "@/redux/features/librarySlice";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import {
  decodeHtml,
  formatDuration,
  getArtistNames,
  getAudioUrl,
  getImageUrl,
} from "@/lib/utils";

export function downloadSongFile(song, quality = "320kbps") {
  const url = getAudioUrl(song?.downloadUrl, quality);
  if (!url) {
    toast.error("Download URL unavailable for this track");
    return;
  }
  const title = decodeHtml(song?.name || "track").replace(/[^\w\s-]/g, "");
  toast.promise(
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error("Download failed");
        return res.blob();
      })
      .then((blob) => {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `${title || "song"}.m4a`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(blobUrl);
      }),
    {
      loading: `Downloading ${decodeHtml(song?.name)}...`,
      success: "Download complete",
      error: "Could not download audio file",
    }
  );
}

export default function SongCard({ song, queue = [], variant = "card" }) {
  const dispatch = useDispatch();
  const { toggleFavoriteWithSync } = useLibraryActions();
  const { currentSong, isPlaying, audioQuality } = useSelector(
    (state) => state.player
  );
  const { favorites } = useSelector((state) => state.library);

  const isCurrent = currentSong?.id === song?.id;
  const isFavorite = favorites.some((f) => f.id === song?.id);
  const imageUrl = getImageUrl(song?.image, "500x500");
  const title = decodeHtml(song?.name || "Unknown Song");
  const artists = getArtistNames(song);

  const handlePlay = (e) => {
    e?.stopPropagation();
    if (isCurrent) {
      dispatch(togglePlayPause());
    } else {
      dispatch(
        playSong({
          song,
          queue: queue.length > 0 ? queue : [song],
        })
      );
    }
  };

  const handleFavorite = (e) => {
    e.stopPropagation();
    toggleFavoriteWithSync(song);
    toast.success(
      isFavorite ? "Removed from favourites" : "Added to favourites"
    );
  };

  const handleAddQueue = (e) => {
    e.stopPropagation();
    dispatch(addToQueue(song));
    toast.success("Added to queue");
  };

  const handleOpenPlaylist = (e) => {
    e.stopPropagation();
    dispatch(openAddToPlaylistModal(song));
  };

  if (variant === "row") {
    return (
      <div
        onClick={handlePlay}
        className={`group flex items-center justify-between gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors border ${
          isCurrent
            ? "bg-[#18181b] border-zinc-700"
            : "border-transparent hover:bg-[#121214]"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative w-11 h-11 rounded-md overflow-hidden shrink-0 bg-zinc-800">
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div
              className={`absolute inset-0 bg-black/55 flex items-center justify-center transition-opacity ${
                isCurrent ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            >
              {isCurrent && isPlaying ? (
                <FaPause className="text-zinc-100 text-xs" />
              ) : (
                <FaPlay className="text-zinc-100 text-xs ml-0.5" />
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={`text-sm font-medium truncate ${
                isCurrent ? "text-white" : "text-zinc-100"
              }`}
            >
              {title}
            </p>
            <p className="text-xs text-zinc-400 truncate">
              {artists}
              {song?.album?.id && (
                <>
                  {" · "}
                  <Link
                    href={`/album/${song.album.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="hover:text-zinc-200 hover:underline"
                  >
                    {decodeHtml(song.album.name)}
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="hidden sm:inline text-xs text-zinc-500 mr-2 tabular-nums">
            {formatDuration(song?.duration)}
          </span>
          <button
            type="button"
            onClick={handleFavorite}
            title={isFavorite ? "Remove favourite" : "Add to favourites"}
            className={`p-2 rounded-md hover:bg-zinc-800 transition-colors ${
              isFavorite
                ? "text-zinc-100"
                : "text-zinc-500 hover:text-zinc-200"
            }`}
          >
            {isFavorite ? (
              <FaHeart className="text-xs" />
            ) : (
              <FaRegHeart className="text-xs" />
            )}
          </button>
          <button
            type="button"
            onClick={handleAddQueue}
            title="Add to queue"
            className="p-2 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <MdQueueMusic className="text-base" />
          </button>
          <button
            type="button"
            onClick={handleOpenPlaylist}
            title="Add to playlist"
            className="p-2 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <FaPlus className="text-xs" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              downloadSongFile(song, audioQuality);
            }}
            title="Download track"
            className="hidden sm:inline-flex p-2 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            <FaDownload className="text-xs" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handlePlay}
      className={`group relative rounded-lg p-3 cursor-pointer transition-colors border ${
        isCurrent
          ? "bg-[#18181b] border-zinc-700"
          : "bg-[#121214] hover:bg-[#18181b] border-zinc-800/80 hover:border-zinc-700"
      }`}
    >
      <div className="relative aspect-square w-full rounded-md overflow-hidden bg-zinc-800 mb-3">
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <button
          type="button"
          onClick={handlePlay}
          aria-label={isCurrent && isPlaying ? "Pause" : "Play"}
          className={`absolute bottom-2 right-2 w-9 h-9 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center transition-all duration-150 ${
            isCurrent
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
        >
          {isCurrent && isPlaying ? (
            <FaPause className="text-xs" />
          ) : (
            <FaPlay className="text-xs ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={handleFavorite}
          aria-label="Toggle favourite"
          className={`absolute top-2 right-2 w-7 h-7 rounded-md bg-zinc-950/85 border border-zinc-800 text-zinc-100 flex items-center justify-center transition-opacity ${
            isFavorite ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          {isFavorite ? (
            <FaHeart className="text-[11px]" />
          ) : (
            <FaRegHeart className="text-[11px]" />
          )}
        </button>
      </div>
      <h3 className="text-sm font-medium text-zinc-100 truncate">{title}</h3>
      <p className="text-xs text-zinc-400 truncate mt-0.5">{artists}</p>
    </div>
  );
}
