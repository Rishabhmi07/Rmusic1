"use client";

import { useDispatch, useSelector } from "react-redux";
import { v4 as uuidv4 } from "uuid";
import { auth } from "@/lib/firebase";
import {
  saveFavoriteToCloud,
  removeFavoriteFromCloud,
  createPlaylistInCloud,
  deletePlaylistInCloud,
  addTrackToPlaylistInCloud,
  removeTrackFromPlaylistInCloud,
  updateUserSettingsInCloud,
} from "@/lib/cloudLibrary";
import {
  toggleFavorite,
  createPlaylist,
  deletePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist,
  setSelectedLanguage,
} from "@/redux/features/librarySlice";
import {
  setAudioQuality,
  toggleAutoPlaySimilar,
  setPreferLossless,
  togglePreferLossless,
} from "@/redux/features/playerSlice";

export function useLibraryActions() {
  const dispatch = useDispatch();
  const { favorites, playlists } = useSelector((state) => state.library);
  const { autoPlaySimilar, preferLossless } = useSelector((state) => state.player);

  const toggleFavoriteWithSync = async (song) => {
    if (!song?.id) return false;
    const exists = favorites.some((f) => f.id === song.id);
    dispatch(toggleFavorite(song));
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        if (exists) {
          await removeFavoriteFromCloud(uid, song.id);
        } else {
          await saveFavoriteToCloud(uid, song);
        }
      } catch (err) {
        console.error(err);
      }
    }
    return !exists;
  };

  const createPlaylistWithSync = async ({ name, description = "", initialSong = null }) => {
    const id = uuidv4();
    const playlistObj = {
      id,
      name: name.trim(),
      description: description.trim(),
      songs: initialSong ? [initialSong] : [],
      createdAt: new Date().toISOString(),
    };
    dispatch(createPlaylist({ id, name, description, initialSong }));
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await createPlaylistInCloud(uid, playlistObj);
      } catch (err) {
        console.error(err);
      }
    }
    return id;
  };

  const deletePlaylistWithSync = async (playlistId) => {
    dispatch(deletePlaylist(playlistId));
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await deletePlaylistInCloud(uid, playlistId);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const addSongToPlaylistWithSync = async (playlistId, song) => {
    const target = playlists.find((p) => p.id === playlistId);
    const nextCount = (target?.songs?.length || 0) + 1;
    dispatch(addSongToPlaylist({ playlistId, song }));
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await addTrackToPlaylistInCloud(uid, playlistId, song, nextCount);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const removeSongFromPlaylistWithSync = async (playlistId, songId) => {
    const target = playlists.find((p) => p.id === playlistId);
    const nextCount = Math.max(0, (target?.songs?.length || 1) - 1);
    dispatch(removeSongFromPlaylist({ playlistId, songId }));
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await removeTrackFromPlaylistInCloud(uid, playlistId, songId, nextCount);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const updateLanguageWithSync = async (lang) => {
    dispatch(setSelectedLanguage(lang));
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await updateUserSettingsInCloud(uid, { preferredLanguage: lang });
      } catch (err) {
        console.error(err);
      }
    }
  };

  const updateAudioQualityWithSync = async (quality) => {
    dispatch(setAudioQuality(quality));
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await updateUserSettingsInCloud(uid, { audioQuality: quality });
      } catch (err) {
        console.error(err);
      }
    }
  };

  const toggleAutoPlayWithSync = async () => {
    const nextVal = !autoPlaySimilar;
    dispatch(toggleAutoPlaySimilar());
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        await updateUserSettingsInCloud(uid, { autoPlaySimilar: nextVal });
      } catch (err) {
        console.error(err);
      }
    }
  };

  const setPreferLosslessWithSync = (enabled) => {
    const nextVal = Boolean(enabled);
    dispatch(setPreferLossless(nextVal));
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("rmusic_prefer_lossless", String(nextVal));
      } catch {
        // Ignore storage errors
      }
    }
  };

  const togglePreferLosslessWithSync = () => {
    const nextVal = !preferLossless;
    dispatch(togglePreferLossless());
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("rmusic_prefer_lossless", String(nextVal));
      } catch {
        // Ignore storage errors
      }
    }
  };

  return {
    toggleFavoriteWithSync,
    createPlaylistWithSync,
    deletePlaylistWithSync,
    addSongToPlaylistWithSync,
    removeSongFromPlaylistWithSync,
    updateLanguageWithSync,
    updateAudioQualityWithSync,
    toggleAutoPlayWithSync,
    setPreferLosslessWithSync,
    togglePreferLosslessWithSync,
  };
}
