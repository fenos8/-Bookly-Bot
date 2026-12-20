# Bookly Bot — source recovery

This repository is the destination for recovering the original project source from Emergent.

## Recovery status

- Source project: `bookly-bot--4ucb0lev`
- Source platform: Emergent
- Destination branch: `main`
- Recovery method: transfer original files in batches; do not replace them with guessed implementations.
- Secrets: do not commit API keys, bot tokens, passwords, database URLs, or other credentials. Use an `.env.example` with placeholders instead.

## Files observed in Emergent

### Backend

`backend/lib/`
- `__init__.py`
- `auth.py`
- `booking_core.py`
- `bot_engine.py`
- `dates.py`
- `db.py`
- `i18n.py`
- `notifications.py`
- `scope.py`

`backend/models/`
- `__init__.py`
- `schemas.py`

`backend/routers/`
- `__init__.py`
- `auth.py`
- `bookings.py`
- `bot.py`
- `catalog.py`
- `clients.py`
- `stats.py`

`backend/tests/`
- `__init__.py`
- `conftest.py`

Other backend files:
- `backend/pytest.ini`
- `backend/requirements.txt`
- `backend/seed.py`
- `backend/server.py`

### Frontend

Root-level frontend files:
- `frontend/.gitignore`
- `frontend/.oxlintrc.json`
- `frontend/components.json`
- `frontend/index.html`
- `frontend/package.json`
- `frontend/tsconfig.app.json`
- `frontend/tsconfig.json`
- `frontend/tsconfig.node.json`
- `frontend/vite.config.ts`
- `frontend/yarn.lock`

Directories observed:
- `frontend/public/`
- `frontend/src/`

Frontend source files confirmed from Emergent activity log:
- `frontend/src/lib/types.ts`
- `frontend/src/lib/i18n.tsx`
- `frontend/src/components/AppShell.tsx`
- `frontend/src/components/common.tsx`
- `frontend/src/components/ScheduleEditor.tsx`
- `frontend/src/components/BookingDialogs.tsx`
- `frontend/src/pages/Landing.tsx`
- `frontend/src/pages/Login.tsx`
- `frontend/src/pages/Calendar.tsx`
- `frontend/src/pages/Dashboard.tsx`
- `frontend/src/pages/Bookings.tsx`

### Tests and root-level files

- `tests/`
- `.gitignore`
- `design_guidelines.json`
- `README.md`
- `TEMPLATE.md`

## Pending inventory

The contents of `frontend/src/`, `frontend/public/`, and root `tests/` have not yet been fully enumerated. Additional frontend files may exist beyond those confirmed in the activity log.

## Transfer log

No original source files have been transferred yet. This document records filenames and directories visible in the user's Emergent screenshots and activity log; it does not contain application source code.
