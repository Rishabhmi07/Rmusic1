"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaTimes } from "react-icons/fa";
import { getLyrics } from "@/services/saavnApi";
import { setLyricsOpen } from "@/redux/features/playerSlice";
import { decodeHtml, getArtistNames } from "@/lib/utils";

function parseLrc(lrcText) {
  if (!lrcText) return [];
  const lines = lrcText.split("\n");
  const parsed = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

  for (const raw of lines) {
    const match = raw.match(regex);
    if (!match) continue;
    const mins = Number(match[1]);
    const secs = Number(match[2]);
    const msStr = match[3] || "0";
    const frac =
      msStr.length === 3 ? Number(msStr) / 1000 : Number(msStr) / 100;
    const time = mins * 60 + secs + frac;
    const text = match[4]?.trim();
    if (text) {
      parsed.push({ time, text });
    }
  }
  return parsed;
}

export function LyricsContent({ song, currentTime = 0, onSeek }) {
  const [state, setState] = useState({
    songId: null,
    syncedLyrics: null,
    plainLyrics: null,
  });
  const activeLineRef = useRef(null);

  useEffect(() => {
    if (!song?.id) return;
    let active = true;
    getLyrics(song).then((res) => {
      if (active) {
        setState({
          songId: song.id,
          syncedLyrics: res?.syncedLyrics || null,
          plainLyrics: res?.plainLyrics || null,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [song]);

  const loading = Boolean(song?.id) && state.songId !== song.id;

  const syncedLines = useMemo(
    () => parseLrc(state.syncedLyrics),
    [state.syncedLyrics]
  );

  const activeIndex = useMemo(() => {
    if (syncedLines.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < syncedLines.length; i++) {
      if (syncedLines[i].time <= currentTime + 0.25) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [syncedLines, currentTime]);

  useEffect(() => {
    if (activeIndex >= 0 && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeIndex]);

  if (!song) {
    return (
      <div className="text-center py-12 text-zinc-500 text-sm">
        Play a track to view lyrics.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-3 py-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-5 rounded-md bg-[#18181b] animate-pulse"
            style={{ width: `${60 + ((i * 17) % 35)}%` }}
          />
        ))}
      </div>
    );
  }

  if (syncedLines.length > 0) {
    return (
      <div className="space-y-2.5 py-4">
        {syncedLines.map((line, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              key={`${line.time}-${i}`}
              ref={isActive ? activeLineRef : null}
              type="button"
              onClick={() => onSeek?.(line.time)}
              className={`block w-full text-left px-2 py-1 rounded-md transition-colors ${
                isActive
                  ? "text-zinc-100 font-semibold text-lg"
                  : "text-zinc-500 text-sm sm:text-base hover:text-zinc-300"
              }`}
            >
              {line.text}
            </button>
          );
        })}
      </div>
    );
  }

  if (state.plainLyrics) {
    return (
      <div className="py-4 whitespace-pre-line text-sm sm:text-base leading-relaxed text-zinc-300">
        {state.plainLyrics}
      </div>
    );
  }

  return (
    <div className="text-center py-14">
      <p className="text-sm text-zinc-300 font-medium">Lyrics unavailable</p>
      <p className="text-xs text-zinc-500 mt-1">
        No lyrics were found for this track.
      </p>
    </div>
  );
}

export default function LyricsDrawer({ currentTime = 0, onSeek }) {
  const dispatch = useDispatch();
  const { currentSong, isLyricsOpen } = useSelector((state) => state.player);

  if (!isLyricsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/70 flex justify-end"
      onClick={() => dispatch(setLyricsOpen(false))}
    >
      <aside
        className="w-full max-w-md bg-[#09090b] sm:border-l border-zinc-800 h-full flex flex-col pb-36 md:pb-24"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-zinc-800">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-zinc-100 truncate">
              {currentSong ? decodeHtml(currentSong.name) : "Lyrics"}
            </h3>
            <p className="text-xs text-zinc-500 truncate">
              {currentSong ? getArtistNames(currentSong) : "Now playing"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dispatch(setLyricsOpen(false))}
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#18181b] shrink-0 transition-colors"
            aria-label="Close lyrics"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3">
          <LyricsContent
            song={currentSong}
            currentTime={currentTime}
            onSeek={onSeek}
          />
        </div>
      </aside>
    </div>
  );
}
