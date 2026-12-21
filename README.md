# Uptime Monitor — Version 2

A web-based uptime monitoring application that checks registered websites and API endpoints at scheduled intervals and streams monitoring changes to the authenticated user's dashboard in real time.

## Overview

Version 2 builds on the core monitoring workflow with Socket.IO. The backend emits check-result events and status-transition notifications to authenticated user-specific rooms, while the frontend updates monitor information and displays temporary notification toasts without relying on a fixed polling interval.

## Features

- **User authentication:** Firebase email/password and Google sign-in.
- **Protected API access:** Express middleware verifies Firebase ID tokens before allowing monitor operations.
- **Monitor management:** Create, list, update, and delete monitored endpoints.
- **Scheduled checks:** Active monitors are checked immediately when scheduled and repeatedly at the configured interval.
- **Availability and latency tracking:** Records HTTP status code, response latency, check timestamp, and request error details.
- **Persistent check history:** Stores check results in MongoDB time-series collections with a 30-day expiry.
- **Real-time dashboard updates:** Socket.IO delivers `check:result` events to the relevant user's room.
- **Status-transition notifications:** Emits notifications when a monitor changes between up and down; the initial transition from unknown to up is intentionally not notified.
- **Authenticated sockets:** Socket connections are authenticated by verifying the Firebase ID token during the Socket.IO handshake.
- **Reconnect refresh:** The dashboard reloads monitor data when the socket connects or reconnects.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Authentication | Firebase Authentication |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| HTTP checks | Axios |
| Real-time communication | Socket.IO |
| Security middleware | Helmet, CORS |

## How It Works

1. The user signs in through Firebase Authentication.
2. For REST requests, the frontend sends the Firebase ID token in the `Authorization` header. For Socket.IO, it supplies the token in the connection handshake.
3. The backend verifies the token using Firebase Admin SDK. Authenticated sockets join a room named for the user's UID.
4. The user creates a monitor. The backend stores it in MongoDB and schedules its checks.
5. The checker sends an HTTP GET request to the target URL and measures its response time.
6. The scheduler saves the check result and updates the monitor's latest status and metrics.
7. The scheduler emits a `check:result` event to the monitor owner's socket room.
8. If the monitor's status changes, the backend emits a `notification` event. The frontend updates the matching monitor and shows a temporary toast.
9. When the socket reconnects, the frontend reloads the monitor list to resynchronize its state.

## Project Structure

```text
uptime-monitor/
├── server/
│   ├── src/
│   │   ├── config/       # Firebase Admin configuration
│   │   ├── middleware/   # REST token verification
│   │   ├── models/       # Monitor and CheckResult schemas
│   │   ├── routes/       # Monitor API routes
│   │   ├── services/     # HTTP checker and scheduler
│   │   ├── socket.js     # Socket.IO server and socket authentication
│   │   └── index.js      # HTTP, Express, and Socket.IO startup
│   └── package.json
└── web/
    ├── src/
    │   ├── app/          # Login and dashboard pages
    │   ├── context/      # Authentication context
    │   ├── hooks/        # Socket.IO client hook
    │   └── lib/          # Firebase and API helpers
    └── package.json
```

## API Endpoints

All `/api/monitors` routes require a valid Firebase ID token in the `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Backend health endpoint |
| `GET` | `/api/monitors` | List the authenticated user's monitors |
| `POST` | `/api/monitors` | Create a monitor |
| `PATCH` | `/api/monitors/:id` | Update a monitor's name, interval, or active state |
| `DELETE` | `/api/monitors/:id` | Delete a monitor and its stored check results |

### Monitor creation body

```json
{
  "name": "Example API",
  "url": "https://example.com/health",
  "intervalSec": 60,
  "timeoutMs": 10000
}
```

The dashboard currently offers intervals of 30, 60, and 300 seconds. The backend enforces a minimum interval of 30 seconds.

## Real-Time Events

The Socket.IO server authenticates each connection with a Firebase ID token and joins the socket to a user-specific room.

| Event | Direction | Purpose |
|---|---|---|
| `check:result` | Server → client | Sends the latest check result for a monitor |
| `notification` | Server → client | Notifies the user when a monitor changes between up and down |
| `connect` | Socket.IO lifecycle | Frontend reloads monitor data after connection or reconnection |

## Local Setup

### Prerequisites

- Node.js and npm
- MongoDB connection string
- Firebase project with Authentication enabled
- Firebase Admin service-account JSON file

### 1. Configure the backend

Create `server/.env`:

```env
PORT=4000
MONGODB_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:3000
FIREBASE_SERVICE_ACCOUNT_PATH=./path-to-service-account.json
```

Install dependencies and start the backend:

```bash
cd server
npm install
npm run dev
```

### 2. Configure the frontend

Create `web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_firebase_project_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id
```

Install dependencies and start Next.js:

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000`.

> Keep service-account credentials and environment files private. Do not commit secrets to GitHub.

## Version 1 → Version 2

The main architectural change in Version 2 is the addition of real-time communication.

- Adds a Socket.IO server attached to the HTTP server.
- Adds Firebase-token verification during the socket handshake.
- Adds a frontend Socket.IO hook.
- Replaces the dashboard's 10-second polling interval with socket-driven updates.
- Adds live monitor-result updates and status-transition notification toasts.
- Reloads monitor data after socket connection or reconnection.

## Implementation Notes

- The checked-in Version 2 `normalisedUrl` function should be reviewed before relying on monitor creation: the current source appears to contain a condition that rejects non-empty URLs and a malformed `new URL(...)` argument. Correct this validator and test valid, invalid, and non-HTTP(S) inputs before treating URL normalization as working.
- Add SSRF protections before deploying a public monitoring service. Validate resolved IP addresses and block loopback, private, link-local, and other restricted address ranges; also account for redirects and DNS rebinding.
- Add automated tests for scheduling, ownership checks, URL validation, and socket authorization.
- Consider a distributed job queue and shared scheduler coordination if the service is scaled to multiple backend instances, because the current in-memory timers run within a single server process.
