# Bookly

[![Portfolio checks](https://github.com/fenos8/-Bookly-Bot/actions/workflows/portfolio-checks.yml/badge.svg?branch=portfolio%2Fpresentation-pass)](https://github.com/fenos8/-Bookly-Bot/actions/workflows/portfolio-checks.yml?query=branch%3Aportfolio%2Fpresentation-pass)

**Bookly** is a portfolio project for appointment management: a web dashboard for a small service business, backed by a Python API and MongoDB. It demonstrates a full-stack workflow across authentication, business data, bookings, calendar views, and reporting.

> **Project status:** development / portfolio demo. The core local flows have been exercised, but this is not presented as a production-ready booking service. Telegram delivery is simulated; real Bot API delivery and production operations are outside the current demo scope.

## What the demo includes

### Web application
- Public landing page and account registration / sign-in.
- Dashboard with booking and business overview.
- Calendar with day and week views.
- Booking list and booking dialogs.
- Shared application shell, responsive layout, reusable UI components, and Russian / English interface support.

### Backend
- FastAPI application with typed Pydantic request and response models.
- Session-based authentication using HTTP-only cookies.
- MongoDB persistence for business workspaces, users, services, staff, clients, bookings, and notifications.
- Booking and availability logic, statistics endpoints, and a Telegram conversation simulator.
- Business-scoped data access in the API.

## Screens and routes

| Route | Purpose |
| --- | --- |
| `/` | Product landing page |
| `/login` | Sign in |
| `/register` | Create a business workspace |
| `/app` | Dashboard |
| `/app/calendar` | Day / week calendar |
| `/app/bookings` | Booking management |

The backend also exposes API modules for authentication, business settings, services, staff, clients, bookings, slots, statistics, notifications, and the bot conversation simulator. Not every backend module currently has a dedicated dashboard screen.

## Technology

- **Frontend:** React 19, TypeScript, Vite 8, React Router, TanStack Query, Tailwind CSS 4, Recharts, Motion.
- **Backend:** Python, FastAPI, Pydantic 2, Motor / PyMongo.
- **Database:** MongoDB.
- **Tooling:** npm, TypeScript, Oxlint, pytest, GitHub Actions.

## Architecture

The browser application owns the interactive workspace UI. It communicates with the FastAPI backend through the `/api` routes; the API validates requests, applies session and business-scope checks, and reads or writes the MongoDB workspace data.

```mermaid
flowchart LR
    U[Browser] --> F[React + TypeScript]
    F -->|HTTP / JSON| A[FastAPI]
    A --> V[Pydantic validation]
    A --> S[Session and workspace access]
    V --> D[(MongoDB)]
    S --> D
    D --> A
    A --> F
```

### Engineering highlights

- **Workspace isolation:** business-owned records are scoped to the authenticated workspace.
- **Booking workflow:** availability and booking rules are handled by the API rather than being only visual frontend state; booking status changes follow explicit, tested transition rules.
- **Reusable frontend:** shared components, typed API models, route-level pages, and query-based server state.
- **Demo-first boundaries:** seeded workspaces make the dashboard and calendar easy to explore without connecting real customer channels or payment providers.

## Run locally

### Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 8).
- npm.
- Python 3.13 recommended.
- Local MongoDB Community Server or another MongoDB instance.

### 1. Configure the backend

From the repository root in PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

Keep the local database isolated from any production environment. For a local demo, set these values in `backend/.env`:

```dotenv
MONGO_URL=mongodb://127.0.0.1:27017
DB_NAME=bookly_demo
CORS_ORIGINS=http://localhost:3000
APP_TZ=UTC
APP_ENV=development
BOOKLY_DEMO_LOGIN_ENABLED=true
BOOKLY_DEMO_PASSWORD=replace-with-a-local-demo-password
```

Set `BOOKLY_DEMO_PASSWORD` to a password you choose for this local demo. The seed script uses it for all seeded accounts; no shared password is stored in the repository. Create the environment and install dependencies:

```powershell
py -3.13 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install --upgrade pip
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
```

Start the API:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m uvicorn server:app --host 127.0.0.1 --port 8001 --reload
```

The API root is available at `http://127.0.0.1:8001/api/`.

### 2. Start the frontend

In a second PowerShell window:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open `http://localhost:3000`. Vite proxies `/api/*` requests to the local backend. The frontend lockfile is committed, so `npm ci` installs the recorded dependency tree.

### 3. Optional demo data

The seed script reads `BOOKLY_DEMO_PASSWORD` from `backend/.env`. Set a local-only demo password before running it. **Only run the seed against your disposable local demo database:** it replaces the records belonging to the two seeded demo workspaces (`demo-luxe` and `demo-aura`), including their users, services, staff, clients, bookings, and notifications. It does not seed a blank production database.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe seed.py
```

Do not reuse a personal password. If the demo accounts already exist in your local database, skip seeding and use the one-click sign-in buttons. After seeding, the available demo sign-ins are:

| Account | Email | Access |
| --- | --- | --- |
| Luxe Barbershop | `owner@luxe.demo` | Owner |
| Luxe Barbershop | `alexey@luxe.demo` | Staff |
| Aura Beauty & Spa | `owner@aura.demo` | Owner |

With `APP_ENV=development` and `BOOKLY_DEMO_LOGIN_ENABLED=true`, the login page offers one-click passwordless access to these three seeded demo accounts. The endpoint stays disabled unless both local-demo settings are explicitly enabled, and it only accepts the three allowlisted demo emails. Ordinary email / password login remains available. The seed script is optional; a separate workspace can also be created through the registration page.

## Verification snapshot

The following checks have been completed locally during development:

- Frontend TypeScript typecheck and production build.
- Frontend Oxlint run: 0 errors and 6 non-blocking Fast Refresh warnings.
- FastAPI local startup and API root response.
- Local MongoDB connectivity through both PyMongo and Motor.
- Registration, login, and authenticated profile retrieval.
- Service create, list, update, and delete operations against the isolated local demo database.

This is a manual development snapshot, not a claim of full end-to-end coverage. The portfolio branch now includes database-free backend unit tests for booking status transitions and a GitHub Actions workflow that runs those tests alongside frontend typecheck, build, and lint. The backend tests do not require a running MongoDB instance. Run the frontend checks with:

```powershell
Set-Location frontend
npm run typecheck
npm run build
npm run lint
```

Run the backend domain tests from the repository root:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest -n 0 tests/test_domain_rules.py
```

The `-n 0` flag runs these isolated unit tests without the repository's default parallel test workers.

## Demo boundaries

- Telegram conversation handling currently uses a simulator; do not interpret it as real Telegram message delivery.
- No real payment processing is included.
- The project is intended to demonstrate product thinking, frontend implementation, API design, persistence, and full-stack integration—not to accept real customer bookings.

## Portfolio presentation

A concise case study covering the product, architecture, engineering focus, demo walkthrough, verification, and limitations is available in **[docs/PORTFOLIO.md](docs/PORTFOLIO.md)**.

### Suggested 3-minute walkthrough

When presenting the project, use a short walkthrough:
1. Start on the landing page to explain the product and its audience.
2. If the demo accounts are missing, seed a disposable local database; otherwise skip seeding. Use the one-click sign-in for `owner@luxe.demo` (or `owner@aura.demo`) and open the dashboard to show populated analytics.
3. Open the calendar to show how bookings are organized by specialist.
4. Explain the React / TypeScript frontend, FastAPI API, session authentication, and MongoDB data model.
5. Create a booking or open an existing one from the bookings page to demonstrate the main workflow.
6. Be explicit that Telegram delivery is simulated and that the repository is a portfolio demo, not a production booking service.

### What this project demonstrates

- Building a multi-page React application with reusable components and responsive layouts.
- Connecting typed frontend flows to a FastAPI backend and persistent MongoDB data.
- Implementing cookie-based sessions and workspace-scoped access to business records.
- Modeling a practical domain workflow: services, staff availability, clients, bookings, and dashboard summaries.
- Communicating scope honestly by separating implemented demo behavior from integrations that are simulated or out of scope.

### Screenshots

The following screenshots were captured from the running application.

**Landing page**

![Bookly landing page](docs/screenshots/landing.png)

**Bookings**

![Bookly bookings](docs/screenshots/bookings.png)

**Calendar**

![Bookly calendar](docs/screenshots/calendar.png)

**Dashboard overview**

![Bookly dashboard](docs/screenshots/dashboard.png)
