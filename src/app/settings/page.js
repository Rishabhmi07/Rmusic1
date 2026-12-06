"use client";

import { useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  FaSignOutAlt,
  FaSyncAlt,
  FaDownload,
  FaUpload,
} from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "@/components/AuthProvider";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import { hydrateFromCloud } from "@/redux/features/librarySlice";

const LANGUAGES = [
  { value: "hindi", label: "Hindi" },
  { value: "english", label: "English" },
  { value: "punjabi", label: "Punjabi" },
  { value: "tamil", label: "Tamil" },
  { value: "telugu", label: "Telugu" },
  { value: "marathi", label: "Marathi" },
  { value: "bengali", label: "Bengali" },
];

export default function SettingsPage() {
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const { user, authReady, syncing, signInWithGoogle, signOutUser, syncNow } =
    useAuth();
  const {
    updateLanguageWithSync,
    updateAudioQualityWithSync,
    toggleAutoPlayWithSync,
    togglePreferLosslessWithSync,
  } = useLibraryActions();

  const { selectedLanguage, playlists, favorites } = useSelector(
    (state) => state.library
  );
  const { audioQuality, autoPlaySimilar, preferLossless } = useSelector(
    (state) => state.player
  );

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      playlists,
      favorites,
      selectedLanguage,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rmusic-library-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("Library backup exported");
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        dispatch(
          hydrateFromCloud({
            favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
            playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
            selectedLanguage: parsed.selectedLanguage,
          })
        );
        toast.success("Library backup imported");
      } catch {
        toast.error("Invalid backup file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="pb-6 border-b border-zinc-800">
        <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-100 tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Account sync, playback preferences, and library backups.
        </p>
      </div>

      {/* Account & Sync */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Account sync
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Sync playlists, favourites, and preferences across devices with Google.
          </p>
        </div>

        {!authReady ? (
          <div className="h-16 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse" />
        ) : user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-[#121214] border border-zinc-800">
            <div className="flex items-center gap-3.5 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "User"}
                  className="w-11 h-11 rounded-full object-cover border border-zinc-700 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-zinc-800 text-zinc-200 flex items-center justify-center font-medium text-sm shrink-0">
                  {(user.displayName || user.email || "U")[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-100 truncate">
                  {user.displayName || "Google User"}
                </p>
                <p className="text-xs text-zinc-400 truncate">{user.email}</p>
                <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                  {playlists.length} playlists · {favorites.length} favourites
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={syncNow}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-medium transition-colors disabled:opacity-60"
              >
                <FaSyncAlt className={syncing ? "animate-spin" : ""} />
                {syncing ? "Syncing..." : "Sync now"}
              </button>
              <button
                type="button"
                onClick={signOutUser}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#18181b] hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-zinc-100 text-xs font-medium transition-colors"
              >
                <FaSignOutAlt />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-[#121214] border border-zinc-800">
            <div>
              <p className="text-sm font-medium text-zinc-100">
                Local library only
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Sign in with Google to back up your playlists and favourites.
              </p>
            </div>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors shrink-0 whitespace-nowrap"
            >
              Continue with Google
            </button>
          </div>
        )}
      </section>

      {/* Playback */}
      <section className="pt-8 border-t border-zinc-800 space-y-5">
        <h2 className="text-base font-semibold text-zinc-100">Playback</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-200">
              Lossless audio (FLAC)
            </p>
            <p className="text-xs text-zinc-500">
              Try lossless first when available, then fall back to standard stream
            </p>
          </div>
          <button
            type="button"
            onClick={togglePreferLosslessWithSync}
            aria-label="Toggle lossless audio"
            className={`w-10 h-5 rounded-md transition-colors p-0.5 shrink-0 ${
              preferLossless ? "bg-zinc-100" : "bg-zinc-800"
            }`}
          >
            <div
              className={`w-4 h-4 rounded-sm transition-transform ${
                preferLossless
                  ? "translate-x-5 bg-zinc-950"
                  : "translate-x-0 bg-zinc-400"
              }`}
            />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-200">
              Fallback audio quality
            </p>
            <p className="text-xs text-zinc-500">
              Bitrate used when lossless is disabled or unavailable
            </p>
          </div>
          <select
            value={audioQuality}
            onChange={(e) => updateAudioQualityWithSync(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#121214] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
          >
            <option value="320kbps">High (320 kbps)</option>
            <option value="160kbps">Standard (160 kbps)</option>
            <option value="96kbps">Data saver (96 kbps)</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-200">Music language</p>
            <p className="text-xs text-zinc-500">
              Used for home charts and trending tracks
            </p>
          </div>
          <select
            value={selectedLanguage}
            onChange={(e) => updateLanguageWithSync(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#121214] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-200">
              Auto-queue related tracks
            </p>
            <p className="text-xs text-zinc-500">
              Queue similar tracks automatically when playback reaches the end
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAutoPlayWithSync}
            aria-label="Toggle auto-queue related tracks"
            className={`w-10 h-5 rounded-md transition-colors p-0.5 shrink-0 ${
              autoPlaySimilar ? "bg-zinc-100" : "bg-zinc-800"
            }`}
          >
            <div
              className={`w-4 h-4 rounded-sm transition-transform ${
                autoPlaySimilar
                  ? "translate-x-5 bg-zinc-950"
                  : "translate-x-0 bg-zinc-400"
              }`}
            />
          </button>
        </div>
      </section>

      {/* Library Backup */}
      <section className="pt-8 border-t border-zinc-800 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Library backup
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Export or import your playlists and favourites as JSON.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121214] hover:bg-[#18181b] border border-zinc-800 text-sm font-medium text-zinc-200 transition-colors"
          >
            <FaDownload className="text-xs text-zinc-400" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121214] hover:bg-[#18181b] border border-zinc-800 text-sm font-medium text-zinc-200 transition-colors"
          >
            <FaUpload className="text-xs text-zinc-400" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
        </div>
      </section>
    </div>
  );
}
