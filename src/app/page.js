"use client";

import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  FaPlay,
  FaRandom,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import { getHomeData } from "@/services/saavnApi";
import { playSong } from "@/redux/features/playerSlice";
import SongCard from "@/components/SongCard";
import MediaCard from "@/components/MediaCard";
import SwiperCarousel from "@/components/SwiperCarousel";
import { decodeHtml, getArtistNames, getImageUrl } from "@/lib/utils";

function shuffleList(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function HomePage() {
  const dispatch = useDispatch();
  const { selectedLanguage, recentlyPlayed } = useSelector(
    (state) => state.library
  );
  const [state, setState] = useState({
    language: null,
    data: {
      trendingSongs: [],
      playlists: [],
      albums: [],
      artists: [],
    },
  });
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  useEffect(() => {
    let active = true;
    getHomeData(selectedLanguage).then((res) => {
      if (active) {
        const count = res?.trendingSongs?.length || 0;
        setState({ language: selectedLanguage, data: res });
        setHeroIndex(count > 0 ? Math.floor(Math.random() * count) : 0);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedLanguage]);

  const loading = state.language !== selectedLanguage;
  const data = state.data;
  const trendingSongs = data.trendingSongs || [];
  const safeHeroIndex =
    trendingSongs.length > 0 ? heroIndex % trendingSongs.length : 0;
  const heroSong = trendingSongs[safeHeroIndex];

  useEffect(() => {
    if (loading || trendingSongs.length <= 1 || heroPaused) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % trendingSongs.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [loading, trendingSongs.length, heroPaused]);

  const handleShuffleFeatured = () => {
    if (trendingSongs.length <= 1) return;
    let next = Math.floor(Math.random() * trendingSongs.length);
    if (next === safeHeroIndex) {
      next = (safeHeroIndex + 1) % trendingSongs.length;
    }
    setHeroIndex(next);
  };

  const handleShufflePlay = () => {
    if (trendingSongs.length === 0) return;
    const shuffled = shuffleList(trendingSongs);
    const nextIdx = trendingSongs.findIndex((s) => s.id === shuffled[0].id);
    if (nextIdx >= 0) setHeroIndex(nextIdx);
    dispatch(playSong({ song: shuffled[0], queue: shuffled }));
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Featured Track */}
      {loading ? (
        <div className="h-40 sm:h-52 rounded-lg bg-[#121214] border border-zinc-800 animate-pulse" />
      ) : heroSong ? (
        <section
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          className="rounded-lg bg-[#121214] border border-zinc-800 p-4 sm:p-7 grid grid-cols-[80px_1fr] sm:grid-cols-[144px_1fr] gap-x-3.5 gap-y-4 sm:gap-x-6 sm:gap-y-0 items-center"
        >
          <img
            src={getImageUrl(heroSong.image, "500x500")}
            alt={decodeHtml(heroSong.name)}
            className="col-start-1 row-start-1 sm:row-span-2 w-20 h-20 sm:w-36 sm:h-36 rounded-md object-cover border border-zinc-800 bg-zinc-800 shrink-0"
          />
          <div className="col-start-2 row-start-1 min-w-0 w-full">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-[11px] sm:text-xs font-medium text-zinc-400 capitalize truncate">
                Trending in {selectedLanguage}
              </p>
              {trendingSongs.length > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="hidden xs:inline text-xs text-zinc-500 tabular-nums mr-1">
                    {safeHeroIndex + 1} / {trendingSongs.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIndex(
                        (prev) =>
                          (prev - 1 + trendingSongs.length) %
                          trendingSongs.length
                      )
                    }
                    aria-label="Previous featured track"
                    className="w-8 h-8 sm:w-7 sm:h-7 rounded-md bg-[#18181b] hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 flex items-center justify-center transition-colors"
                  >
                    <FaChevronLeft className="text-[10px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIndex((prev) => (prev + 1) % trendingSongs.length)
                    }
                    aria-label="Next featured track"
                    className="w-8 h-8 sm:w-7 sm:h-7 rounded-md bg-[#18181b] hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 flex items-center justify-center transition-colors"
                  >
                    <FaChevronRight className="text-[10px]" />
                  </button>
                  <button
                    type="button"
                    onClick={handleShuffleFeatured}
                    aria-label="Shuffle featured track"
                    title="Next random track"
                    className="w-8 h-8 sm:w-7 sm:h-7 rounded-md bg-[#18181b] hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 flex items-center justify-center transition-colors"
                  >
                    <FaRandom className="text-[10px]" />
                  </button>
                </div>
              )}
            </div>
            <h1 className="text-lg sm:text-3xl font-semibold text-zinc-100 tracking-tight truncate">
              {decodeHtml(heroSong.name)}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 sm:mt-1 truncate">
              {getArtistNames(heroSong)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-2 flex flex-wrap items-center gap-2 sm:gap-2.5 sm:mt-4">
            <button
              type="button"
              onClick={() =>
                dispatch(playSong({ song: heroSong, queue: trendingSongs }))
              }
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 min-h-[40px] rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-medium text-sm transition-colors whitespace-nowrap"
            >
              <FaPlay className="text-xs" />
              Play now
            </button>
            <button
              type="button"
              onClick={handleShufflePlay}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 min-h-[40px] rounded-lg bg-[#18181b] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <FaRandom className="text-xs text-zinc-400" />
              Shuffle mix ({trendingSongs.length})
            </button>
          </div>
        </section>
      ) : null}

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <SwiperCarousel
          title="Recently played"
          subtitle="Pick up where you left off"
        >
          {recentlyPlayed.slice(0, 12).map((song) => (
            <SongCard
              key={`recent-${song.id}`}
              song={song}
              queue={recentlyPlayed}
            />
          ))}
        </SwiperCarousel>
      )}

      {/* Trending Songs */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square rounded-lg bg-[#121214] border border-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <SwiperCarousel
          title="Trending tracks"
          subtitle={`Popular in ${selectedLanguage}`}
        >
          {data.trendingSongs.map((song) => (
            <SongCard
              key={song.id}
              song={song}
              queue={data.trendingSongs}
            />
          ))}
        </SwiperCarousel>
      )}

      {/* Top Playlists */}
      {!loading && data.playlists.length > 0 && (
        <SwiperCarousel title="Top playlists" subtitle="Curated collections">
          {data.playlists.map((pl) => (
            <MediaCard key={pl.id} item={pl} type="playlist" />
          ))}
        </SwiperCarousel>
      )}

      {/* New Albums */}
      {!loading && data.albums.length > 0 && (
        <SwiperCarousel title="Featured albums" subtitle="Recent releases">
          {data.albums.map((album) => (
            <MediaCard key={album.id} item={album} type="album" />
          ))}
        </SwiperCarousel>
      )}

      {/* Top Artists */}
      {!loading && data.artists.length > 0 && (
        <SwiperCarousel title="Popular artists" subtitle="Top discographies">
          {data.artists.map((artist) => (
            <MediaCard key={artist.id} item={artist} type="artist" />
          ))}
        </SwiperCarousel>
      )}
    </div>
  );
}
