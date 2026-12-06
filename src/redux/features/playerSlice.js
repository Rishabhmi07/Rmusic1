import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  currentSong: null,
  queue: [],
  currentIndex: -1,
  isPlaying: false,
  volume: 0.85,
  isMuted: false,
  shuffle: false,
  repeat: "off", // "off" | "all" | "one"
  autoPlaySimilar: true,
  preferLossless: true,
  audioQuality: "320kbps",
  isFullPlayerOpen: false,
  isQueueOpen: false,
  isLyricsOpen: false,
  relatedSongs: [],
  relatedForSongId: null,
};

const playerSlice = createSlice({
  name: "player",
  initialState,
  reducers: {
    playSong: (state, action) => {
      const { song, queue } = action.payload;
      if (!song) return;
      state.currentSong = song;
      if (Array.isArray(queue) && queue.length > 0) {
        state.queue = queue;
        const idx = queue.findIndex((s) => s.id === song.id);
        state.currentIndex = idx >= 0 ? idx : 0;
      } else {
        const existingIdx = state.queue.findIndex((s) => s.id === song.id);
        if (existingIdx >= 0) {
          state.currentIndex = existingIdx;
        } else {
          state.queue = [song, ...state.queue];
          state.currentIndex = 0;
        }
      }
      state.isPlaying = true;
    },
    setIsPlaying: (state, action) => {
      state.isPlaying = Boolean(action.payload);
    },
    togglePlayPause: (state) => {
      if (state.currentSong) {
        state.isPlaying = !state.isPlaying;
      }
    },
    addToQueue: (state, action) => {
      const song = action.payload;
      if (!song) return;
      const exists = state.queue.some((s) => s.id === song.id);
      if (!exists) {
        state.queue.push(song);
        if (!state.currentSong) {
          state.currentSong = song;
          state.currentIndex = 0;
        }
      }
    },
    appendSuggestionsToQueue: (state, action) => {
      const songs = action.payload;
      if (!Array.isArray(songs)) return;
      const existingIds = new Set(state.queue.map((s) => s.id));
      for (const s of songs) {
        if (s?.id && !existingIds.has(s.id)) {
          state.queue.push(s);
          existingIds.add(s.id);
        }
      }
    },
    removeFromQueue: (state, action) => {
      const songId = action.payload;
      const idx = state.queue.findIndex((s) => s.id === songId);
      if (idx === -1) return;
      state.queue.splice(idx, 1);
      if (state.queue.length === 0) {
        state.currentSong = null;
        state.currentIndex = -1;
        state.isPlaying = false;
      } else if (idx < state.currentIndex) {
        state.currentIndex -= 1;
      } else if (idx === state.currentIndex) {
        const nextIdx = Math.min(idx, state.queue.length - 1);
        state.currentIndex = nextIdx;
        state.currentSong = state.queue[nextIdx];
      }
    },
    clearQueue: (state) => {
      if (state.currentSong) {
        state.queue = [state.currentSong];
        state.currentIndex = 0;
      } else {
        state.queue = [];
        state.currentIndex = -1;
      }
    },
    playNext: (state) => {
      if (state.queue.length === 0) return;
      if (state.shuffle && state.queue.length > 1) {
        let nextIdx = Math.floor(Math.random() * state.queue.length);
        if (nextIdx === state.currentIndex) {
          nextIdx = (nextIdx + 1) % state.queue.length;
        }
        state.currentIndex = nextIdx;
        state.currentSong = state.queue[nextIdx];
        state.isPlaying = true;
        return;
      }
      const nextIdx = state.currentIndex + 1;
      if (nextIdx < state.queue.length) {
        state.currentIndex = nextIdx;
        state.currentSong = state.queue[nextIdx];
        state.isPlaying = true;
      } else if (state.repeat === "all") {
        state.currentIndex = 0;
        state.currentSong = state.queue[0];
        state.isPlaying = true;
      } else {
        state.isPlaying = false;
      }
    },
    playPrev: (state) => {
      if (state.queue.length === 0) return;
      const prevIdx =
        state.currentIndex > 0
          ? state.currentIndex - 1
          : state.repeat === "all"
          ? state.queue.length - 1
          : 0;
      state.currentIndex = prevIdx;
      state.currentSong = state.queue[prevIdx];
      state.isPlaying = true;
    },
    setVolume: (state, action) => {
      state.volume = Math.max(0, Math.min(1, Number(action.payload)));
      if (state.volume > 0) state.isMuted = false;
    },
    toggleMute: (state) => {
      state.isMuted = !state.isMuted;
    },
    toggleShuffle: (state) => {
      state.shuffle = !state.shuffle;
    },
    cycleRepeat: (state) => {
      if (state.repeat === "off") state.repeat = "all";
      else if (state.repeat === "all") state.repeat = "one";
      else state.repeat = "off";
    },
    toggleAutoPlaySimilar: (state) => {
      state.autoPlaySimilar = !state.autoPlaySimilar;
    },
    setAudioQuality: (state, action) => {
      state.audioQuality = action.payload;
    },
    setPreferLossless: (state, action) => {
      state.preferLossless = Boolean(action.payload);
    },
    togglePreferLossless: (state) => {
      state.preferLossless = !state.preferLossless;
    },
    setFullPlayerOpen: (state, action) => {
      state.isFullPlayerOpen = Boolean(action.payload);
    },
    setQueueOpen: (state, action) => {
      state.isQueueOpen = Boolean(action.payload);
      if (state.isQueueOpen) state.isLyricsOpen = false;
    },
    setLyricsOpen: (state, action) => {
      state.isLyricsOpen = Boolean(action.payload);
      if (state.isLyricsOpen) state.isQueueOpen = false;
    },
    setRelatedSongs: (state, action) => {
      const { songId, songs } = action.payload || {};
      state.relatedForSongId = songId || null;
      state.relatedSongs = Array.isArray(songs) ? songs : [];
    },
  },
});

export const {
  playSong,
  setIsPlaying,
  togglePlayPause,
  addToQueue,
  appendSuggestionsToQueue,
  removeFromQueue,
  clearQueue,
  playNext,
  playPrev,
  setVolume,
  toggleMute,
  toggleShuffle,
  cycleRepeat,
  toggleAutoPlaySimilar,
  setAudioQuality,
  setPreferLossless,
  togglePreferLossless,
  setFullPlayerOpen,
  setQueueOpen,
  setLyricsOpen,
  setRelatedSongs,
} = playerSlice.actions;

export default playerSlice.reducer;
