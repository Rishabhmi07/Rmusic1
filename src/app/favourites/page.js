"use client";

import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaPlay, FaSearch } from "react-icons/fa";
import { playSong } from "@/redux/features/playerSlice";
import SongCard from "@/components/SongCard";
import { decodeHtml, getArtistNames } from "@/lib/utils";

export default function FavouritesPage() {
  const dispatch = useDispatch();
  const { favorites } = useSelector((state) => state.library);
  const [filter, setFilter] = useState("");

  const filtered = favorites.filter((song) => {
    if (!filter.trim()) return true;
    const q = filter.toLowerCase();
    return (
      decodeHtml(song.name).toLowerCase().includes(q) ||
      getArtistNames(song).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-100 tracking-tight">
            Favourites
          </h1>
          <p className="text-sm text-zinc-400 mt-1 tabular-nums">
            {favorites.length} {favorites.length === 1 ? "track" : "tracks"} saved
          </p>
        </div>

        {favorites.length > 0 && (
          <button
            type="button"
            onClick={() =>
              dispatch(playSong({ song: favorites[0], queue: favorites }))
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <FaPlay className="text-xs" />
            Play all
          </button>
        )}
      </div>

      {favorites.length > 0 && (
        <div className="relative max-w-sm">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs pointer-events-none" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter favourites..."
            className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-lg bg-[#121214] border border-zinc-800 text-base sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-16 border border-zinc-800 bg-[#121214] rounded-lg px-4">
          <p className="text-zinc-400 text-sm">
            {favorites.length === 0
              ? "No saved tracks yet. Use the heart button on any song to add it here."
              : "No tracks match your filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-0.5">
          {filtered.map((song) => (
            <SongCard
              key={song.id}
              song={song}
              queue={filtered}
              variant="row"
            />
          ))}
        </div>
      )}
    </div>
  );
}
