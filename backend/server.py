import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
from lib.db import client, db, ensure_indexes
from lib.notifications import reminder_worker
from routers import auth, bookings, bot, catalog, clients, stats


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.index_task = asyncio.create_task(ensure_indexes())  # background: a big index build must not block boot
    app.state.reminders = asyncio.create_task(reminder_worker())  # delivers due confirmations / 24h / 2h reminders
    yield
    for t in (app.state.index_task, app.state.reminders):
        t.cancel()
        with suppress(asyncio.CancelledError):
            await t
    client.close()


app = FastAPI(lifespan=lifespan, title="Bookly Bot API")

api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"message": "Bookly Bot API"}


for r in (auth.router, catalog.router, clients.router, bookings.router, stats.router, bot.router):
    api_router.include_router(r)

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
