# Rmusic

A minimal music streaming web application built with Next.js, React, Redux Toolkit, Tailwind CSS, and Firebase.

## Features

- Stream music, albums, playlists, and artist discographies
- Live search with instant autocomplete suggestions
- Synced and plain song lyrics
- Playback queue with related track recommendations and auto-queue
- Favourites, custom playlists, and JSON library import/export
- Google Sign-In with Cloud Firestore sync across devices

## Local Development

1. Install dependencies:

   ```sh
   npm install
   ```

2. Configure environment variables in `.env.local` (see `.env.example` for the available keys).

3. Start the development server:

   ```sh
   npm run dev
   ```

4. Open `http://localhost:3000` in your browser.

## Scripts

- `npm run dev` — Start development server on port 3000
- `npm run build` — Build production bundle
- `npm run start` — Start production server
- `npm run lint` — Run ESLint across `src/`
