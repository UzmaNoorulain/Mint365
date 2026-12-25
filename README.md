# Save365

Save365 is a responsive, multi-user 365-day savings challenge. Save the amount that matches a day number (Day 14 = ₹14); completing all 365 days saves ₹66,795. The app uses plain HTML/CSS/JavaScript, an Express API, MongoDB/Mongoose, bcrypt password hashes, and JWT sessions in HTTP-only cookies.

## Features

- Private registration and sign-in, persistent sessions, password reset links, and profile
- A 365-day interactive challenge, confirm/undo/reset flows, and server-calculated progress
- Per-user savings records, recent-first searchable history, and CSV export
- Responsive layout, mobile navigation, accessible dialogs, and success/error feedback

## Run locally

1. Install Node.js 20 or newer and create a MongoDB Atlas cluster.
2. Copy `.env.example` to `.env` and configure `MONGODB_URI` and a random `JWT_SECRET` (at least 32 characters). Add your development origin to `FRONTEND_URL`.
3. Install dependencies and start the app:

   ```sh
   npm install
   npm run dev
   ```

4. Open <http://localhost:3000>. The server serves the frontend and API from the same origin.

The password-reset endpoint requires SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and optionally `SMTP_FROM`). Without SMTP configuration, the endpoint returns an explicit configuration error. Reset tokens are random, stored only as SHA-256 hashes, and expire after 30 minutes.

## Deploy

### Recommended: one Render web service

Deploy this repository as a Node web service on Render. Set the build command to `npm ci` and the start command to `npm start`. Configure the following environment variables in Render’s dashboard; never commit `.env`:

- `NODE_ENV=production`
- `MONGODB_URI` — Atlas connection string; allow the Render service to reach the cluster in Atlas Network Access.
- `JWT_SECRET` — a unique random secret of at least 32 characters.
- `FRONTEND_URL` — the exact public origin, for example `https://save365.example.com` (no trailing slash).
- `CROSS_SITE_COOKIES=false` when the frontend and API are served from this same origin.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — required for password recovery.

The Render service serves both the static `frontend/` files and `/api/*`, so session cookies remain first-party. Set a health-check path to `/api/health`. `PORT` is assigned by Render automatically.

### Separate Vercel frontend and Render API

For a split deployment, host `frontend/` as the Vercel static site and the API on Render. Set `window.SAVE365_API_BASE` in `frontend/js/config.js` to the API origin. On Render, set `FRONTEND_URL` to the exact Vercel/custom frontend origin, `API_ORIGIN` to the API origin (for CSP `connect-src`), and `CROSS_SITE_COOKIES=true`. Keep CORS credentials enabled and use HTTPS for both. Cross-site cookies may be blocked by browser privacy settings on unrelated hosting domains; for reliable authentication, use the same-origin deployment above or configure the frontend and API on subdomains of the same custom domain.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create a user and their private challenge |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Clear the session cookie |
| `GET` | `/api/auth/me` | Current account and server-calculated stats |
| `POST` | `/api/auth/forgot-password` | Send a time-limited reset link |
| `POST` | `/api/auth/reset-password` | Set a new password using the reset token |
| `GET` | `/api/savings` | Current user’s challenge and stats |
| `POST` | `/api/savings/complete-day` | Complete one day (`{ "day": 14 }`) |
| `DELETE` | `/api/savings/undo-day/:day` | Undo one completed day |
| `DELETE` | `/api/savings/reset` | Reset the current user’s challenge |
| `GET` | `/api/savings/history?search=14` | Search completed days |
| `GET` | `/api/savings/export` | Download the current user’s history as CSV |

Savings routes derive the account ID only from the verified session cookie. The database enforces a unique savings record per account; completion is atomic and rejects duplicate days. Totals and progress are calculated by the API, never accepted from the browser.

## Tests

```sh
npm test
```
