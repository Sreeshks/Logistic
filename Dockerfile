FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Uploaded files go here; mount a persistent volume at this path in Dokploy.
RUN mkdir -p /app/uploads

EXPOSE 8000

# Run migrations, seed initial data (idempotent), then start the API. PORT defaults to 8000 and can be overridden.
CMD ["sh", "-c", "python -m alembic upgrade head && python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
