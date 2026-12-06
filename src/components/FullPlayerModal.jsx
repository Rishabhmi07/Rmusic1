"use client";

import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  FaChevronDown,
  FaPlay,
  FaPause,
  FaStepBackward,
  FaStepForward,
  FaRandom,
  FaRedo,
  FaHeart,
  FaRegHeart,
  FaDownload,
  FaPlus,
} from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";
import toast from "react-hot-toast";
import {
  setFullPlayerOpen,
  setQueueOpen,
  togglePlayPause,
  playNext,
  playPrev,
  toggleShuffle,
  cycleRepeat,
} from "@/redux/features/playerSlice";
import { openAddToPlaylistModal } from "@/redux/features/librarySlice";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import {
  decodeHtml,
  formatDuration,
  getArtistNames,
  getImageUrl,
} from "@/lib/utils";
import { downloadSongFile } from "./SongCard";
import { LyricsContent } from "./LyricsView";

export default function FullPlayerModal({
  currentTime,
  duration,
  onSeek,
}) {
  const dispatch = useDispatch();
  const { toggleFavoriteWithSync, updateAudioQualityWithSync } =
    useLibraryActions();
  const {
    currentSong,
    isPlaying,
    shuffle,
    repeat,
    audioQuality,
    isFullPlayerOpen,
  } = useSelector((state) => state.player);
  const { favorites } = useSelector((state) => state.library);

  const [showLyrics, setShowLyrics] = useState(false);

  if (!isFullPlayerOpen || !currentSong) return null;

  const isFavorite = favorites.some((f) => f.id === currentSong.id);
  const title = decodeHtml(currentSong.name);
  const artists = getArtistNames(currentSong);
  const imageUrl = getImageUrl(currentSong.image, "500x500");
  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#09090b] flex flex-col justify-between p-5 sm:p-8 overflow-y-auto">
      <div className="flex items-center justify-between max-w-3xl w-full mx-auto">
        <button
          type="button"
          onClick={() => dispatch(setFullPlayerOpen(false))}
          className="p-2.5 rounded-md bg-[#121214] border border-zinc-800 hover:bg-[#18181b] text-zinc-200 transition-colors"
          aria-label="Minimize player"
        >
          <FaChevronDown className="text-xs" />
        </button>

        <div className="flex items-center bg-[#121214] border border-zinc-800 rounded-lg p-1 gap-1">
          <button
            type="button"
            onClick={() => setShowLyrics(false)}
            className={`px-3.5 py-1 rounded-md text-xs font-medium transition-colors ${
              !showLyrics
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Track
          </button>
          <button
            type="button"
            onClick={() => setShowLyrics(true)}
            className={`px-3.5 py-1 rounded-md text-xs font-medium transition-colors ${
              showLyrics
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Lyrics
          </button>
        </div>

        <select
          aria-label="Audio quality"
          value={audioQuality}
          onChange={(e) => updateAudioQualityWithSync(e.target.value)}
          className="bg-[#121214] border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
        >
          <option value="320kbps" className="bg-[#121214]">
            320 kbps
          </option>
          <option value="160kbps" className="bg-[#121214]">
            160 kbps
          </option>
          <option value="96kbps" className="bg-[#121214]">
            96 kbps
          </option>
        </select>
      </div>

      <div className="flex flex-col items-center my-auto py-6 max-w-md w-full mx-auto">
        {showLyrics ? (
          <div className="w-full h-72 sm:h-80 overflow-y-auto px-4 py-3 rounded-lg bg-[#121214] border border-zinc-800 mb-6">
            <LyricsContent
              song={currentSong}
              currentTime={currentTime}
              onSeek={onSeek}
            />
          </div>
        ) : (
          <div className="w-64 h-64 sm:w-76 sm:h-76 rounded-lg overflow-hidden border border-zinc-800 bg-[#121214] mb-8">
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="w-full flex items-center justify-between gap-4 mb-6">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-zinc-100 truncate">
              {title}
            </h2>
            <p className="text-sm text-zinc-400 truncate mt-0.5">{artists}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                toggleFavoriteWithSync(currentSong);
                toast.success(
                  isFavorite
                    ? "Removed from favourites"
                    : "Added to favourites"
                );
              }}
              aria-label="Toggle favourite"
              className="p-2.5 rounded-md bg-[#121214] border border-zinc-800 hover:bg-[#18181b] text-zinc-200 transition-colors"
            >
              {isFavorite ? (
                <FaHeart className="text-zinc-100 text-xs" />
              ) : (
                <FaRegHeart className="text-zinc-400 text-xs" />
              )}
            </button>
            <button
              type="button"
              onClick={() => dispatch(openAddToPlaylistModal(currentSong))}
              className="p-2.5 rounded-md bg-[#121214] border border-zinc-800 hover:bg-[#18181b] text-zinc-300 transition-colors"
              title="Add to playlist"
            >
              <FaPlus className="text-xs" />
            </button>
            <button
              type="button"
              onClick={() => downloadSongFile(currentSong, audioQuality)}
              className="p-2.5 rounded-md bg-[#121214] border border-zinc-800 hover:bg-[#18181b] text-zinc-300 transition-colors"
              title="Download"
            >
              <FaDownload className="text-xs" />
            </button>
          </div>
        </div>

        {/* Seek Bar */}
        <div className="w-full mb-6">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={Math.min(currentTime, duration || 100)}
            onChange={(e) => onSeek(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #fafafa ${progressPct}%, #27272a ${progressPct}%)`,
            }}
            className="w-full rmusic-range rounded-sm h-1"
          />
          <div className="flex justify-between text-xs text-zinc-500 mt-2 tabular-nums">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="w-full flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => dispatch(toggleShuffle())}
            className={`p-2 rounded-md transition-colors ${
              shuffle
                ? "text-zinc-100 bg-zinc-800"
                : "text-zinc-500 hover:text-zinc-200"
            }`}
            aria-label="Shuffle"
          >
            <FaRandom className="text-sm" />
          </button>

          <button
            type="button"
            onClick={() => dispatch(playPrev())}
            className="p-3 rounded-md text-zinc-300 hover:text-white transition-colors"
            aria-label="Previous"
          >
            <FaStepBackward className="text-lg" />
          </button>

          <button
            type="button"
            onClick={() => dispatch(togglePlayPause())}
            className="w-14 h-14 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center transition-colors"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <FaPause className="text-base" />
            ) : (
              <FaPlay className="text-base ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => dispatch(playNext())}
            className="p-3 rounded-md text-zinc-300 hover:text-white transition-colors"
            aria-label="Next"
          >
            <FaStepForward className="text-lg" />
          </button>

          <button
            type="button"
            onClick={() => dispatch(cycleRepeat())}
            className={`relative p-2 rounded-md transition-colors ${
              repeat !== "off"
                ? "text-zinc-100 bg-zinc-800"
                : "text-zinc-500 hover:text-zinc-200"
            }`}
            aria-label="Repeat"
          >
            <FaRedo className="text-sm" />
            {repeat === "one" && (
              <span className="absolute -top-1 -right-1 text-[9px] font-semibold bg-zinc-100 text-zinc-950 w-3.5 h-3.5 rounded-sm flex items-center justify-center">
                1
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="max-w-3xl w-full mx-auto flex justify-center">
        <button
          type="button"
          onClick={() => {
            dispatch(setFullPlayerOpen(false));
            dispatch(setQueueOpen(true));
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121214] border border-zinc-800 hover:bg-[#18181b] text-xs font-medium text-zinc-200 transition-colors"
        >
          <MdQueueMusic className="text-base text-zinc-400" />
          Queue &amp; Related
        </button>
      </div>
    </div>
  );
}
