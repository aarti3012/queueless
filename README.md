# QueueLess — Smart Multi-Purpose Queue Management System

A full-stack **MERN** web application that replaces physical waiting lines at hospitals, banks, salons, and service centers with collision-free digital queue tokens, live position tracking, and an administrative staff console with daily analytics.

---

## Problem Statement

People waste significant time waiting in physical queues at hospitals, banks, salons, and service centers without knowing how many people are ahead of them or when their turn will arrive.

**QueueLess** solves this by letting customers generate digital tokens online, monitor their live position and estimated wait time, and cancel if plans change—while staff and administrators call the next token, manage active queues, configure organizations/services, and track daily throughput metrics.

---

## Features & Functionality

### A. Customer Module
- Register and log in securely (bcrypt password hashing + HTTP-only JWT cookie session)
- Browse and filter organizations by category (`Hospital`, `Bank`, `Salon`, `Service Center`, `Other`) or search text
- View active services with live waiting counts, `Now Serving` token, and estimated wait time
- Generate collision-free daily digital tokens (e.g., `H001`, `HL001`, `B001`, `S001`, `SC001`) backed by atomic MongoDB counters
- Prevent duplicate active tokens for the same customer and service on the same day
- Monitor live token number, waiting position (`#1`, `#2`…), people ahead, and estimated wait (auto-refreshes every 5s)
- Visual pulse highlight when a token transitions from `Waiting` → `Serving`
- Cancel a waiting token (ownership-verified)
- View previous token history (`Completed`, `Skipped`, `Cancelled`)

### B. Admin & Staff Module
- Secure role-based login (`staff` and `admin`)
- Daily queue KPI strip: Total Issued, Waiting, Serving, Completed, Completion Rate, Avg Wait, Skipped & Cancelled
- **Live Queue Console:** filter by organization, service, and date; prominent **`Call Next Token`** button (atomic lowest-sequence selection); inline **`Serve`**, **`Complete`**, **`Skip`**, and **`Re-queue`** controls with transition validation
- **Daily Analytics:** MongoDB-aggregated service-by-service breakdown
- **Organization Management (Admin):** create, edit, activate/deactivate, and delete organizations
- **Service Management (Admin):** create, edit, configure token prefix overrides, set average duration, and delete services

### C. UI & Quality Highlights
- Modern Light & Dark mode toggle persisted in `localStorage`
- Responsive layouts for desktop, tablet, and mobile
- Loading skeletons, empty states, error banners with Retry actions, Escape-closable modals, and live toasts

---

## Technologies Used

- **Frontend:** React 18, Vite 6, custom CSS design system with Light/Dark theming
- **Backend:** Node.js (ESM), Express.js 4, CORS, cookie-parser, dotenv
- **Authentication & Security:** `bcryptjs`, `jsonwebtoken` (HTTP-only cookies), role-based middleware, payload validation & regex escaping
- **Database:** MongoDB with Mongoose 8 (compound & unique indexes + atomic `Counter` collection + aggregations)
- **Testing:** Node.js built-in test runner (`node --test`)

---

## Application Architecture

```text
React 18 + Vite (:5173) ──/api proxy (HTTP/JSON)──▶ Express.js REST API (:5000) ──Mongoose──▶ MongoDB
   Customer Portal                                      JWT Auth + Role Guards                  Users
   Staff / Admin Console                                Queue Logic & Validation                Organizations
   Login / Register                                     Centralized Error Handler               Services
                                                                                                Counters
                                                                                                Tokens
```

