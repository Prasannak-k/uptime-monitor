# Uptime Monitor — Version 1

A web-based uptime monitoring application for registering websites and API endpoints, periodically checking their availability, and viewing their latest health status from a dashboard.

## Overview

Version 1 provides the core monitoring workflow: users authenticate, add endpoints to monitor, and the backend checks each endpoint on a configurable interval. The latest status, HTTP response code, and response latency are stored and displayed in the dashboard.

## Features

- **User authentication:** Email/password sign-up and sign-in, plus Google sign-in through Firebase Authentication.
- **Authenticated monitor management:** Create, list, update, and delete monitors through protected Express API routes.
- **Scheduled health checks:** Active monitors are checked immediately when scheduled and then at their configured interval.
- **Availability detection:** HTTP `2xx` and `3xx` responses are treated as up; request failures and other status codes are treated as down.
- **Response metrics:** Records HTTP status code, measured latency, check timestamp, and error information.
- **Status persistence:** Stores each monitor's current status and most recent check details.
- **Historical check records:** Stores check results in MongoDB time-series collections with a 30-day expiry.
- **Dashboard refresh:** The frontend refreshes the monitor list every 10 seconds to display updated status.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Authentication | Firebase Authentication |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| HTTP checks | Axios |
| Security middleware | Helmet, CORS |

## How It Works

1. A user signs in or creates an account through Firebase Authentication.
2. The frontend obtains the user's Firebase ID token and sends it with requests to the backend.
3. Express middleware verifies the token using Firebase Admin SDK.
4. The user creates a monitor by providing a name, an HTTP/HTTPS URL, and a check interval.
5. The backend saves the monitor in MongoDB and registers it with the scheduler.
6. The checker sends an HTTP GET request to the target URL, using the monitor's configured timeout.
7. The result is saved as a `CheckResult`, and the monitor document is updated with its latest status, response code, latency, and timestamps.
8. The dashboard periodically requests the monitor list and renders the latest stored values.

## Project Structure

```text
uptime-monitor/
├── server/
│   ├── src/
│   │   ├── config/       # Firebase Admin configuration
│   │   ├── middleware/   # Firebase token verification
│   │   ├── models/       # Monitor and CheckResult schemas
│   │   ├── routes/       # Monitor API routes
│   │   ├── services/     # HTTP checker and scheduler
│   │   └── index.js      # Express server entry point
│   └── package.json
└── web/
    ├── src/
    │   ├── app/          # Login and dashboard pages
    │   ├── context/      # Authentication context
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

The dashboard currently offers check intervals of 30 seconds, 60 seconds, and 300 seconds. The backend enforces a minimum interval of 30 seconds.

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

## Current Scope

This version uses periodic HTTP polling by the frontend to refresh the dashboard. It does not include the Socket.IO live-update and notification flow present in Version 2.

## Potential Improvements

- Add monitor history and uptime percentage visualizations.
- Add alert delivery through email or other notification channels.
- Add stricter URL validation and server-side request forgery (SSRF) protections.
- Add automated tests and deployment workflows.
