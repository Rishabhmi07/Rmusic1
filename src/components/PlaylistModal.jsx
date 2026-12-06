"use client";

import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaTimes, FaPlus } from "react-icons/fa";
import toast from "react-hot-toast";
import {
  openAddToPlaylistModal,
  setCreatePlaylistOpen,
} from "@/redux/features/librarySlice";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import { decodeHtml } from "@/lib/utils";

export default function PlaylistModal() {
  const dispatch = useDispatch();
  const { createPlaylistWithSync, addSongToPlaylistWithSync } =
    useLibraryActions();
  const { playlists, playlistModalSong, isCreatePlaylistOpen } = useSelector(
    (state) => state.library
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const isOpen = Boolean(playlistModalSong) || isCreatePlaylistOpen;
  if (!isOpen) return null;

  const handleClose = () => {
    dispatch(openAddToPlaylistModal(null));
    dispatch(setCreatePlaylistOpen(false));
    setName("");
    setDescription("");
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a playlist name");
      return;
    }
    createPlaylistWithSync({
      name,
      description,
      initialSong: playlistModalSong || null,
    });
    toast.success(
      playlistModalSong
        ? `Created "${name.trim()}" and added track`
        : `Created playlist "${name.trim()}"`
    );
    handleClose();
  };

  const handleSelectPlaylist = (playlist) => {
    if (!playlistModalSong) return;
    addSongToPlaylistWithSync(playlist.id, playlistModalSong);
    toast.success(`Added to "${playlist.name}"`);
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md bg-[#121214] border border-zinc-800 rounded-lg p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-zinc-100">
            {playlistModalSong ? "Add to playlist" : "New playlist"}
          </h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#18181b] transition-colors"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>

        {playlistModalSong && (
          <div className="mb-5">
            <p className="text-xs text-zinc-400 mb-2.5 truncate">
              Track:{" "}
              <span className="text-zinc-100 font-medium">
                {decodeHtml(playlistModalSong.name)}
              </span>
            </p>
            {playlists.length > 0 ? (
              <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                {playlists.map((pl) => {
                  const alreadyIn = pl.songs.some(
                    (s) => s.id === playlistModalSong.id
                  );
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      disabled={alreadyIn}
                      onClick={() => handleSelectPlaylist(pl)}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-md bg-[#18181b] hover:bg-zinc-800 disabled:opacity-50 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100 truncate">
                          {pl.name}
                        </p>
                        <p className="text-xs text-zinc-500 tabular-nums">
                          {pl.songs.length}{" "}
                          {pl.songs.length === 1 ? "song" : "songs"}
                        </p>
                      </div>
                      <span className="text-xs text-zinc-300 font-medium ml-3 shrink-0">
                        {alreadyIn ? "Added" : "Add"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 py-2">
                No playlists yet. Create one below.
              </p>
            )}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="space-y-3 pt-3 border-t border-zinc-800"
        >
          <p className="text-xs font-medium text-zinc-400">
            {playlistModalSong ? "Or create a new playlist" : "Details"}
          </p>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Playlist name"
            className="w-full px-3 py-2 min-h-[40px] rounded-md bg-[#09090b] border border-zinc-800 text-base sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
            autoFocus
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="w-full px-3 py-2 min-h-[40px] rounded-md bg-[#09090b] border border-zinc-800 text-base sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
          />
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 min-h-[42px] rounded-md bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors"
          >
            <FaPlus className="text-xs" />
            Create playlist
          </button>
        </form>
      </div>
    </div>
  );
}
