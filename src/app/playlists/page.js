"use client";

import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { FaPlus, FaMusic, FaTrash, FaPlay } from "react-icons/fa";
import toast from "react-hot-toast";
import { setCreatePlaylistOpen } from "@/redux/features/librarySlice";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import { playSong } from "@/redux/features/playerSlice";
import { getImageUrl } from "@/lib/utils";

export default function PlaylistsPage() {
  const dispatch = useDispatch();
  const { deletePlaylistWithSync } = useLibraryActions();
  const { playlists } = useSelector((state) => state.library);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-100 tracking-tight">
            Playlists
          </h1>
          <p className="text-sm text-zinc-400 mt-1 tabular-nums">
            {playlists.length}{" "}
            {playlists.length === 1 ? "playlist" : "playlists"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(setCreatePlaylistOpen(true))}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
        >
          <FaPlus className="text-xs" />
          New playlist
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="text-center py-16 border border-zinc-800 bg-[#121214] rounded-lg px-4">
          <p className="text-zinc-200 text-sm font-medium">No playlists yet</p>
          <p className="text-zinc-500 text-sm mt-1 mb-5">
            Create a playlist to organize your saved tracks.
          </p>
          <button
            type="button"
            onClick={() => dispatch(setCreatePlaylistOpen(true))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors"
          >
            <FaPlus className="text-xs" />
            Create playlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map((pl) => {
            const cover = pl.songs?.[0]?.image
              ? getImageUrl(pl.songs[0].image, "500x500")
              : null;
            return (
              <div
                key={pl.id}
                className="group bg-[#121214] hover:bg-[#18181b] border border-zinc-800 rounded-lg p-3.5 flex items-center gap-3.5 transition-colors"
              >
                <Link
                  href={`/playlists/${pl.id}`}
                  className="w-16 h-16 rounded-md bg-zinc-800 overflow-hidden flex items-center justify-center shrink-0"
                >
                  {cover ? (
                    <img
                      src={cover}
                      alt={pl.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FaMusic className="text-base text-zinc-500" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/playlists/${pl.id}`}
                    className="text-sm font-semibold text-zinc-100 hover:underline truncate block"
                  >
                    {pl.name}
                  </Link>
                  <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                    {pl.songs.length}{" "}
                    {pl.songs.length === 1 ? "song" : "songs"}
                  </p>
                  {pl.description && (
                    <p className="text-xs text-zinc-500 truncate mt-0.5">
                      {pl.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {pl.songs.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(
                          playSong({ song: pl.songs[0], queue: pl.songs })
                        )
                      }
                      title="Play playlist"
                      className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center transition-colors"
                    >
                      <FaPlay className="text-[11px] ml-0.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      deletePlaylistWithSync(pl.id);
                      toast.success(`Deleted "${pl.name}"`);
                    }}
                    title="Delete playlist"
                    className="p-2 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
                  >
                    <FaTrash className="text-xs" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
