# SwiftParcel Courier Booking & Tracking System

SwiftParcel is a full-stack MERN (MongoDB, Express.js, React + Vite, Node.js) courier booking and parcel tracking application with role-based access control for **Customers** and **Agents**.

---

## Technologies Used

- **Frontend:** React, Vite, JavaScript, React Router DOM, React Context API, `useState`, `useEffect`, CSS
- **Backend:** Node.js, Express.js, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database:** MongoDB (`swiftparcel_db` with `Customer`, `Hub`, and `Parcel` collections)

---

## MongoDB Setup

- **Database Name:** `swiftparcel_db`
- **Connection URI:** `mongodb://127.0.0.1:27017/swiftparcel_db`
- **Collections:**
  - `Customer` — stores customer and agent accounts (`role`: `customer`, `agent`, `admin`) with `bcryptjs`-hashed passwords.
  - `Hub` — stores courier origin hubs (`name`, `city`, `pincode`, `isOperational`).
  - `Parcel` — stores booked parcels (`trackingId`, `customerId`, `originHubId`, `destinationCity`, `weightKg`, `serviceType`, `charge`, `status`).

Ensure your local MongoDB service is running on port `27017` before starting the backend.

---

## Environment Variables

### Backend (`Backend/.env`)
Create `Backend/.env` based on `Backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel_db
JWT_SECRET=your_private_secret
```

### Frontend (`Frontend/.env`)
```env
VITE_API_URL=http://localhost:5000
```

> `.env` is listed in `Backend/.gitignore` and must never be committed.

---

## Setup & Run Commands

### 1. Backend Setup & Run
```bash
cd Backend
npm install
npm start
# or: node server.js
```

To create an agent account directly in MongoDB (`Customer` collection with `role: "agent"`):
```bash
cd Backend
node scripts/createAgent.js
```

### 2. Frontend Setup & Run
```bash
cd Frontend
npm install
npm run dev
```

To create a production build:
```bash
cd Frontend
npm run build
```

---

## API Endpoints

All endpoints are served under `http://localhost:5000`:

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (`role` forced to `customer`, password hashed with `bcryptjs`). |
| `POST` | `/api/v1/auth/login` | Public | Authenticate customer or agent and return a 1-hour JWT (`{ id, role }`). |
| `GET` | `/api/v1/hubs` | Public | List all courier hubs. |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle a hub's `isOperational` status. |
| `POST` | `/api/v1/parcels` | Customer | Book a parcel (validates hub/body, calculates charge & generates `trackingId` on server). |
| `GET` | `/api/v1/parcels/my` | Customer | Retrieve only the authenticated customer's parcels (`customerId: req.user.id`). |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner Customer | Cancel a `booked` parcel owned by the authenticated customer. |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Update a parcel's status (`booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`). |

---

## Authentication & Role-Based Access

- **JWT Authentication:** `POST /api/v1/auth/login` verifies credentials against MongoDB using `bcryptjs.compare()` and signs a JWT containing `{ id, role }` with `expiresIn: '1h'` using `JWT_SECRET`.
- **Public Registration Safety:** `POST /api/v1/auth/register` always sets `role: 'customer'` regardless of any `role` field sent by the client. Agent accounts are created directly in MongoDB via `Backend/scripts/createAgent.js`.
- **Middleware Protection:**
  - `authGuard.js` verifies `Authorization: Bearer <token>` and attaches `req.user = { id, role }`.
  - `authorize.js` enforces role restrictions (`customer` vs `agent`), returning `403` when unauthorized.
  - Frontend `ProtectedRoute.jsx` redirects unauthenticated users to `/` and restricts `/book` and `/my-parcels` to `customer` and `/agent` to `agent`.

---

## Task 2: Lazy Loading & Performance

`AgentPanel` is lazy-loaded in `Frontend/src/App.jsx` using `React.lazy(() => import('./pages/AgentPanel'))` and wrapped in `<Suspense fallback={<div className="loading-fallback">Loading agent tools...</div>}>`.

- Customers and unauthenticated visitors do not download the `AgentPanel` chunk on initial page load.
- The `AgentPanel` JavaScript chunk is fetched only when an authenticated agent navigates to `/agent`.

### Bundle Size Comparison

| Build Configuration | Main JS Bundle (`index-*.js`) | Separate `AgentPanel` Chunk |
|---|---|---|
| Before Lazy Loading (Original Build) | Not available (lazy loading was implemented from initial build) | N/A |
| After Lazy Loading (`npm run build`) | `277.27 kB` (gzip: `87.12 kB`) | `0.81 kB` (gzip: `0.39 kB`) |

