import { createSlice } from "@reduxjs/toolkit";
import { v4 as uuidv4 } from "uuid";

const initialState = {
  favorites: [],
  playlists: [],
  recentlyPlayed: [],
  selectedLanguage: "hindi",
  playlistModalSong: null,
  isCreatePlaylistOpen: false,
};

const librarySlice = createSlice({
  name: "library",
  initialState,
  reducers: {
    toggleFavorite: (state, action) => {
      const song = action.payload;
      if (!song?.id) return;
      const idx = state.favorites.findIndex((s) => s.id === song.id);
      if (idx >= 0) {
        state.favorites.splice(idx, 1);
      } else {
        state.favorites.unshift(song);
      }
    },
    addRecentlyPlayed: (state, action) => {
      const song = action.payload;
      if (!song?.id) return;
      state.recentlyPlayed = [
        song,
        ...state.recentlyPlayed.filter((s) => s.id !== song.id),
      ].slice(0, 24);
    },
    createPlaylist: (state, action) => {
      const { id, name, description = "", initialSong = null } = action.payload;
      if (!name?.trim()) return;
      state.playlists.unshift({
        id: id || uuidv4(),
        name: name.trim(),
        description: description.trim(),
        songs: initialSong ? [initialSong] : [],
        createdAt: new Date().toISOString(),
      });
    },
    deletePlaylist: (state, action) => {
      const playlistId = action.payload;
      state.playlists = state.playlists.filter((p) => p.id !== playlistId);
    },
    renamePlaylist: (state, action) => {
      const { id, name, description } = action.payload;
      const pl = state.playlists.find((p) => p.id === id);
      if (pl && name?.trim()) {
        pl.name = name.trim();
        if (typeof description === "string") {
          pl.description = description.trim();
        }
      }
    },
    addSongToPlaylist: (state, action) => {
      const { playlistId, song } = action.payload;
      const pl = state.playlists.find((p) => p.id === playlistId);
      if (pl && song?.id) {
        if (!pl.songs.some((s) => s.id === song.id)) {
          pl.songs.push(song);
        }
      }
    },
    removeSongFromPlaylist: (state, action) => {
      const { playlistId, songId } = action.payload;
      const pl = state.playlists.find((p) => p.id === playlistId);
      if (pl) {
        pl.songs = pl.songs.filter((s) => s.id !== songId);
      }
    },
    setSelectedLanguage: (state, action) => {
      state.selectedLanguage = action.payload || "hindi";
    },
    openAddToPlaylistModal: (state, action) => {
      state.playlistModalSong = action.payload || null;
    },
    setCreatePlaylistOpen: (state, action) => {
      state.isCreatePlaylistOpen = Boolean(action.payload);
    },
    hydrateFromCloud: (state, action) => {
      const { favorites, playlists, selectedLanguage } = action.payload || {};
      if (Array.isArray(favorites)) {
        const mergedFavMap = new Map();
        for (const s of favorites) {
          if (s?.id) mergedFavMap.set(s.id, s);
        }
        for (const s of state.favorites) {
          if (s?.id && !mergedFavMap.has(s.id)) mergedFavMap.set(s.id, s);
        }
        state.favorites = Array.from(mergedFavMap.values());
      }
      if (Array.isArray(playlists)) {
        const mergedPlMap = new Map();
        for (const pl of playlists) {
          if (pl?.id) mergedPlMap.set(pl.id, pl);
        }
        for (const pl of state.playlists) {
          if (pl?.id && !mergedPlMap.has(pl.id)) mergedPlMap.set(pl.id, pl);
        }
        state.playlists = Array.from(mergedPlMap.values());
      }
      if (selectedLanguage) {
        state.selectedLanguage = selectedLanguage;
      }
    },
  },
});

export const {
  toggleFavorite,
  addRecentlyPlayed,
  createPlaylist,
  deletePlaylist,
  renamePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist,
  setSelectedLanguage,
  openAddToPlaylistModal,
  setCreatePlaylistOpen,
  hydrateFromCloud,
} = librarySlice.actions;

export default librarySlice.reducer;
