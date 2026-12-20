# 3W Social

A full-stack social post web app built for the **3W Business Private Limited** Full Stack Intern Round 1 task — featuring plain-CSS editorial UI (zero Tailwind), full user profiles with About sections and follow graphs, rich media posts, search, hashtags, and dark mode.

## Live Links
- **Frontend (Vercel):** https://mini-socal-app.vercel.app/
- **Backend API (Render):** https://panvee-3w-backend.onrender.com
- **API Health Check:** https://panvee-3w-backend.onrender.com/api/health
- **Repository:** https://github.com/panvenaidu/Mini-Socal-app

> **Note:** The backend runs on Render's free tier, so the very first request after idle time may take a few seconds to wake up (the UI shows a waking-up notice automatically).

---

## Features

### Feed & Discovery
- **Four feed views:** **For You** (time-decayed engagement ranking: `(likes×2 + comments×3 + 1) / (ageHours + 2)^1.15`), **Following** (chronological feed of accounts you follow, with suggested voices when empty), **Latest**, and **Saved** (client-side bookmarks persisted in `localStorage`).
- **Live search & hashtags:** Debounced `?q=` search across post text, usernames, and comments; clickable `#hashtags`, `@mentions`, and `https://` links rendered safely without `dangerouslySetInnerHTML`.
- **Discover panel & mobile tab:** Ranked **Active voices** leaderboard with proportional engagement bars, trending **Topics**, and a live community ledger (`Posts · Likes · Comments`).
- **Smooth feed mechanics:** Infinite scroll (`IntersectionObserver`), shimmer loading skeletons, 30-second background polling with a **New posts** pill, pull-free refresh, deep links (`/#post-<id>` and `/#user-<username>`), and native Web Share / copy-link feedback.

### User Profiles & Social Graph
- **Full profile pages (`/#user-<handle>`):** Cover banner (uploaded image or deterministic mineral tone), overlapping avatar (uploaded photo or monogram), **Follow / Following / Unfollow** toggle, **Share profile**, display name, `@handle`, community rank badge (`#1–#3 voice`), rich bio, location, website, and joined / active-since date.
- **Five profile tabs:**
  - **Posts** — author's timeline
  - **Replies** — cross-post reply history with clickable context jumping to the parent post
  - **Media** — 3-column square photo grid opening in the full-screen lightbox
  - **Likes** — liked-post history for active registered accounts (graceful notice for pre-signup imported posts)
  - **About** — structured bio, profile details table, activity summary ledger (`Posts`, `Photos`, `Likes received`, `Replies written`, `Comments received`, `Likes given`), and top hashtags posted
- **Followers & Following modal:** Segmented tabs with real follower/following lists, avatars, bios, and inline Follow / Unfollow controls.
- **Edit Profile modal:** Live cover & avatar upload/remove (auto-compressed client-side), display name (`50` chars), About / Bio (`280` chars), location (`60` chars), and `https://` website validation. Custom avatars and display names sync across posts, comments, lightbox, sidebar, and nav rail.
- **Legacy handle compatibility:** Follows, profiles, replies, media, and stats work seamlessly for both active MongoDB `User` accounts and imported pre-auth post authors via a normalized `Follow` collection (no fake accounts or fake counts).

### Composer & Interactions
- Create text-only, image-only, or text + image posts via **file upload**, **drag-and-drop**, **clipboard paste (`⌘/Ctrl + V`)**, or **`https://` image URL**.
- Automatic offscreen canvas compression so smartphone photos fit cleanly under the ~2 MB upload limit (animated GIFs preserved if ≤ 2 MB).
- Circular SVG character-limit ring (`1000` chars), optimistic likes with double-tap heart burst, inline post editing (`editedAt` timestamp), inline delete confirmation (no browser `confirm()`), collapsible threaded replies, and full-screen image lightbox.

### Design & Accessibility
- **Pure plain CSS** (zero Tailwind, zero runtime UI libraries, zero added npm dependencies).
- **Light & Dark themes:** Daylight paper (`#f7f7f5` / `#ffffff`) and carbon graphite (`#0d0d0c` / `#141413`) with signal vermilion accent (`#cf3a17` / `#ff6642`), **`Schibsted Grotesk`** typography (`400–800`), WCAG AA+ contrast, and CSP-safe synchronous theme bootstrap in `src/main.jsx`.
- **Responsive shell:**
  - Desktop (`≥ 1120px`): sticky left navigation rail + hairline-ruled `620px` stream + sticky right Discover rail
  - Tablet (`768–1119px`): compact `64px` icon rail + stream + header search drawer
  - Mobile (`< 768px`): `52px` top header + zero-overflow full-bleed stream + fixed 5-tab bottom navigation (`For You · Following · Latest · Discover · Saved`)