> Note: Because `AgentPanel` was already configured with `React.lazy()` from Task 1, a pre-lazy-loading original bundle measurement is not available in this repository; a valid before-and-after byte reduction comparison requires building without `React.lazy()`.

### How to Collect Performance Evidence (Chrome DevTools)

1. Start the backend (`npm start` in `Backend/`) and frontend (`npm run dev` in `Frontend/`).
2. Open the application in Chrome and open **DevTools → Network**.
3. Set network throttling to **Slow 3G**.
4. Refresh the page (`/`). Confirm that the `AgentPanel` chunk is **not** downloaded initially.
5. Sign in as an agent and navigate to `/agent`.
6. Confirm in the Network tab that the `AgentPanel-*.js` chunk downloads only when `/agent` opens.

---

## Richardson Maturity Model

**Level 2 (HTTP Verbs & Status Codes)**

The API exposes distinct resource URIs (`/api/v1/auth/*`, `/api/v1/hubs/*`, `/api/v1/parcels/*`) and uses appropriate HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include hypermedia/HATEOAS links (`_links`) in responses, which would be required for Level 3.

---

## Task 5: Caching, EventEmitter & Scaling Analysis

### 1. Hub Caching (`node-cache`)
- `GET /api/v1/hubs` caches the hub list in memory using `node-cache` with `stdTTL: 60` (60 seconds).
- Responses include `X-Cache: MISS` when fetched from MongoDB and `X-Cache: HIT` when served from cache.
- `PATCH /api/v1/hubs/:id` invalidates the cache (`hubCache.del('all_hubs')`) immediately after saving to MongoDB so customers receive the updated operational status on the next `GET /api/v1/hubs` request.

#### Observed `GET /api/v1/hubs` Cache Measurements
*(Measured locally against `http://localhost:5000/api/v1/hubs`)*

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
|---|---|---|
| 1 | `4.32 ms` | `3.47 ms` |
| 2 | `3.90 ms` | `2.54 ms` |
| 3 | `4.10 ms` | `2.21 ms` |
| **Average** | **`4.11 ms`** | **`2.74 ms`** |

- Verified cache expires automatically after 60 seconds (`X-Cache: MISS` observed after 61s).

### 2. Non-Blocking `EventEmitter` Notifications
- `Backend/events/parcelEvents.js` exports a shared `EventEmitter` instance.
- `POST /api/v1/parcels` emits `parcel-booked` (`{ trackingId, destinationCity, customerEmail }`) immediately after saving the parcel in MongoDB and returns HTTP `201` without waiting for the listener (~`14–16 ms` API response).
- `Backend/listeners/notificationListener.js` handles `parcel-booked`, logs `[NOTIFY] Started: <trackingId>`, simulates a 2-second SMS dispatch via `setTimeout(..., 2000)`, logs `[NOTIFY] Completed: <trackingId>`, and catches errors without crashing the server.

### 3. Multi-Instance Scaling Analysis
When running **three Express backend instances** behind a load balancer:
1. **Local `node-cache` inconsistency:** Each Node.js process has its own isolated RAM. If Instance A handles `PATCH /api/v1/hubs/:id` and invalidates its local `node-cache`, Instances B and C still hold stale hub data until their 60-second TTL expires, causing inconsistent responses depending on which instance serves a customer's `GET /api/v1/hubs`.
2. **In-process `EventEmitter` isolation:** Node's `EventEmitter` only dispatches events inside the single process that emitted them. Events emitted on Instance A cannot be observed by listeners or background workers running on Instance B or Instance C.
3. **Shared caching with Redis:** Replacing in-process `node-cache` with a centralized **Redis** cluster gives all three instances a single shared cache store—invalidating the hub key from Instance A immediately clears it for Instances B and C.
4. **External message broker / queue for notifications:** Publishing `parcel-booked` jobs to an external broker/queue (e.g., **RabbitMQ**, **BullMQ on Redis**, or **Kafka**) decouples booking from SMS delivery across instances, guarantees durability/retries if a worker restarts, and scales notification workers independently.
5. **Stateless backend instances:** Keeping no session state, cache state, or in-memory queues inside Express processes lets a load balancer route any request to any instance and allows horizontal scaling (adding or removing instances) without data loss or sticky sessions.
