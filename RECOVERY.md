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

## Pending inventory

The rest of the backend tree, frontend tree, root-level files, dependency manifests, tests, and configuration files still need to be inventoried from Emergent.

## Transfer log

No source files have been transferred yet. This document records only the file names visible in the user's screenshot.
