# Bookly Bot

Bookly Bot is an appointment-booking project with a React admin interface and a FastAPI backend. The intended product combines a Telegram booking bot with a web dashboard for businesses. The current recovered source is an incomplete development version, not a production-ready service.

## Current implementation

Available frontend routes:
- `/` — landing page
- `/login` — sign in
- `/register` — create a business workspace
- `/app` — dashboard
- `/app/calendar` — day/week calendar
- `/app/bookings` — booking list and booking dialogs

The frontend currently exposes only the dashboard, calendar, and bookings in the authenticated navigation. Other admin sections (clients, services, staff, reports, reminders, bot settings) are not yet connected to frontend pages.

Backend modules include authentication, business catalog, clients, bookings, statistics, a Telegram conversation simulator, and scheduled notification handling. The notification gateway is currently a simulator; a real Telegram Bot API integration has not been verified.

## Stack

- Frontend: React 19, TypeScript, Vite 8, React Router, TanStack Query, Tailwind CSS 4.
- Backend: Python, FastAPI, Pydantic 2, Motor/PyMongo, MongoDB.
- End-to-end test tooling: Playwright configuration is present. A complete test suite has not yet been recovered or verified.

## Requirements

- Node.js version supported by Vite 8.
- npm (or Yarn, if you provide a matching lockfile).
- Python 3.11+.
- A reachable MongoDB instance.

## Local setup (Windows PowerShell)

### 1. Configure MongoDB and backend

From the repository root:

```powershell
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env` and set `MONGO_URL`, `DB_NAME`, `CORS_ORIGINS`, and `APP_TZ` for your environment. Do not commit `.env`.

Then:

```powershell
py -3.11 -m venv backend/.venv
.\backend\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r backend/requirements.txt
```

Start the API from the backend directory:

```powershell
Set-Location backend
uvicorn server:app --host 127.0.0.1 --port 8001 --reload
```

The API is mounted under `/api`. A basic root endpoint is available at `http://127.0.0.1:8001/api/`.

### 2. Start the frontend

Open a second PowerShell window:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Vite proxies relative `/api/*` requests to `http://localhost:8001`.

### 3. Optional demo data

The seed script requires `BOOKLY_DEMO_PASSWORD` in `backend/.env`. Set a local demo password before running it. Then, from the backend directory:

```powershell
python seed.py
```

Do not use the demo password for a real account or production environment.

## Configuration and security notes

- Session authentication uses an HTTP-only cookie. Passwords are stored as bcrypt hashes; session tokens are stored as SHA-256 digests.
- Every business workspace is scoped by its business ID in backend routes. This still needs a full security review and tests before production use.
- Keep database URLs, passwords, bot tokens, and other credentials out of Git. Only `backend/.env.example` belongs in the repository.
- `CORS_ORIGINS` should contain only trusted frontend origins.
- The bot UI/backend currently includes a simulator. Do not advertise real Telegram message delivery until the Telegram Bot API integration is implemented and tested.

## Verification status

The source has been recovered into GitHub and the first routing correction has been committed. No local install, frontend build, backend startup, database integration test, or end-to-end test has been run in this environment yet. Treat all runtime behavior as unverified until those checks pass.

Repository recovery notes: see [RECOVERY.md](RECOVERY.md).
