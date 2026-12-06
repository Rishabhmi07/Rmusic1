"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  FaPlay,
  FaPause,
  FaStepBackward,
  FaStepForward,
  FaVolumeUp,
  FaVolumeMute,
  FaRandom,
  FaRedo,
  FaHeart,
  FaRegHeart,
  FaExpandAlt,
  FaDownload,
} from "react-icons/fa";
import { MdQueueMusic, MdLyrics } from "react-icons/md";
import toast from "react-hot-toast";
import {
  setIsPlaying,
  togglePlayPause,
  playNext,
  playPrev,
  setVolume,
  toggleMute,
  toggleShuffle,
  cycleRepeat,
  appendSuggestionsToQueue,
  setFullPlayerOpen,
  setQueueOpen,
  setLyricsOpen,
  setRelatedSongs,
} from "@/redux/features/playerSlice";
import { addRecentlyPlayed } from "@/redux/features/librarySlice";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import { getRelatedSongs } from "@/services/saavnApi";
import {
  decodeHtml,
  formatDuration,
  getArtistNames,
  getAudioUrl,
  getImageUrl,
} from "@/lib/utils";
import FullPlayerModal from "./FullPlayerModal";
import LyricsDrawer from "./LyricsView";
import { downloadSongFile } from "./SongCard";