- **Keyboard shortcuts:** `/` focuses search, `N` focuses composer (when signed in), `⌘/Ctrl + Enter` publishes a post or saves an edit, `Escape` closes modals/lightboxes/menus.
- Respects `prefers-reduced-motion` and styles native surfaces (`::selection`, scrollbars, carets, focus rings, `tabular-nums`).

---

## Tech Stack
- **Frontend:** React 18, Vite 5, plain CSS (no Tailwind)
- **Backend:** Node.js, Express 4, Helmet, CORS
- **Database:** MongoDB Atlas with Mongoose 8
- **Auth & Security:** JWT (`HS256`, 7-day expiry), `bcryptjs`, in-memory rate limiting, strict CSP headers (`frontend/vercel.json`), safe `https://` URL and image validation blocking private hosts/credentials

---

## Project Structure
```text
Mini-Socal-app/
├── frontend/
│   ├── index.html
│   ├── vercel.json                 # CSP & security headers
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx                # CSP-safe theme bootstrap + root mount
│       ├── App.jsx                 # App state, routing hashes, feeds, API orchestration
│       ├── api.js                  # Fetch wrapper (20s timeout, auth-expiry handling)
│       ├── styles.css              # Complete plain-CSS design system (light + dark)
│       ├── components/
│       │   ├── AuthModal.jsx       # Segmented Log in / Create account modal
│       │   ├── Composer.jsx        # Inline composer (drag/drop, paste, compression, ring)
│       │   ├── EditProfileModal.jsx# Edit cover, avatar, name, bio, location, website
│       │   ├── FollowListModal.jsx # Followers / Following modal with live toggles
│       │   ├── Icons.jsx           # Unified 1.75px stroke SVG icon set & brand mark
│       │   ├── ImageLightbox.jsx   # Full-screen matte image viewer
│       │   ├── MobileBar.jsx       # Mobile header & 5-tab bottom navigation
│       │   ├── NavRail.jsx         # Desktop / tablet sticky left rail
│       │   ├── PostCard.jsx        # Thread-aware post row, replies, menu, share
│       │   ├── ProfileView.jsx     # Full profile header + 5 tabs + About panel
│       │   ├── Sidebar.jsx         # Discover panel (search, Active voices, topics, stats)
│       │   ├── SkeletonCard.jsx    # Shimmer loading skeleton
│       │   └── Toast.jsx           # Status & error toast stack
│       └── utils/
│           ├── avatar.jsx          # Photo/monogram Avatar + cover tones
│           ├── imageCompress.js    # Post, avatar & cover canvas compression
│           ├── richText.jsx        # Safe #hashtag, @mention & https:// renderer
│           └── timeAgo.js          # Relative timestamps & full dates
└── backend/
    ├── server.js                   # Express app, Helmet, CORS, rate limiters, routes
    ├── seed.js                     # Optional demo users, posts & follow seeding
    ├── config/db.js                # Mongoose connection helper
    ├── middleware/
    │   ├── auth.js                 # Required Bearer JWT auth
    │   └── optionalAuth.js         # Optional Bearer JWT auth for public reads
    ├── models/
    │   ├── User.js                 # Account + profile fields (displayName, bio, etc.)
    │   ├── Post.js                 # Post & embedded comment schemas + indexes
    │   └── Follow.js               # Normalized unique follow edge collection
    ├── routes/
    │   ├── auth.js                 # Register, login, session check (/me)
    │   ├── users.js                # Profile, edit, follow, followers/following, replies, likes
    │   └── posts.js                # Feed, trending, CRUD, likes, comments
    └── utils/
        └── validators.js           # Safe https:// URL, image & regex helpers
```

---

## Local Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env   # fill values below
npm run dev            # http://localhost:5000
```
Backend `.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/3w-social?retryWrites=true&w=majority
JWT_SECRET=<random-secret-at-least-32-chars>
CLIENT_URL=http://localhost:5173
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev            # http://localhost:5173
```
Frontend `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## API Reference

