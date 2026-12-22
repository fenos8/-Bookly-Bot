# Bookly — Full-Stack Portfolio Case Study

## Overview

Bookly is a portfolio demo of an appointment-management workspace for small service businesses. It brings the main day-to-day workflow into one interface: review business activity, organize appointments by specialist, and manage bookings.

**Project type:** Full-stack web application  
**Role:** Full-stack developer  
**Status:** Portfolio demo; not a production booking service

## The problem

Small service teams need a clear way to keep track of appointments, clients, staff availability, and business activity. Bookly explores how those workflows can fit into a focused workspace instead of being scattered across separate screens.

## The solution

Bookly provides:

- A public landing page that explains the product.
- A dashboard with booking and business summaries.
- A day / week calendar for viewing appointments by specialist.
- A bookings area for finding and managing appointments.
- Russian and English interface support.
- Demo workspaces that make the application easy to explore locally.

## Main walkthrough

1. **Discover the product** — start on the landing page and review the intended audience.
2. **Enter a demo workspace** — use one of the allowlisted local demo accounts.
3. **Review the dashboard** — inspect the business overview and booking summaries.
4. **Explore the calendar** — switch between day and week views and see appointments organized by specialist.
5. **Manage a booking** — open an existing booking or create one from the bookings workflow.

## Architecture

The frontend is a React and TypeScript application. It sends HTTP requests to a FastAPI backend. The backend validates input with Pydantic, checks the authenticated session and workspace scope, and persists workspace data in MongoDB.

```mermaid
flowchart LR
    Browser --> React[React + TypeScript]
    React -->|HTTP / JSON| API[FastAPI]
    API --> Validation[Pydantic]
    API --> Auth[Session and workspace checks]
    Validation --> Mongo[(MongoDB)]
    Auth --> Mongo
    Mongo --> API
    API --> React
```

## Technology

| Area | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8 |
| UI and data | Tailwind CSS 4, TanStack Query, Recharts, Motion |
| Backend | Python, FastAPI, Pydantic 2 |
| Persistence | MongoDB, Motor / PyMongo |
| Quality tools | TypeScript, Oxlint, pytest, GitHub Actions |

## Engineering focus

- **Typed frontend-to-API flow:** TypeScript models and API helpers connect the interface to backend endpoints.
- **Session authentication:** the backend uses HTTP-only cookies for authenticated sessions.
- **Workspace scoping:** business records are accessed in the context of the authenticated workspace.
- **Domain workflow:** services, staff, clients, availability, and bookings are represented in backend logic, with explicit allowed transitions between booking states.
- **Continuous checks:** GitHub Actions runs frontend typecheck, production build, lint, backend domain tests, and Python syntax compilation on the portfolio branch.
- **Reusable interface:** shared components and a consistent responsive layout support the main application screens.
- **Honest demo boundaries:** the project distinguishes implemented local workflows from integrations that are simulated or out of scope.

## Verification

The development checks completed for the current portfolio branch include:

- Frontend TypeScript typecheck.
- Frontend production build.
- Oxlint run with **0 errors** and 6 non-blocking Fast Refresh warnings.
- Local FastAPI startup and API root response.
- Local MongoDB connectivity.
- Manual checks of registration, login, authenticated profile retrieval, and service CRUD against an isolated local demo database.

The repository includes database-free backend unit tests for booking status transitions. The CI workflow runs these alongside frontend typecheck, build, and lint. There is not yet a full browser-driven end-to-end suite, so the automated coverage is intentionally described as focused domain coverage rather than comprehensive product testing.

## Scope and limitations

Bookly is a demonstration project, not a live service for real customer bookings.

- Telegram conversation and reminder delivery are simulated.
- Real payment processing is not included.
- Production deployment, monitoring, and operational hardening are outside the current portfolio scope.
- Booking collision protection uses an in-process lock; multi-worker distributed locking is not implemented.

## Screenshots

These screenshots show the actual application UI captured from the local running build.

### Landing page

![Bookly landing page](screenshots/landing.png)

### Bookings

![Bookly bookings](screenshots/bookings.png)

### Calendar

![Bookly calendar](screenshots/calendar.png)

### Dashboard overview

![Bookly dashboard](screenshots/dashboard.png)
