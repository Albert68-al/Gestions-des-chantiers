from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from .database import create_db_and_tables
from .routers import auth, chantiers, tasks, uploads, reports, materiels, depenses, profile, dashboard

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup
    create_db_and_tables()
    yield

app = FastAPI(
    title="Gestion de Chantiers API",
    description="API professionnelle pour la gestion de chantiers de construction",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Configuration
origins = [
    "http://localhost:5173",  # Vite default port
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.staticfiles import StaticFiles
import os

# Create uploads directory if not exists
os.makedirs("uploads", exist_ok=True)

# Mount static files
app.mount("/static", StaticFiles(directory="uploads"), name="static")

app.include_router(auth.router)
app.include_router(chantiers.router)
app.include_router(tasks.router)
app.include_router(uploads.router)
app.include_router(reports.router)
app.include_router(materiels.router)
app.include_router(depenses.router)
app.include_router(profile.router)
app.include_router(dashboard.router)

@app.get("/")
def read_root():
    return {"message": "Bienvenue sur l'API Gestion de Chantiers"}