```text
Aarati/
├── client/
│   ├── src/
│   │   ├── api/client.js                  # Credentialed fetch wrapper
│   │   ├── context/AuthContext.jsx        # Session check, login, register, logout
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx               # Login/Register + quick demo account buttons
│   │   │   ├── CustomerDashboard.jsx      # Booking, live active token & history
│   │   │   └── StaffDashboard.jsx         # Queue console, daily stats & admin CRUD
│   │   ├── components/
│   │   │   ├── Icons.jsx
│   │   │   ├── OrgModal.jsx
│   │   │   ├── ServiceModal.jsx
│   │   │   ├── ConfirmModal.jsx
│   │   │   └── Toast.jsx
│   │   ├── utils/format.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Organization.js
│   │   │   ├── Service.js
│   │   │   ├── Counter.js                 # Atomic daily sequence generator
│   │   │   └── Token.js
│   │   ├── middleware/
│   │   │   ├── asyncHandler.js
│   │   │   ├── auth.js                    # HTTP-only JWT cookie + role middleware
│   │   │   └── errorHandler.js
│   │   ├── utils/
│   │   │   ├── queueHelpers.js            # Token format, transitions, wait estimates
│   │   │   └── validators.js              # Auth, org, service, date & status checks
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── organizationController.js
│   │   │   ├── serviceController.js
│   │   │   ├── tokenController.js
│   │   │   └── staffController.js
│   │   ├── routes/
│   │   ├── scripts/seed.js
│   │   ├── tests/queueAndValidators.test.js
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & database health check |
| `POST` | `/api/auth/register` | Public | Register a new customer account |
| `POST` | `/api/auth/login` | Public | Log in & set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Auth | Current authenticated user |
| `GET` | `/api/organizations` | Public | List orgs (`?category=&search=`) with live waiting counts |
| `GET` | `/api/organizations/:id/services` | Public | List org services with waiting counts & `nowServing` |
| `POST/PUT/DELETE` | `/api/organizations(/:id)` | Admin | Manage organizations |
| `POST/PUT/DELETE` | `/api/services(/:id)` | Admin | Manage services |
| `GET` | `/api/tokens/my` | Auth | Active & previous tokens with live queue position |
| `POST` | `/api/tokens` | Auth | Atomically generate next daily queue token |
| `PATCH` | `/api/tokens/:id/cancel` | Owner | Cancel own `waiting` token |
| `GET` | `/api/staff/queue` | Staff/Admin | View queue by `?organizationId=&serviceId=&date=` |
| `POST` | `/api/staff/queue/call-next` | Staff/Admin | Atomically advance earliest `waiting` token to `serving` |
| `PATCH` | `/api/staff/tokens/:id/status` | Staff/Admin | Transition token (`serving`/`completed`/`skipped`/`waiting`) |
| `GET` | `/api/staff/stats` | Staff/Admin | Daily MongoDB-aggregated metrics & service breakdown |

---

## Setup & Running Locally

### 1. Configure Backend (`server/.env`)
```bash
cd server
cp .env.example .env
# Set MONGODB_URI (MongoDB Atlas or local) and a strong random JWT_SECRET
npm install
npm run seed   # Optional: inserts 4 organizations, 6 services, 5 users & 8 sample tokens
```

### 2. Install Frontend
```bash
cd ../client
cp .env.example .env
npm install
```

### 3. Run Both Dev Servers
**Terminal 1 — Backend (`http://localhost:5000`):**
```bash
cd server && npm run dev
```
**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd client && npm run dev
```

Open **`http://localhost:5173`** in your browser.

### Demo Accounts (from `npm run seed`, password: `demo1234`)
| Role | Email | Access |
|---|---|---|
| **Customer** | `customer@queueless.demo` | Book tokens, monitor live position, cancel, view history |
| **Staff Desk** | `staff@queueless.demo` | Manage City Hospital live queue & daily stats |
| **Admin** | `admin@queueless.demo` | Full access to all organizations, services, queues & stats |

### Running Tests
```bash
cd server && npm test
```

---

## Known Limitations

- **Polling instead of WebSockets:** Uses clean 5s/6s polling for reliable real-time updates without extra socket server complexity. Socket.IO would be the natural upgrade for instant push updates at large scale.
- **No SMS/email push notifications:** Status changes appear live inside the customer dashboard rather than via external messaging gateways.
- **UTC queue date reset:** Daily token sequences (`YYYY-MM-DD`) roll over at UTC midnight for consistent server behavior.
- **Unit tests focus on pure helpers:** Automated DB integration tests (Supertest + ephemeral MongoDB) are not yet added.

---

## Screenshots

### Login & Registration (with Quick Demo Accounts)
![QueueLess Login Page](docs/screenshots/01-login-page.png)

### Customer Queue Portal (Live Token Spotlight & Booking)
![Customer Queue Portal](docs/screenshots/02-customer-portal.png)

### Customer Previous Tokens History
![Customer Token History](docs/screenshots/03-customer-history.png)

### Admin & Staff Live Queue Console
![Admin Live Queue Console](docs/screenshots/04-admin-live-queue.png)

