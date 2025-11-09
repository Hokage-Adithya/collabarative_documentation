from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import socketio
from .config import settings
from .database import engine, Base
from .auth.routes import router as auth_router
from .documents.routes import router as documents_router
from .ai.routes import router as ai_router
from .websocket.events import sio

# Create database tables
Base.metadata.create_all(bind=engine)

# Create FastAPI app
app = FastAPI(
    title="Real-Time Collaboration Platform",
    description="Google Docs-like collaborative document editor",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router, prefix="/api/auth", tags=["authentication"])
app.include_router(documents_router, prefix="/api/documents", tags=["documents"])
app.include_router(ai_router, prefix="/api/ai", tags=["ai-assistant"])

# Mount Socket.IO
socket_app = socketio.ASGIApp(sio, app)

@app.get("/")
async def root():
    return {"message": "Real-Time Collaboration Platform API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
