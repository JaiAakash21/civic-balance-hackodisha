from fastapi import FastAPI


app = FastAPI(
    title="CIVIC-BALANCE API",
    description="Municipal Flood Budget Simulator Backend",
    version="1.0.0",
)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "CIVIC-BALANCE API",
    }