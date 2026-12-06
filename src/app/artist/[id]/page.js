"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { FaPlay } from "react-icons/fa";
import { getArtistById } from "@/services/saavnApi";
import { playSong } from "@/redux/features/playerSlice";
import SongCard from "@/components/SongCard";
import MediaCard from "@/components/MediaCard";
import { decodeHtml, getImageUrl } from "@/lib/utils";

export default function ArtistPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [state, setState] = useState({ id: null, artist: null });

  useEffect(() => {
    if (!id) return;
    let active = true;
    getArtistById(id, 0, 20, 12).then((res) => {
      if (active) setState({ id, artist: res });
    });
    return () => {
      active = false;
    };
  }, [id]);

  const loading = state.id !== id;
  const artist = state.artist;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse" />
        <div className="h-64 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse" />
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="text-center py-16 text-zinc-500 text-sm">
        Artist not found.
      </div>
    );
  }

  const topSongs = artist.topSongs || [];
  const topAlbums = artist.topAlbums || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 pb-6 border-b border-zinc-800">
        <img
          src={getImageUrl(artist.image, "500x500")}
          alt={decodeHtml(artist.name)}
          className="w-36 h-36 rounded-full object-cover border border-zinc-800 bg-[#121214] shrink-0"
        />
        <div className="text-center sm:text-left min-w-0 flex-1">
          <p className="text-xs font-medium text-zinc-500">
            Artist{artist.isVerified ? " · Verified" : ""}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-100 tracking-tight mt-1">
            {decodeHtml(artist.name)}
          </h1>
          <p className="text-xs text-zinc-500 mt-2 tabular-nums">
            {artist.followerCount
              ? `${Number(artist.followerCount).toLocaleString()} followers`
              : artist.dominantLanguage || ""}
          </p>
          {topSongs.length > 0 && (
            <button
              type="button"
              onClick={() =>
                dispatch(playSong({ song: topSongs[0], queue: topSongs }))
              }
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors"
            >
              <FaPlay className="text-xs" />
              Play top tracks
            </button>
          )}
        </div>
      </div>

      {topSongs.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-zinc-100 mb-3">
            Popular tracks
          </h2>
          <div className="space-y-0.5">
            {topSongs.map((song) => (
              <SongCard
                key={song.id}
                song={song}
                queue={topSongs}
                variant="row"
              />
            ))}
          </div>
        </section>
      )}

      {topAlbums.length > 0 && (
        <section className="pt-6 border-t border-zinc-800/80">
          <h2 className="text-lg font-semibold text-zinc-100 mb-4">
            Top albums
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {topAlbums.map((album) => (
              <MediaCard key={album.id} item={album} type="album" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