export default function PlayerBar() {
  const dispatch = useDispatch();
  const { toggleFavoriteWithSync } = useLibraryActions();
  const audioRef = useRef(null);
  const fetchedForSong = useRef(new Set());

  const {
    currentSong,
    queue,
    currentIndex,
    isPlaying,
    volume,
    isMuted,
    shuffle,
    repeat,
    autoPlaySimilar,
    audioQuality,
    isQueueOpen,
    isLyricsOpen,
    relatedForSongId,
  } = useSelector((state) => state.player);
  const { favorites } = useSelector((state) => state.library);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioUrl = getAudioUrl(currentSong?.downloadUrl, audioQuality);
  const isFavorite = favorites.some((f) => f.id === currentSong?.id);

  // Record recently played, fetch related songs for the current track, and auto-queue when needed
  useEffect(() => {
    if (!currentSong?.id) return;
    dispatch(addRecentlyPlayed(currentSong));
    document.title = `${decodeHtml(currentSong.name)} · Rmusic`;

    const needsRelated = relatedForSongId !== currentSong.id;
    const needsAutoAppend =
      autoPlaySimilar &&
      currentIndex >= queue.length - 1 &&
      !fetchedForSong.current.has(currentSong.id);

    if (needsRelated || needsAutoAppend) {
      let active = true;
      const excludeIds = queue.map((s) => s.id);
      getRelatedSongs(currentSong, excludeIds, 12).then((songs) => {
        if (!active || !songs?.length) return;
        dispatch(setRelatedSongs({ songId: currentSong.id, songs }));
        if (
          autoPlaySimilar &&
          !fetchedForSong.current.has(currentSong.id)
        ) {
          fetchedForSong.current.add(currentSong.id);
          dispatch(appendSuggestionsToQueue(songs.slice(0, 6)));
        }
      });
      return () => {
        active = false;
      };
    }
  }, [
    currentSong,
    currentIndex,
    queue,
    autoPlaySimilar,
    relatedForSongId,
    dispatch,
  ]);

  // Sync audio source and play/pause
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (audio.src !== audioUrl) {
      audio.src = audioUrl;
      audio.load();
    }
    if (isPlaying) {
      audio.play().catch(() => {
        dispatch(setIsPlaying(false));
      });
    } else {
      audio.pause();
    }
  }, [audioUrl, isPlaying, dispatch]);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const handleSeek = (val) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = val;
    setCurrentTime(val);
  };

  const handleEnded = () => {
    if (repeat === "one" && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    dispatch(playNext());
  };

  if (!currentSong) {
    return <audio ref={audioRef} className="hidden" />;
  }

  const title = decodeHtml(currentSong.name);
  const artists = getArtistNames(currentSong);
  const imageUrl = getImageUrl(currentSong.image, "150x150");
  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <>
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) =>
          setDuration(e.currentTarget.duration || currentSong.duration || 0)
        }
        onEnded={handleEnded}
        className="hidden"
      />

      <FullPlayerModal
        currentTime={currentTime}
        duration={duration}
        onSeek={handleSeek}
      />

      <LyricsDrawer currentTime={currentTime} onSeek={handleSeek} />

      <div className="fixed bottom-14 md:bottom-0 left-0 right-0 z-30 bg-[#121214] border-t border-zinc-800 px-3 sm:px-6 py-2.5">
        {/* Mobile top progress indicator */}
        <div className="md:hidden w-full h-0.5 bg-zinc-800 overflow-hidden mb-2">
          <div
            className="h-full bg-zinc-100 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Left: Track Info */}
          <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-none md:w-1/3">
            <div
              onClick={() => dispatch(setFullPlayerOpen(true))}
              className="relative w-11 h-11 rounded-md overflow-hidden bg-zinc-800 shrink-0 cursor-pointer group"
            >
              <img
                src={imageUrl}
                alt={title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <FaExpandAlt className="text-zinc-100 text-xs" />
              </div>
            </div>
            <div
              onClick={() => dispatch(setFullPlayerOpen(true))}
              className="min-w-0 cursor-pointer"
            >
              <p className="text-sm font-medium text-zinc-100 truncate">
                {title}
              </p>
              <p className="text-xs text-zinc-400 truncate">{artists}</p>
            </div>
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
              className={`hidden sm:inline-flex p-2 rounded-md hover:bg-zinc-800 transition-colors shrink-0 ${
                isFavorite
                  ? "text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
              aria-label="Toggle favourite"
            >
              {isFavorite ? (
                <FaHeart className="text-xs" />
              ) : (
                <FaRegHeart className="text-xs" />
              )}
            </button>
          </div>

          {/* Center: Playback Controls */}
          <div className="flex flex-col items-center md:w-1/3">
            <div className="flex items-center gap-2.5 sm:gap-4">
              <button
                type="button"
                onClick={() => dispatch(toggleShuffle())}
                className={`hidden sm:inline-flex p-1.5 rounded-md transition-colors ${
                  shuffle
                    ? "text-zinc-100 bg-zinc-800"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
                aria-label="Shuffle"
              >
                <FaRandom className="text-xs" />
              </button>
              <button
                type="button"
                onClick={() => dispatch(playPrev())}
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 transition-colors"
                aria-label="Previous"
              >
                <FaStepBackward className="text-sm" />
              </button>
              <button
                type="button"
                onClick={() => dispatch(togglePlayPause())}
                className="w-9 h-9 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center transition-colors"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <FaPause className="text-xs" />
                ) : (
                  <FaPlay className="text-xs ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => dispatch(playNext())}
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 transition-colors"
                aria-label="Next"
              >
                <FaStepForward className="text-sm" />
              </button>
              <button
                type="button"
                onClick={() => dispatch(cycleRepeat())}
                className={`hidden sm:inline-flex relative p-1.5 rounded-md transition-colors ${
                  repeat !== "off"
                    ? "text-zinc-100 bg-zinc-800"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
                aria-label="Repeat"
              >
                <FaRedo className="text-xs" />
                {repeat === "one" && (
                  <span className="absolute -top-1 -right-1 text-[9px] font-semibold text-zinc-100">
                    1
                  </span>
                )}
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2.5 w-full max-w-md mt-1.5">
              <span className="text-[11px] text-zinc-500 tabular-nums w-9 text-right">
                {formatDuration(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={Math.min(currentTime, duration || 100)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #fafafa ${progressPct}%, #27272a ${progressPct}%)`,
                }}
                className="flex-1 rmusic-range h-1 rounded-sm"
              />
              <span className="text-[11px] text-zinc-500 tabular-nums w-9">
                {formatDuration(duration)}
              </span>
            </div>
          </div>

          {/* Right: Lyrics, Queue, Download, Volume, Expand */}
          <div className="flex items-center justify-end gap-1 sm:gap-1.5 md:w-1/3">
            <button
              type="button"
              onClick={() => dispatch(setLyricsOpen(!isLyricsOpen))}
              title="Lyrics"
              className={`p-2 rounded-md transition-colors ${
                isLyricsOpen
                  ? "text-zinc-100 bg-zinc-800"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              }`}
              aria-label="Lyrics"
            >
              <MdLyrics className="text-base" />
            </button>
            <button
              type="button"
              onClick={() => dispatch(setQueueOpen(!isQueueOpen))}
              title="Queue & Related Songs"
              className={`p-2 rounded-md transition-colors ${
                isQueueOpen
                  ? "text-zinc-100 bg-zinc-800"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              }`}
              aria-label="Queue"
            >
              <MdQueueMusic className="text-base" />
            </button>
            <button
              type="button"
              onClick={() => downloadSongFile(currentSong, audioQuality)}
              title="Download song"
              className="hidden sm:inline-flex p-2 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            >
              <FaDownload className="text-xs" />
            </button>
            <div className="hidden lg:flex items-center gap-2 ml-1">
              <button
                type="button"
                onClick={() => dispatch(toggleMute())}
                className="text-zinc-400 hover:text-zinc-100 transition-colors"
                aria-label="Toggle mute"
              >
                {isMuted || volume === 0 ? (
                  <FaVolumeMute className="text-sm" />
                ) : (
                  <FaVolumeUp className="text-sm" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => dispatch(setVolume(Number(e.target.value)))}
                style={{
                  background: `linear-gradient(to right, #fafafa ${
                    (isMuted ? 0 : volume) * 100
                  }%, #27272a ${(isMuted ? 0 : volume) * 100}%)`,
                }}
                className="w-20 rmusic-range h-1 rounded-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => dispatch(setFullPlayerOpen(true))}
              title="Expand player"
              className="p-2 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            >
              <FaExpandAlt className="text-xs" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
