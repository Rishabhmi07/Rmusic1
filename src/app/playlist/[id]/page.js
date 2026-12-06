"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { FaPlay } from "react-icons/fa";
import { getPlaylistById } from "@/services/saavnApi";
import { playSong } from "@/redux/features/playerSlice";
import SongCard from "@/components/SongCard";
import { decodeHtml, getImageUrl } from "@/lib/utils";

export default function SaavnPlaylistPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [state, setState] = useState({ id: null, playlist: null });

  useEffect(() => {
    if (!id) return;
    let active = true;
    getPlaylistById(id, 0, 50).then((res) => {
      if (active) setState({ id, playlist: res });
    });
    return () => {
      active = false;
    };
  }, [id]);

  const loading = state.id !== id;
  const playlist = state.playlist;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse" />
        <div className="h-64 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse" />
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="text-center py-16 text-zinc-500 text-sm">
        Playlist not found.
      </div>
    );
  }

  const songs = playlist.songs || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 pb-6 border-b border-zinc-800">
        <img
          src={getImageUrl(playlist.image, "500x500")}
          alt={decodeHtml(playlist.name)}
          className="w-40 h-40 rounded-lg object-cover border border-zinc-800 bg-[#121214] shrink-0"
        />
        <div className="text-center sm:text-left min-w-0 flex-1">
          <p className="text-xs font-medium text-zinc-500">Playlist</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-100 tracking-tight mt-1">
            {decodeHtml(playlist.name)}
          </h1>
          {playlist.description && (
            <p className="text-sm text-zinc-400 mt-1">
              {decodeHtml(playlist.description)}
            </p>
          )}
          <p className="text-xs text-zinc-500 mt-2 tabular-nums">
            {songs.length} {songs.length === 1 ? "track" : "tracks"}
            {playlist.language ? ` · ${playlist.language}` : ""}
          </p>
          {songs.length > 0 && (
            <button
              type="button"
              onClick={() =>
                dispatch(playSong({ song: songs[0], queue: songs }))
              }
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors"
            >
              <FaPlay className="text-xs" />
              Play playlist
            </button>
          )}
        </div>
      </div>

      <div className="space-y-0.5">
        {songs.map((song) => (
          <SongCard
            key={song.id}
            song={song}
            queue={songs}
            variant="row"
          />
        ))}
      </div>
    </div>
  );
}
