"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { auth, googleProvider, testConnection } from "@/lib/firebase";
import {
  ensureUserProfile,
  loadUserCloudData,
  saveFavoriteToCloud,
  createPlaylistInCloud,
} from "@/lib/cloudLibrary";
import { hydrateFromCloud } from "@/redux/features/librarySlice";
import { setAudioQuality, toggleAutoPlaySimilar } from "@/redux/features/playerSlice";

const AuthContext = createContext({
  user: null,
  authReady: false,
  syncing: false,
  signInWithGoogle: async () => {},
  signOutUser: async () => {},
  syncNow: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export default function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const { favorites, playlists, selectedLanguage } = useSelector(
    (state) => state.library
  );
  const { audioQuality, autoPlaySimilar } = useSelector(
    (state) => state.player
  );

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    testConnection();
  }, []);

  const syncWithCloud = async (firebaseUser) => {
    if (!firebaseUser?.uid) return;
    setSyncing(true);
    try {
      const profile = await ensureUserProfile(firebaseUser, {
        preferredLanguage: selectedLanguage,
        audioQuality,
        autoPlaySimilar,
      });

      const cloud = await loadUserCloudData(firebaseUser.uid);

      // Push any local-only favorites/playlists created before login
      const cloudFavIds = new Set(cloud.favorites.map((f) => f.id));
      for (const localFav of favorites) {
        if (localFav?.id && !cloudFavIds.has(localFav.id)) {
          await saveFavoriteToCloud(firebaseUser.uid, localFav);
        }
      }

      const cloudPlIds = new Set(cloud.playlists.map((p) => p.id));
      for (const localPl of playlists) {
        if (localPl?.id && !cloudPlIds.has(localPl.id)) {
          await createPlaylistInCloud(firebaseUser.uid, localPl);
        }
      }

      dispatch(
        hydrateFromCloud({
          favorites: cloud.favorites,
          playlists: cloud.playlists,
          selectedLanguage: profile?.preferredLanguage,
        })
      );

      if (profile?.audioQuality && profile.audioQuality !== audioQuality) {
        dispatch(setAudioQuality(profile.audioQuality));
      }
      if (
        typeof profile?.autoPlaySimilar === "boolean" &&
        profile.autoPlaySimilar !== autoPlaySimilar
      ) {
        dispatch(toggleAutoPlaySimilar());
      }
    } catch (error) {
      console.error("Cloud sync failed:", error);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        syncWithCloud(firebaseUser);
      }
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      toast.success(
        `Signed in as ${result.user.displayName || result.user.email}`
      );
    } catch (error) {
      if (error?.code !== "auth/popup-closed-by-user") {
        toast.error(error?.message || "Google sign-in failed");
      }
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      toast.success("Signed out");
    } catch (error) {
      toast.error(error?.message || "Sign out failed");
    }
  };

  const syncNow = async () => {
    if (!user) return;
    await syncWithCloud(user);
    toast.success("Library synced with your Google account");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        syncing,
        signInWithGoogle,
        signOutUser,
        syncNow,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
