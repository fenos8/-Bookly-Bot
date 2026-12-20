# Bookly Bot — source recovery

## Source and destination

- Emergent project: `bookly-bot--4ucb0lev`
- GitHub repository: `fenos8/-Bookly-Bot`
- Branch: `main`
- Recovery method: source files were copied manually from Emergent Code view.
- Secrets policy: do not commit real passwords, API keys, bot tokens, or database URLs. Use `backend/.env.example` as the template and keep `.env` local.

## Recovered source

### Backend

- `backend/server.py`
- `backend/requirements.txt`
- `backend/seed.py`
- `backend/lib/auth.py`
- `backend/lib/booking_core.py`
- `backend/lib/bot_engine.py`
- `backend/lib/dates.py`
- `backend/lib/db.py`
- `backend/lib/i18n.py`
- `backend/lib/notifications.py`
- `backend/lib/scope.py`
- `backend/models/schemas.py`
- `backend/routers/auth.py`
- `backend/routers/bookings.py`
- `backend/routers/bot.py`
- `backend/routers/catalog.py`
- `backend/routers/clients.py`
- `backend/routers/stats.py`
- `backend/tests/conftest.py`
- `backend/tests/__init__.py`
- `backend/routers/__init__.py`
- `backend/.env.example`

### Frontend

- Root/config: `frontend/package.json`, `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig*.json`, `frontend/components.json`, `frontend/.gitignore`, `frontend/.oxlintrc.json`
- App entry: `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/index.css`
- Components: `AppShell.tsx`, `BookingDialogs.tsx`, `ScheduleEditor.tsx`, `common.tsx`
- UI components: `badge.tsx`, `button.tsx`, `card.tsx`, `checkbox.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `input.tsx`, `label.tsx`, `popover.tsx`, `select.tsx`, `sheet.tsx`, `skeleton.tsx`, `sonner.tsx`, `switch.tsx`, `table.tsx`, `tabs.tsx`, `textarea.tsx`
- Libraries: `api.ts`, `format.ts`, `hooks.ts`, `i18n.tsx`, `lucide-react.tsx`, `queryClient.ts`, `recharts.tsx`, `session.ts`, `types.ts`, `utils.ts`
- Pages: `Bookings.tsx`, `Calendar.tsx`, `Dashboard.tsx`, `Home.tsx`, `Landing.tsx`, `Login.tsx`

### Tests and documentation

- `tests/package.json`
- `tests/playwright.config.ts`
- `tests/yarn.lock`
- `tests/fixtures/helpers.ts`
- `README.md`
- `TEMPLATE.md`
- `design_guidelines.json`

## Known gaps

- No `frontend/yarn.lock` is currently in the repository.
- `frontend/src/components/ui/calendar.tsx` was in the original 18-component list but is not yet present in the repository (17 of 18 UI components recovered).
- The `frontend/public/` assets seen in Emergent were not transferred; favicon references may therefore return 404.
- No Playwright specs are currently present under `tests/e2e/`; the test runner configuration and helper are present.
- Frontend pages for clients, services, staff, reports, reminders, bot management, and business settings have not been recovered. The authenticated navigation currently shows only implemented dashboard, calendar, and bookings routes.
- The current notification gateway is a simulator, not verified real Telegram delivery.
- The project has not yet been installed, built, or run locally. Runtime and database behavior remain unverified.

## Work log

1. Manually recovered the available backend, frontend, UI component, and Playwright configuration files.
2. Replaced the starter-only `App.tsx` routing with the existing landing, login, registration, dashboard, calendar, and bookings pages, and mounted `I18nProvider`.
3. Limited authenticated navigation to pages that currently exist, avoiding dead links to missing frontend sections.
4. Added `backend/.env.example` and replaced the generic starter README with Bookly Bot setup and verification notes.

Continue by installing dependencies and running frontend typecheck/build plus backend import/startup checks. Record actual command output before marking any check as passed.
