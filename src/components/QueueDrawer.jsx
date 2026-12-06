"use client";

import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  FaTimes,
  FaTrash,
  FaPlay,
  FaPause,
  FaPlus,
  FaSyncAlt,
} from "react-icons/fa";
import toast from "react-hot-toast";
import {
  playSong,
  togglePlayPause,
  addToQueue,
  removeFromQueue,
  clearQueue,
  setQueueOpen,
  setRelatedSongs,
} from "@/redux/features/playerSlice";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import { getRelatedSongs } from "@/services/saavnApi";
import { decodeHtml, getArtistNames, getImageUrl } from "@/lib/utils";

export default function QueueDrawer() {
  const dispatch = useDispatch();
  const { toggleAutoPlayWithSync } = useLibraryActions();
  const {
    queue,
    currentSong,
    isPlaying,
    isQueueOpen,
    autoPlaySimilar,
    relatedSongs,
  } = useSelector((state) => state.player);

  const [refreshing, setRefreshing] = useState(false);

  if (!isQueueOpen) return null;

  const queueIds = new Set(queue.map((s) => s.id));
  const filteredRelated = relatedSongs.filter(
    (s) => s?.id && s.id !== currentSong?.id && !queueIds.has(s.id)
  );

  const handleRefreshRelated = async () => {
    if (!currentSong?.id || refreshing) return;
    setRefreshing(true);
    try {
      const excludeIds = [
        ...queue.map((s) => s.id),
        ...relatedSongs.map((s) => s.id),
      ];
      const fresh = await getRelatedSongs(currentSong, excludeIds, 12);
      if (fresh.length > 0) {
        dispatch(setRelatedSongs({ songId: currentSong.id, songs: fresh }));
      } else {
        const retry = await getRelatedSongs(
          currentSong,
          queue.map((s) => s.id),
          12
        );
        dispatch(setRelatedSongs({ songId: currentSong.id, songs: retry }));
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black/70 flex justify-end"
      onClick={() => dispatch(setQueueOpen(false))}
    >
      <aside
        className="w-full max-w-sm bg-[#09090b] sm:border-l border-zinc-800 h-full flex flex-col pb-36 md:pb-24"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-zinc-800">
          <div>
            <h3 className="text-base font-semibold text-zinc-100">Queue</h3>
            <p className="text-xs text-zinc-500 tabular-nums">
              {queue.length} {queue.length === 1 ? "track" : "tracks"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {queue.length > 1 && (
              <button
                type="button"
                onClick={() => dispatch(clearQueue())}
                className="text-xs text-zinc-400 hover:text-zinc-100 px-2.5 py-1.5 min-h-[36px] rounded-md hover:bg-[#18181b] transition-colors"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => dispatch(setQueueOpen(false))}
              className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#18181b] transition-colors"
              aria-label="Close queue"
            >
              <FaTimes className="text-xs" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-zinc-800 flex items-center justify-between bg-[#121214]">
          <span className="text-xs text-zinc-300">Auto-queue related tracks</span>
          <button
            type="button"
            onClick={toggleAutoPlayWithSync}
            aria-label="Toggle auto-queue related tracks"
            className={`w-10 h-5 rounded-md transition-colors p-0.5 ${
              autoPlaySimilar ? "bg-zinc-100" : "bg-zinc-800"
            }`}
          >
            <div
              className={`w-4 h-4 rounded-sm transition-transform ${
                autoPlaySimilar
                  ? "translate-x-5 bg-zinc-950"
                  : "translate-x-0 bg-zinc-400"
              }`}
            />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-5">
          {/* Active Queue */}
          <div>
            <p className="px-2 mb-2 text-xs font-medium text-zinc-500">
              Up next
            </p>
            {queue.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">
                Your queue is empty.
              </p>
            ) : (
              <div className="space-y-0.5">
                {queue.map((song, idx) => {
                  const isCurrent = currentSong?.id === song.id;
                  return (
                    <div
                      key={`${song.id}-${idx}`}
                      onClick={() =>
                        isCurrent
                          ? dispatch(togglePlayPause())
                          : dispatch(playSong({ song, queue }))
                      }
                      className={`group flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors border ${
                        isCurrent
                          ? "bg-[#18181b] border-zinc-700"
                          : "border-transparent hover:bg-[#121214]"
                      }`}
                    >
                      <div className="relative w-10 h-10 rounded-md overflow-hidden shrink-0 bg-zinc-800">
                        <img
                          src={getImageUrl(song.image, "150x150")}
                          alt={decodeHtml(song.name)}
                          className="w-full h-full object-cover"
                        />
                        <div
                          className={`absolute inset-0 bg-black/55 flex items-center justify-center ${
                            isCurrent
                              ? "opacity-100"
                              : "opacity-0 md:group-hover:opacity-100"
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
                        <p className="text-sm font-medium text-zinc-100 truncate">
                          {decodeHtml(song.name)}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {getArtistNames(song)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          dispatch(removeFromQueue(song.id));
                        }}
                        title="Remove from queue"
                        className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-500 hover:text-zinc-100 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Related Songs */}
          {currentSong && (
            <div className="pt-4 border-t border-zinc-800">
              <div className="flex items-center justify-between px-2 mb-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-300 truncate">
                    Related to {decodeHtml(currentSong.name)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRefreshRelated}
                  title="Refresh related songs"
                  className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-[#18181b] transition-colors shrink-0"
                >
                  <FaSyncAlt
                    className={`text-xs ${refreshing ? "animate-spin" : ""}`}
                  />
                </button>
              </div>

              {filteredRelated.length === 0 ? (
                <p className="text-xs text-zinc-500 px-2 py-4">
                  {refreshing
                    ? "Finding related songs..."
                    : "No related songs available."}
                </p>
              ) : (
                <div className="space-y-0.5">
                  {filteredRelated.map((song) => (
                    <div
                      key={`related-${song.id}`}
                      onClick={() =>
                        dispatch(
                          playSong({
                            song,
                            queue: [song],
                          })
                        )
                      }
                      className="group flex items-center gap-3 p-2 rounded-lg hover:bg-[#121214] cursor-pointer transition-colors"
                    >
                      <div className="relative w-10 h-10 rounded-md overflow-hidden shrink-0 bg-zinc-800">
                        <img
                          src={getImageUrl(song.image, "150x150")}
                          alt={decodeHtml(song.name)}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/55 flex items-center justify-center opacity-0 md:group-hover:opacity-100 transition-opacity">
                          <FaPlay className="text-zinc-100 text-xs ml-0.5" />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-zinc-200 truncate">
                          {decodeHtml(song.name)}
                        </p>
                        <p className="text-xs text-zinc-500 truncate">
                          {getArtistNames(song)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          dispatch(addToQueue(song));
                          toast.success(`Added "${decodeHtml(song.name)}" to queue`);
                        }}
                        title="Add to queue"
                        className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#18181b] transition-colors shrink-0"
                      >
                        <FaPlus className="text-xs" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
