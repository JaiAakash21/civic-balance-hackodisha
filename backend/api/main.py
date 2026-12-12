from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import router


app = FastAPI(
    title="CIVIC-BALANCE API",
    description=(
    "Municipal Flood Budget Simulator Backend. "
    "Dynamic request-based and need-based allocation."
),
    version="1.0.0",
)


# Local frontend origins

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# Register API routes

app.include_router(router)


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to CIVIC-BALANCE API",
        "documentation": "/docs",
        "health": "/api/health",
        "mode": "engine",
    }