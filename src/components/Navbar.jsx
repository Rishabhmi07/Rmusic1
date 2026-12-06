"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  FaSearch,
  FaTimes,
  FaCog,
  FaPlay,
  FaArrowRight,
} from "react-icons/fa";
import { useAuth } from "./AuthProvider";
import { useLibraryActions } from "@/hooks/useLibraryActions";
import BrandLogo from "./BrandLogo";
import { globalSearch, getSongById } from "@/services/saavnApi";
import { playSong } from "@/redux/features/playerSlice";
import { decodeHtml, getImageUrl } from "@/lib/utils";

const LANGUAGES = [
  { value: "hindi", label: "Hindi" },
  { value: "english", label: "English" },
  { value: "punjabi", label: "Punjabi" },
  { value: "tamil", label: "Tamil" },
  { value: "telugu", label: "Telugu" },
  { value: "marathi", label: "Marathi" },
  { value: "bengali", label: "Bengali" },
];

const TRENDING_SUGGESTIONS = [
  "Arijit Singh",
  "Kesariya",
  "Diljit Dosanjh",
  "Pritam",
  "Shreya Ghoshal",
  "Lofi Hits",
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const { selectedLanguage } = useSelector((state) => state.library);
  const { user, authReady, signInWithGoogle } = useAuth();
  const { updateLanguageWithSync } = useLibraryActions();

  const urlQuery = pathname === "/search" ? searchParams.get("q") || "" : "";
  const [draft, setDraft] = useState(null);
  const query = draft !== null ? draft : urlQuery;

  const formRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [sugState, setSugState] = useState({ query: "", data: null });

  const trimmedQuery = query.trim();
  const loadingSuggestions =
    isOpen && trimmedQuery.length >= 2 && sugState.query !== trimmedQuery;

  // Debounced live suggestions fetch
  useEffect(() => {
    if (!isOpen || trimmedQuery.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      globalSearch(trimmedQuery).then((res) => {
        if (active) {
          setSugState({ query: trimmedQuery, data: res || {} });
        }
      });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmedQuery, isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (formRef.current && !formRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsOpen(false);
    setDraft(null);
    if (trimmedQuery) {
      router.push(`/search?q=${encodeURIComponent(trimmedQuery)}`);
    } else {
      router.push("/search");
    }
  };

  const handleSuggestionClick = async (item) => {
    setIsOpen(false);
    setDraft(null);
    if (item.type === "song") {
      const fullSong = await getSongById(item.id);
      if (fullSong) {
        dispatch(playSong({ song: fullSong, queue: [fullSong] }));
      } else {
        router.push(
          `/search?q=${encodeURIComponent(decodeHtml(item.title || item.name))}`
        );
      }
    } else if (item.type === "album") {
      router.push(`/album/${item.id}`);
    } else if (item.type === "artist") {
      router.push(`/artist/${item.id}`);
    } else if (item.type === "playlist") {
      router.push(`/playlist/${item.id}`);
    } else {
      router.push(
        `/search?q=${encodeURIComponent(decodeHtml(item.title || item.name))}`
      );
    }
  };

  const handleQuickQuery = (text) => {
    setIsOpen(false);
    setDraft(null);
    router.push(`/search?q=${encodeURIComponent(text)}`);
  };

  const suggestionsData = sugState.query === trimmedQuery ? sugState.data : null;
  const suggestionItems = [];
  if (suggestionsData) {
    const seen = new Set();
    const pushGroup = (arr = []) => {
      for (const item of arr) {
        if (item?.id && !seen.has(`${item.type}-${item.id}`)) {
          seen.add(`${item.type}-${item.id}`);
          suggestionItems.push(item);
        }
      }
    };
    pushGroup(suggestionsData.topQuery?.results?.slice(0, 2));
    pushGroup(suggestionsData.songs?.results?.slice(0, 4));
    pushGroup(suggestionsData.artists?.results?.slice(0, 2));
    pushGroup(suggestionsData.albums?.results?.slice(0, 2));
    pushGroup(suggestionsData.playlists?.results?.slice(0, 2));
  }

  return (
    <header className="sticky top-0 z-30 bg-[#09090b] border-b border-zinc-800 px-4 sm:px-8 h-16 flex items-center">
      <div className="flex items-center justify-between gap-4 max-w-6xl w-full mx-auto">
        <Link href="/" className="md:hidden shrink-0">
          <BrandLogo compact />
        </Link>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="relative flex-1 max-w-md"
        >
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setIsOpen(false);
            }}
            onChange={(e) => {
              setDraft(e.target.value);
              setIsOpen(true);
            }}
            placeholder="Search songs, albums, artists..."
            className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#121214] border border-zinc-800 focus:border-zinc-500 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setDraft("");
                setIsOpen(true);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 p-1 transition-colors"
            >
              <FaTimes className="text-xs" />
            </button>
          )}

          {/* Live Search Suggestions Dropdown */}
          {isOpen && (
            <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-[#121214] border border-zinc-800 overflow-hidden z-50">
              {trimmedQuery.length < 2 ? (
                <div className="p-3.5">
                  <p className="text-xs font-medium text-zinc-500 mb-2.5">
                    Trending searches
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {TRENDING_SUGGESTIONS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleQuickQuery(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#18181b] hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 hover:text-zinc-100 transition-colors whitespace-nowrap"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              ) : loadingSuggestions ? (
                <div className="p-2.5 space-y-1.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-11 rounded-md bg-[#18181b] animate-pulse"
                    />
                  ))}
                </div>
              ) : suggestionItems.length > 0 ? (
                <div className="max-h-96 overflow-y-auto divide-y divide-zinc-800">
                  <div className="p-1.5 space-y-0.5">
                    {suggestionItems.slice(0, 8).map((item) => {
                      const title = decodeHtml(item.title || item.name || "");
                      const subtitle = decodeHtml(
                        item.primaryArtists ||
                          item.singers ||
                          item.description ||
                          item.type ||
                          ""
                      );
                      return (
                        <button
                          key={`${item.type}-${item.id}`}
                          type="button"
                          onClick={() => handleSuggestionClick(item)}
                          className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-md hover:bg-[#18181b] text-left transition-colors group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={getImageUrl(item.image, "150x150")}
                              alt={title}
                              className={`w-9 h-9 object-cover bg-zinc-800 shrink-0 ${
                                item.type === "artist"
                                  ? "rounded-full"
                                  : "rounded-md"
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-zinc-100 truncate">
                                {title}
                              </p>
                              <p className="text-xs text-zinc-500 truncate capitalize">
                                {item.type}
                                {subtitle && subtitle !== item.type
                                  ? ` · ${subtitle}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                          {item.type === "song" ? (
                            <span className="w-7 h-7 rounded-full bg-zinc-100 text-zinc-950 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              <FaPlay className="text-[10px] ml-0.5" />
                            </span>
                          ) : (
                            <FaArrowRight className="text-xs text-zinc-500 group-hover:text-zinc-200 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="submit"
                    className="w-full px-3.5 py-2.5 text-xs font-medium text-zinc-200 hover:bg-[#18181b] flex items-center justify-between transition-colors"
                  >
                    <span>See all results for &ldquo;{trimmedQuery}&rdquo;</span>
                    <FaArrowRight className="text-[11px] text-zinc-400" />
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full px-3.5 py-3 text-xs text-zinc-300 hover:text-zinc-100 hover:bg-[#18181b] flex items-center justify-between transition-colors"
                >
                  <span>Search &ldquo;{trimmedQuery}&rdquo;</span>
                  <FaArrowRight className="text-[11px] text-zinc-400" />
                </button>
              )}
            </div>
          )}
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Music Language"
            value={selectedLanguage}
            onChange={(e) => updateLanguageWithSync(e.target.value)}
            className="bg-[#121214] border border-zinc-800 hover:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm text-zinc-200 focus:outline-none focus:border-zinc-500 cursor-pointer transition-colors"
          >
            {LANGUAGES.map((lang) => (
              <option
                key={lang.value}
                value={lang.value}
                className="bg-[#121214] text-zinc-100"
              >
                {lang.label}
              </option>
            ))}
          </select>

          {authReady &&
            (user ? (
              <Link
                href="/settings"
                title={user.displayName || user.email || "Account"}
                className="flex items-center gap-2 px-2 py-1 rounded-lg bg-[#121214] border border-zinc-800 hover:bg-[#18181b] transition-colors"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "User"}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-zinc-800 text-zinc-200 text-xs font-medium flex items-center justify-center">
                    {(user.displayName || user.email || "U")[0].toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline text-xs font-medium text-zinc-200 max-w-[100px] truncate pr-1">
                  {user.displayName?.split(" ")[0] || "Account"}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <span>Sign in</span>
              </button>
            ))}

          <Link
            href="/settings"
            title="Settings"
            className="p-2 rounded-lg bg-[#121214] border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-[#18181b] transition-colors"
            aria-label="Settings"
          >
            <FaCog className="text-sm" />
          </Link>
        </div>
      </div>
    </header>
  );
}
