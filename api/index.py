import os
import sys

# Ensure project root is in sys.path so app modules can be imported
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app

# Export app for Vercel Python Serverless
# When Vercel receives requests, it routes them to this WSGI/ASGI app instance
