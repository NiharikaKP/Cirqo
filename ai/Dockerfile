FROM python:3.11-slim

WORKDIR /app

# Copied first so Docker re-installs packages only when requirements.txt changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY main.py .

# Run as a normal user instead of root.
RUN useradd --create-home appuser
USER appuser

# Render sets PORT. "exec" lets uvicorn receive stop signals directly.
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
