"use client";

import { useParams, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { FaPlay, FaTrash, FaMusic, FaTimes } from "react-icons/fa";
import toast from "react-hot-toast";
import { playSong } from "@/redux/features/playerSlice";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import SongCard from "@/components/SongCard";
import { getImageUrl } from "@/lib/utils";

export default function UserPlaylistDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const { deletePlaylistWithSync, removeSongFromPlaylistWithSync } =
    useLibraryActions();
  const playlist = useSelector((state) =>
    state.library.playlists.find((p) => p.id === id)
  );

  if (!playlist) {
    return (
      <div className="text-center py-16 text-zinc-500 text-sm">
        Playlist not found.
      </div>
    );
  }

  const cover = playlist.songs?.[0]?.image
    ? getImageUrl(playlist.songs[0].image, "500x500")
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 pb-6 border-b border-zinc-800">
        <div className="w-40 h-40 rounded-lg bg-[#121214] overflow-hidden flex items-center justify-center border border-zinc-800 shrink-0">
          {cover ? (
            <img
              src={cover}
              alt={playlist.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <FaMusic className="text-3xl text-zinc-600" />
          )}
        </div>
        <div className="text-center sm:text-left min-w-0 flex-1">
          <p className="text-xs font-medium text-zinc-500">Playlist</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-100 tracking-tight mt-1">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-sm text-zinc-400 mt-1">{playlist.description}</p>
          )}
          <p className="text-xs text-zinc-500 mt-2 tabular-nums">
            {playlist.songs.length}{" "}
            {playlist.songs.length === 1 ? "track" : "tracks"}
          </p>
          <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2.5">
            {playlist.songs.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  dispatch(
                    playSong({
                      song: playlist.songs[0],
                      queue: playlist.songs,
                    })
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors"
              >
                <FaPlay className="text-xs" />
                Play all
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                deletePlaylistWithSync(playlist.id);
                toast.success(`Deleted "${playlist.name}"`);
                router.push("/playlists");
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121214] hover:bg-[#18181b] border border-zinc-800 text-zinc-300 hover:text-zinc-100 text-sm transition-colors"
            >
              <FaTrash className="text-xs" />
              Delete playlist
            </button>
          </div>
        </div>
      </div>

      {playlist.songs.length === 0 ? (
        <div className="text-center py-12 border border-zinc-800 bg-[#121214] rounded-lg text-zinc-500 text-sm">
          This playlist is empty. Add songs using the + action on any track.
        </div>
      ) : (
        <div className="space-y-0.5">
          {playlist.songs.map((song) => (
            <div key={song.id} className="flex items-center gap-1 sm:gap-2">
              <div className="flex-1 min-w-0">
                <SongCard
                  song={song}
                  queue={playlist.songs}
                  variant="row"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  removeSongFromPlaylistWithSync(playlist.id, song.id);
                  toast.success("Removed from playlist");
                }}
                title="Remove from playlist"
                className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-[#18181b] transition-colors shrink-0"
              >
                <FaTimes className="text-xs" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
