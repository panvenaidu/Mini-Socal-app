# 3W Social — Mini Social Post App

Round 1 task for 3W Business Private Limited.

## Features
- Email/password registration and login (JWT + bcrypt password hashing, rate-limited auth, session check via `/api/auth/me`)
- Create text-only, image-only, or text + image posts (image URL or upload, max 2MB)
- Public feed with **For You** (engagement-ranked) / **Latest** tabs, infinite scroll, author filter, live "New posts" pill
- Like/unlike posts (optimistic UI, double-tap image to like), comment, delete own posts/comments
- Usernames saved and shown for posts and comments
- Minimal Threads/Instagram-style UI, plain CSS (no Tailwind, no gradients)

## Tech Stack
- Frontend: React + Vite, plain CSS
- Backend: Node.js + Express
- Database: MongoDB with Mongoose
- Auth: JWT, bcryptjs

## Project Structure
```text
3w-social-app/
├── frontend/   # React (Vite) app
└── backend/    # Express API
    ├── config/ middleware/ models/ routes/
    └── server.js
```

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
JWT_SECRET=<long-random-secret>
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

## API
| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register `{username,email,password}` |
| POST | `/api/auth/login` | No | Login `{email,password}` |
| GET | `/api/auth/me` | Yes | Current user (session check) |
| GET | `/api/posts?page&limit&sort=latest\|foryou&author=` | No | Paginated feed `{posts,page,hasMore,total}` |
| POST | `/api/posts` | Yes | Create post `{text,image}` (either field enough) |
| POST | `/api/posts/:id/like` | Yes | Like/unlike (atomic) |
| POST | `/api/posts/:id/comments` | Yes | Comment `{text}` |
| DELETE | `/api/posts/:id` | Yes | Delete own post |
| DELETE | `/api/posts/:id/comments/:commentId` | Yes | Delete comment (comment/post owner) |
| GET | `/api/health` | No | Health check |

## Deployment
### 1. MongoDB Atlas
1. Create a free Atlas cluster and database user.
2. Network Access → allow `0.0.0.0/0` (needed for Render free tier).
3. Copy the connection string as `MONGODB_URI`.

### 2. Backend on Render
1. New → Web Service → connect the GitHub repo.
2. Root Directory: `backend`
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=<your exact Vercel URL>` (comma-separated for multiple origins; CORS allows only these + `http://localhost:5173`. Render sets `PORT` automatically).

### 3. Frontend on Vercel
1. Import the GitHub repo.
2. Root Directory: `frontend`
3. Framework Preset: Vite (build `npm run build`, output `dist`).
4. Environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`
5. Deploy, then set Render `CLIENT_URL` to the Vercel URL and redeploy backend if needed.

## Seed demo data (optional)
```bash
cd backend
npm run seed          # inserts 3 demo users + 8 sample posts; skips if already seeded
npm run seed -- --force   # re-seed demo posts
```
Demo users: `aarav.codes`, `meera.frames`, `kabir.eats` (`*@example.com`). Set `SEED_DEMO_PASSWORD` (>=12 chars) before seeding; never seed production with a known password.

## Author
Panvee Naidu — final-year B.Tech CSE (Cybersecurity), SRM University-AP.