### Daily Queue Analytics (MongoDB Aggregation)
![Daily Analytics](docs/screenshots/05-admin-analytics.png)

### Dark Mode — Organization Management (Admin)
![Dark Mode Organizations](docs/screenshots/06-admin-dark-orgs.png)

---

## AI Development Experience (Code0 VS Code Extension)

**Code0 (`frigga.code0`)** was connected locally to the `Aarati` (`QueueLess`) repository inside VS Code (OpenRouter free model, `asks first` review mode so no edits ran automatically). Every suggestion was independently checked against the source code and verified with tests before accepting, refining, or declining it.

| # | Code0 Activity | Prompt Given | Assistance Received | Independently Verified | Final Outcome |
|---|---|---|---|---|---|
| 1 | **Project architecture and planning** | Reviewed folder layout, all 5 Mongoose models (`User`, `Organization`, `Service`, `Counter`, `Token`), and atomic `Counter` design. | Suggested indexing `User.organizationId`, unique constraints on `Organization.prefix` and `Service` names/prefixes, unique `{ serviceId, queueDate, sequence }` on `Token`, and TTL expiry. | Confirmed existing `Counter.findOneAndUpdate($inc)` pattern is atomic and collision-free. Declined `7-day` TTL on `Token` because it would delete customer visit history. | Added `index: true` on `User.organizationId`, `unique: true` on `Organization.prefix`, partial unique compound indexes on `Service`, and unique sequence index on `Token`. |
| 2 | **React component development** | Reviewed `CustomerDashboard.jsx` and `StaffDashboard.jsx` for polling cleanup, loading/error states, UX, and accessibility. | Confirmed `clearInterval` cleanup on both polling loops; suggested `aria-live` on live token counts and `prefers-reduced-motion` support for the pulsing `Serving` ring. | Checked `loadTokens()` line 42 and caught that Code0 mistakenly claimed `setError("")` was missing on retry—it was already cleared on success. | Added `aria-live="polite"` to the active-token tab badge in `CustomerDashboard.jsx` and added `@media (prefers-reduced-motion: reduce)` rules in `index.css`. |
| 3 | **Express API development** | Audited `auth.js`, `tokenController.js`, and `staffController.js` for auth/role gaps, status transitions, and concurrency issues. | Flagged missing `service.isActive` check in `callNextToken`, lost-update risk in `updateTokenStatus`, fallback prefix handling, and catching duplicate-key (`11000`) errors in `Token.create()`. | **Declined** Code0's suggestion to restrict token generation to `req.user.organizationId`—customers legitimately book across *all* organizations (`organizationId: null`). | Checked `service.isActive` in `callNextToken`, switched `updateTokenStatus` to optimistic atomic `findOneAndUpdate({ _id, status: token.status })`, added `"Q"` fallback prefix, and mapped `11000` errors to `409 Conflict`. |
| 4 | **MongoDB integration** | Reviewed compound indexes in `Token.js` and the `getDailyStats` aggregation pipeline in `staffController.js`. | Suggested extra compound indexes for daily stats and duplicate-active lookups, plus a TTL index on `queueDate`. | Caught **2 inaccuracies**: `{ serviceId, queueDate, status }` is already covered by the prefix of `{ serviceId, queueDate, status, sequence }`, and MongoDB TTL indexes **cannot** expire a `"YYYY-MM-DD"` string field (`queueDate` must be a `Date`). | Kept the existing non-redundant indexes and added `{ userId: 1, serviceId: 1, queueDate: 1 }` for fast duplicate-active checks without adding redundant writes. |
| 5 | **Debugging and refactoring** | Reviewed `server/src/tests/queueAndValidators.test.js` for additional `node:test` edge-case tests. | Proposed tests for `formatTokenNumber` casing/non-integers, `getQueueDateKey` invalid inputs, and `estimateWaitMinutes`/`calculateAvgWaitMinutes` edge cases. | Caught **3 bugs** in Code0's snippets: `getQueueDateKey("not-a-date")` throws `RangeError` (not `"NaT"` / regex match), `10:00→10:02` is `2` minutes (not `1`), and hardcoding `"2026-12-20"` breaks the next day. | Rewrote clean, deterministic `node:test` cases covering all three edge cases and ran `npm test` → **`8/8` tests passing**. |
