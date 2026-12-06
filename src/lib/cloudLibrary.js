import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { db, OperationType, handleFirestoreError } from "./firebase";
import { decodeHtml, getArtistNames, getAudioUrl, getImageUrl } from "./utils";

export function sanitizeDocId(rawId, maxLen = 64) {
  return String(rawId || "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, maxLen);
}

function clampStr(val, maxLen) {
  return String(val || "").slice(0, maxLen);
}

export function toSongRecord(song, uid, extra = {}) {
  const songId = sanitizeDocId(song?.id, 64);
  const record = {
    id: songId,
    ownerId: sanitizeDocId(uid, 128),
    name: clampStr(decodeHtml(song?.name || "Unknown Song"), 200) || "Unknown Song",
    artistNames: clampStr(getArtistNames(song), 300),
    duration: Number(song?.duration) || 0,
    imageUrl: clampStr(getImageUrl(song?.image, "500x500"), 500),
    audioUrl320: clampStr(getAudioUrl(song?.downloadUrl, "320kbps"), 500),
    addedAt: serverTimestamp(),
    ...extra,
  };

  const albumName = song?.album?.name ? decodeHtml(song.album.name) : "";
  if (albumName) record.albumName = clampStr(albumName, 200);
  if (song?.album?.id) record.albumId = sanitizeDocId(song.album.id, 64);
  if (song?.language) record.language = clampStr(song.language, 32);

  const u160 = getAudioUrl(song?.downloadUrl, "160kbps");
  const u96 = getAudioUrl(song?.downloadUrl, "96kbps");
  if (u160) record.audioUrl160 = clampStr(u160, 500);
  if (u96) record.audioUrl96 = clampStr(u96, 500);

  return record;
}

export function fromSongRecord(rec) {
  return {
    id: rec.id,
    name: rec.name,
    primaryArtists: rec.artistNames,
    artist: rec.artistNames,
    duration: rec.duration || 0,
    language: rec.language || "",
    album: rec.albumId
      ? { id: rec.albumId, name: rec.albumName || "" }
      : undefined,
    image: [{ quality: "500x500", url: rec.imageUrl || "/icon.svg" }],
    downloadUrl: [
      rec.audioUrl96 ? { quality: "96kbps", url: rec.audioUrl96 } : null,
      rec.audioUrl160 ? { quality: "160kbps", url: rec.audioUrl160 } : null,
      rec.audioUrl320 ? { quality: "320kbps", url: rec.audioUrl320 } : null,
    ].filter(Boolean),
  };
}

export async function ensureUserProfile(user, settings = {}) {
  if (!user?.uid) return null;
  const path = `users/${user.uid}`;
  const ref = doc(db, "users", user.uid);

  const profilePayload = {
    uid: sanitizeDocId(user.uid, 128),
    preferredLanguage: clampStr(settings.preferredLanguage || "hindi", 32),
    audioQuality: ["320kbps", "160kbps", "96kbps"].includes(settings.audioQuality)
      ? settings.audioQuality
      : "320kbps",
    autoPlaySimilar:
      typeof settings.autoPlaySimilar === "boolean"
        ? settings.autoPlaySimilar
        : true,
    updatedAt: serverTimestamp(),
  };

  if (user.displayName) {
    profilePayload.displayName = clampStr(user.displayName, 100);
  }
  if (user.email) {
    profilePayload.email = clampStr(user.email, 200);
  }
  if (user.photoURL) {
    profilePayload.photoURL = clampStr(user.photoURL, 500);
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...profilePayload,
        createdAt: serverTimestamp(),
      });
      return profilePayload;
    }
    return snap.data();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserSettingsInCloud(uid, settings) {
  if (!uid) return;
  const path = `users/${uid}`;
  const ref = doc(db, "users", uid);
  const patch = {
    updatedAt: serverTimestamp(),
  };
  if (settings.preferredLanguage) {
    patch.preferredLanguage = clampStr(settings.preferredLanguage, 32);
  }
  if (["320kbps", "160kbps", "96kbps"].includes(settings.audioQuality)) {
    patch.audioQuality = settings.audioQuality;
  }
  if (typeof settings.autoPlaySimilar === "boolean") {
    patch.autoPlaySimilar = settings.autoPlaySimilar;
  }
  try {
    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserCloudData(uid) {
  if (!uid) return { profile: null, favorites: [], playlists: [] };

  const favPath = `users/${uid}/favorites`;
  const plPath = `users/${uid}/playlists`;

  try {
    const profileSnap = await getDoc(doc(db, "users", uid));
    const profile = profileSnap.exists() ? profileSnap.data() : null;

    const favSnap = await getDocs(
      query(
        collection(db, favPath),
        where("ownerId", "==", uid),
        limit(200)
      )
    );
    const favorites = favSnap.docs.map((d) => fromSongRecord(d.data()));

    const plSnap = await getDocs(
      query(
        collection(db, plPath),
        where("ownerId", "==", uid),
        limit(50)
      )
    );

    const playlists = await Promise.all(
      plSnap.docs.map(async (plDoc) => {
        const plData = plDoc.data();
        const tracksPath = `users/${uid}/playlists/${plDoc.id}/tracks`;
        const tracksSnap = await getDocs(
          query(
            collection(db, tracksPath),
            where("ownerId", "==", uid),
            limit(200)
          )
        );
        const songs = tracksSnap.docs.map((t) => fromSongRecord(t.data()));
        return {
          id: plDoc.id,
          name: plData.name,
          description: plData.description || "",
          songs,
          createdAt:
            plData.createdAt?.toDate?.()?.toISOString?.() ||
            new Date().toISOString(),
        };
      })
    );

    return { profile, favorites, playlists };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, plPath);
  }
}

export async function saveFavoriteToCloud(uid, song) {
  if (!uid || !song?.id) return;
  const songId = sanitizeDocId(song.id, 64);
  const path = `users/${uid}/favorites/${songId}`;
  try {
    await setDoc(doc(db, "users", uid, "favorites", songId), toSongRecord(song, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFavoriteFromCloud(uid, songIdRaw) {
  if (!uid || !songIdRaw) return;
  const songId = sanitizeDocId(songIdRaw, 64);
  const path = `users/${uid}/favorites/${songId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "favorites", songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createPlaylistInCloud(uid, playlist) {
  if (!uid || !playlist?.id) return;
  const plId = sanitizeDocId(playlist.id, 128);
  const path = `users/${uid}/playlists/${plId}`;
  const songs = playlist.songs || [];
  const firstCover = songs[0]?.image
    ? getImageUrl(songs[0].image, "500x500")
    : "";

  const payload = {
    id: plId,
    ownerId: sanitizeDocId(uid, 128),
    name: clampStr(playlist.name || "Untitled Playlist", 100),
    songCount: songs.length,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (playlist.description) {
    payload.description = clampStr(playlist.description, 300);
  }
  if (firstCover) {
    payload.coverUrl = clampStr(firstCover, 500);
  }

  try {
    await setDoc(doc(db, "users", uid, "playlists", plId), payload);
    for (const s of songs) {
      const songId = sanitizeDocId(s.id, 64);
      await setDoc(
        doc(db, "users", uid, "playlists", plId, "tracks", songId),
        toSongRecord(s, uid, { playlistId: plId })
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePlaylistInCloud(uid, playlistIdRaw) {
  if (!uid || !playlistIdRaw) return;
  const plId = sanitizeDocId(playlistIdRaw, 128);
  const path = `users/${uid}/playlists/${plId}`;
  try {
    const tracksPath = `users/${uid}/playlists/${plId}/tracks`;
    const tracksSnap = await getDocs(
      query(
        collection(db, tracksPath),
        where("ownerId", "==", uid),
        limit(200)
      )
    );
    await Promise.all(
      tracksSnap.docs.map((t) =>
        deleteDoc(doc(db, "users", uid, "playlists", plId, "tracks", t.id))
      )
    );
    await deleteDoc(doc(db, "users", uid, "playlists", plId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addTrackToPlaylistInCloud(uid, playlistIdRaw, song, newCount) {
  if (!uid || !playlistIdRaw || !song?.id) return;
  const plId = sanitizeDocId(playlistIdRaw, 128);
  const songId = sanitizeDocId(song.id, 64);
  const trackPath = `users/${uid}/playlists/${plId}/tracks/${songId}`;
  try {
    await setDoc(
      doc(db, "users", uid, "playlists", plId, "tracks", songId),
      toSongRecord(song, uid, { playlistId: plId })
    );
    await updateDoc(doc(db, "users", uid, "playlists", plId), {
      songCount: Number(newCount) || 1,
      coverUrl: clampStr(getImageUrl(song.image, "500x500"), 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, trackPath);
  }
}

export async function removeTrackFromPlaylistInCloud(uid, playlistIdRaw, songIdRaw, newCount) {
  if (!uid || !playlistIdRaw || !songIdRaw) return;
  const plId = sanitizeDocId(playlistIdRaw, 128);
  const songId = sanitizeDocId(songIdRaw, 64);
  const trackPath = `users/${uid}/playlists/${plId}/tracks/${songId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "playlists", plId, "tracks", songId));
    await updateDoc(doc(db, "users", uid, "playlists", plId), {
      songCount: Math.max(0, Number(newCount) || 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, trackPath);
  }
}