### System
| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Health check (`status`, `db`, `uptime`) |

### Auth
| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register `{ username, email, password }` |
| POST | `/api/auth/login` | No | Login `{ email, password }` |
| GET | `/api/auth/me` | Yes | Current user profile + follow counts |

### Users & Profiles
| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/api/users/:username` | Optional | Public profile, About stats, rank, top tags, follow state |
| PATCH | `/api/users/me` | Yes | Update own `displayName`, `bio`, `location`, `website`, `avatar`, `coverImage` |
| POST | `/api/users/:username/follow` | Yes | Toggle follow/unfollow atomically |
| GET | `/api/users/:username/followers?page&limit` | Optional | Paginated followers list |
| GET | `/api/users/:username/following?page&limit` | Optional | Paginated following list |
| GET | `/api/users/:username/replies?page&limit` | No | Cross-post reply history authored by user |
| GET | `/api/users/:username/likes?page&limit` | No | Posts liked by an active registered user |

### Posts & Engagement
| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/api/posts/trending` | No | 30s-cached trending tags, Active voices (with followers count), community stats |
| GET | `/api/posts?page&limit&sort=foryou\|latest\|following&author&tag&q&media=true` | Optional | Paginated feed with author metadata & `likedBy` usernames |
| GET | `/api/posts/:id` | No | Single post lookup (deep links) |
| POST | `/api/posts` | Yes | Create post `{ text, image }` (text or image required) |
| PATCH | `/api/posts/:id` | Yes | Edit own post text (sets `editedAt`) |
| DELETE | `/api/posts/:id` | Yes | Delete own post |
| POST | `/api/posts/:id/like` | Yes | Toggle like/unlike atomically |
| POST | `/api/posts/:id/comments` | Yes | Add comment `{ text }` |
| DELETE | `/api/posts/:id/comments/:commentId` | Yes | Delete comment (comment author or post owner) |

---

## Security Notes
- Passwords hashed with `bcryptjs`; constant-time dummy compare on missing login emails to reduce user enumeration.
- `JWT_SECRET` must be at least `32` characters on startup; tokens verified strictly with `HS256`.
- Rate limiting per IP (`15m` window, `Retry-After` header): `20` requests on `/api/auth`, `60` write requests on `/api/posts` and `/api/users`.
- `CLIENT_URL` controls strict CORS origins (comma-separated, no wildcards; `http://localhost:5173` allowed only when `NODE_ENV !== 'production'`).
- Post/profile image uploads and website links allow only valid `https://` URLs (no credentials, no `localhost` or private IP ranges) or validated base64 `png/jpeg/webp/gif` data URIs.
- Frontend CSP (`frontend/vercel.json`) restricts `script-src` to `'self'`, blocks framing (`frame-ancestors 'none'`), sets `nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy`.

---

## Deployment

### 1. MongoDB Atlas
1. Create a free M0 cluster and database user.
2. Under Network Access, allow `0.0.0.0/0` (required for Render free tier).
3. Copy the connection string as `MONGODB_URI`.

### 2. Backend on Render
1. New → Web Service → connect `panvenaidu/Mini-Socal-app`.
2. Root Directory: `backend`
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment variables: `MONGODB_URI`, `JWT_SECRET` (`≥ 32` chars), `CLIENT_URL=https://mini-socal-app.vercel.app` (comma-separated for multiple origins).

### 3. Frontend on Vercel
1. Import `panvenaidu/Mini-Socal-app`.
2. Root Directory: `frontend`
3. Framework Preset: Vite (build `npm run build`, output `dist`).
4. Environment variable: `VITE_API_URL=https://panvee-3w-backend.onrender.com/api`.

---

## Seed Demo Data (optional)
```bash
cd backend
export SEED_DEMO_PASSWORD='your-strong-12plus-char-password'
npm run seed              # inserts demo users (with profiles), follows & 8 posts
npm run seed -- --force   # delete and reseed demo posts
```
Demo accounts: `aarav.codes`, `meera.frames`, `kabir.eats` (`*@example.com`). Never seed production with a known password.

---

## Author
**Panvee Naidu** — final-year B.Tech CSE (Cybersecurity), SRM University-AP.
