"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  searchSongs,
  searchAlbums,
  searchPlaylists,
  searchArtists,
} from "@/services/saavnApi";
import SongCard from "@/components/SongCard";
import MediaCard from "@/components/MediaCard";

const QUICK_SEARCHES = [
  "Arijit Singh",
  "Lofi Chill",
  "Pritam",
  "A.R. Rahman",
  "Diljit Dosanjh",
  "The Weeknd",
  "Bollywood Romantic",
  "Workout Hits",
];

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";

  const [activeTab, setActiveTab] = useState("all");
  const [state, setState] = useState({
    query: "",
    results: {
      songs: [],
      albums: [],
      playlists: [],
      artists: [],
    },
  });

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    let active = true;
    Promise.all([
      searchSongs(trimmed, 0, 20),
      searchAlbums(trimmed, 0, 12),
      searchPlaylists(trimmed, 0, 12),
      searchArtists(trimmed, 0, 12),
    ]).then(([s, al, pl, ar]) => {
      if (!active) return;
      setState({
        query: trimmed,
        results: {
          songs: s?.results || [],
          albums: al?.results || [],
          playlists: pl?.results || [],
          artists: ar?.results || [],
        },
      });
    });

    return () => {
      active = false;
    };
  }, [query]);

  const loading = Boolean(query.trim()) && state.query !== query.trim();
  const results = query.trim()
    ? state.results
    : { songs: [], albums: [], playlists: [], artists: [] };

  if (!query.trim()) {
    return (
      <div className="py-4 space-y-6">
        <div className="pb-5 border-b border-zinc-800">
          <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">
            Search
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Enter a query in the search bar or choose a suggestion below.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_SEARCHES.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() =>
                router.push(`/search?q=${encodeURIComponent(tag)}`)
              }
              className="px-3.5 py-2 rounded-md bg-[#121214] hover:bg-[#18181b] border border-zinc-800 hover:border-zinc-700 text-sm text-zinc-300 hover:text-zinc-100 transition-colors whitespace-nowrap"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "all", label: "All" },
    { id: "songs", label: `Songs (${results.songs.length})` },
    { id: "albums", label: `Albums (${results.albums.length})` },
    { id: "playlists", label: `Playlists (${results.playlists.length})` },
    { id: "artists", label: `Artists (${results.artists.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-zinc-800">
        <h1 className="text-xl sm:text-2xl font-semibold text-zinc-100 tracking-tight truncate">
          Results for &ldquo;{query}&rdquo;
        </h1>
        <div className="flex sm:inline-flex overflow-x-auto no-scrollbar max-w-full gap-1 mt-4 p-1 bg-[#121214] border border-zinc-800 rounded-lg">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-14 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {(activeTab === "all" || activeTab === "songs") &&
            results.songs.length > 0 && (
              <section>
                <h2 className="text-base font-semibold text-zinc-100 mb-3">
                  Songs
                </h2>
                <div className="space-y-0.5">
                  {(activeTab === "all"
                    ? results.songs.slice(0, 8)
                    : results.songs
                  ).map((song) => (
                    <SongCard
                      key={song.id}
                      song={song}
                      queue={[song]}
                      variant="row"
                    />
                  ))}
                </div>
              </section>
            )}

          {(activeTab === "all" || activeTab === "albums") &&
            results.albums.length > 0 && (
              <section className="pt-6 border-t border-zinc-800/80">
                <h2 className="text-base font-semibold text-zinc-100 mb-3">
                  Albums
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                  {(activeTab === "all"
                    ? results.albums.slice(0, 5)
                    : results.albums
                  ).map((album) => (
                    <MediaCard key={album.id} item={album} type="album" />
                  ))}
                </div>
              </section>
            )}

          {(activeTab === "all" || activeTab === "playlists") &&
            results.playlists.length > 0 && (
              <section className="pt-6 border-t border-zinc-800/80">
                <h2 className="text-base font-semibold text-zinc-100 mb-3">
                  Playlists
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                  {(activeTab === "all"
                    ? results.playlists.slice(0, 5)
                    : results.playlists
                  ).map((pl) => (
                    <MediaCard key={pl.id} item={pl} type="playlist" />
                  ))}
                </div>
              </section>
            )}

          {(activeTab === "all" || activeTab === "artists") &&
            results.artists.length > 0 && (
              <section className="pt-6 border-t border-zinc-800/80">
                <h2 className="text-base font-semibold text-zinc-100 mb-3">
                  Artists
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                  {(activeTab === "all"
                    ? results.artists.slice(0, 5)
                    : results.artists
                  ).map((artist) => (
                    <MediaCard key={artist.id} item={artist} type="artist" />
                  ))}
                </div>
              </section>
            )}

          {results.songs.length === 0 &&
            results.albums.length === 0 &&
            results.playlists.length === 0 &&
            results.artists.length === 0 && (
              <p className="text-zinc-500 text-sm py-12 text-center">
                No results found for &ldquo;{query}&rdquo;.
              </p>
            )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse" />
      }
    >
      <SearchContent />
    </Suspense>
  );
}
