# Security Specification (Hayasaka Music App)

## Data Invariants
1. **Owner-Only PII & Library Isolation**: `/users/{userId}` and all subcollections (`favorites`, `playlists`, `tracks`) are strictly readable and writable only when `request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`.
2. **Identity Integrity**: Every document created or updated under `/users/{userId}` must enforce `uid == userId` (for `UserProfile`) or `ownerId == userId` (for `FavoriteSong`, `Playlist`, `PlaylistTrack`).
3. **Parent Existence (Master Gate)**: Every `PlaylistTrack` created under `/users/{userId}/playlists/{playlistId}/tracks/{songId}` must verify that the parent playlist `/users/{userId}/playlists/{playlistId}` exists and belongs to `userId`.
4. **Strict Keys & Types**: All creates enforce `hasAll` and `hasOnly`; all updates enforce `affectedKeys().hasOnly(...)` and immutable `createdAt`/`ownerId`/`uid`/`id`.
5. **Temporal Integrity**: `createdAt`, `updatedAt`, and `addedAt` must equal `request.time` on creation/update.

## Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1`
2. Authenticated user `u2` reading `/users/u1` (cross-user PII read)
3. Authenticated user `u1` with `email_verified: false` creating `/users/u1`
4. Shadow field injection (`isAdmin: true`) on `/users/u1` create
5. Identity spoofing (`uid: "u2"`) on `/users/u1` create
6. Oversized `name` (>100 chars) on `/users/u1/playlists/pl1`
7. Empty `name` (`""`) on `/users/u1/playlists/pl1`
8. Invalid path variable ID (`bad/id` or >128 chars) on `/users/u1/playlists/{id}`
9. Forged `createdAt` timestamp (`!= request.time`) on `/users/u1/playlists/pl1`
10. Mutating immutable `ownerId` or `createdAt` on `/users/u1/playlists/pl1` update
11. Creating a `PlaylistTrack` under a non-existent `playlistId`
12. Cross-user `list` query on `/users/u2/playlists`
