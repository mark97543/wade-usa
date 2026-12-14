# Iter Viae — Motorcycle Social Site

*Iter Viae* ("The Way of the Road") is a free, ad-free motorcycle community site built in phases for sharing moto trips, swapping road stories, and connecting riders.

## Phases

### Phase 1 — Public Launch, Auth & Basic Forum *(Complete — Ready for Upload)*
Getting the site live and establishing the foundation. Launching on a personal domain first (`wade-usa.com`), with plans to migrate to a dedicated domain if the community grows.

- [x] Establish front-end entry point for public access (React + Vite + React Router)
- [x] Build mobile-friendly **Asphalt & Amber** theme (Dark / Daylight toggle) & Roman-moto emblem
- [x] Set up Home, About, and 404 pages
- [x] Establish Google OAuth2 sign-in (`Login`) and protected `MemberHome` welcome page via PocketBase
- [x] Build basic Forum (5 categories, thread list, view thread, create thread, post replies) backed by PocketBase

### Phase 2 — Community Polish & Moto Trips *(In Progress)*
- [x] Closed beta access request flow (`/beta-request` + `request_beta` collection for the Founding 100 beta)
- [x] Forum pagination (10 threads per page, 20 replies per page)
- [x] Forum moderation policy: members create-only for transparency; edit/delete handled by Admins via PocketBase
- [x] Route protection on create/reply routes (`/add-thread/:topicSlug`, `/reply-thread/:topicSlug/:threadId`)
- [ ] Design & build PocketBase collections for moto trips, stories, and after-action logs *(planning)*
- [ ] Support waypoints / uploaded GPX files & interactive route maps *(planning)*

## Tech Stack

### Frontend — React
- **Framework:** React 19 + Vite + React Router v7 (`BrowserRouter` with nested `Layout` / `<Outlet />`)
- **Styling:** Custom CSS token theme (`src/styles/tokens.css`, `src/styles/components.css`) with Dark ("Night Ride") and Light ("Daylight") modes
- **Pages & Routes:**
  - `/` — `Home`
  - `/forum` — `Forum` (category directory)
  - `/forum/:topicSlug` — `ForumTopicSlug` (paginated threads by category, 10/page)
  - `/forum/:topicSlug/:threadId` — `ViewThread` (thread + paginated replies, 20/page)
  - `/add-thread/:topicSlug` — `AddThread` (new thread composer)
  - `/reply-thread/:topicSlug/:threadId` — `ReplyThread` (reply composer)
  - `/about` — `About`
  - `/login` — `Login` (Google OAuth2 + Join the Beta link)
  - `/beta-request` — `BetaRequest` (100-rider closed beta access request form)
  - `/member` — `MemberHome` (protected via `ProtectedRoute`)
  - `*` — `NotFound`
- **Services, Context & Constants:**
  - `src/lib/pb.js` — shared PocketBase client (`autoCancellation(false)`)
  - `src/context/AuthContext.jsx` & `src/hooks/useAuth.js` — auth session state and posting permissions
  - `src/services/Forumposts.js` — forum CRUD queries (`getPosts`, `createThread`, `getThreadAndPosts`, `postReply`)
  - `src/services/RequestBeta.js` — beta access request submission (`request_beta`)
  - `src/constants/forumCategories.js` — shared category definitions (`route-reports`, `trip-planning`, `gear-and-luggage`, `website-feedback`, `campfire`)

### Database — PocketBase
- **API URL:** `https://api.wade-usa.com` (overridable via `VITE_PB_URL`, see `.env.example`)
- Local development with schema migrations and backup/restore workflow

#### Collections
- `users` — PocketBase auth collection (Google OAuth2, unique `username`, `approved`, `banned`)
- `request_beta` — Closed beta access requests (`email`, `username`, optional admin `status`) — see `src/collections/request_beta.md`
- `forum_threads` — Top-level forum posts by category (`pinned`, `locked`, `auther` → `users`) — see `src/collections/forum_thread.md`
- `forum_replies` — Thread replies (`thread` → `forum_threads` with cascade delete, `auther` → `users`) — see `src/collections/forum_replies.md`
- *(Trips & after-action collections planned for Phase 2)*

### Security
- Authentication via **Google OAuth2** (backed by PocketBase)
- PocketBase API rules enforce public read with authenticated write restricted to `approved = true`, `banned = false`, non-empty `username`, and non-locked threads; forum UI is create-only for transparency, with edits/deletes handled by Admins via PocketBase
- `request_beta` allows public submission (`Create`) while locking `List`/`View`/`Update`/`Delete` to Superusers only so submitted emails stay private

## Deployment — Easypanel

### Infrastructure
- **Host:** Hostinger VPS
- **Platform:** Easypanel
- **Domain:** `wade-usa.com`
- **PocketBase API:** `api.wade-usa.com`

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
