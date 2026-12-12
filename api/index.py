"""ASGI entry point for Vercel. The static export is served by the CDN."""

from backend.api.main import app

__all__ = ["app"]
