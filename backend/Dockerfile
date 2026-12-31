FROM python:3.12-slim AS base

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8000

WORKDIR /app

# Install system runtime & build dependencies for psycopg2 and Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    libjpeg62-turbo-dev \
    zlib1g-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements/ /app/requirements/

# ------------------------------------------------------------------------------
# Development stage (hot reload via Daphne/runserver + pytest tooling)
# ------------------------------------------------------------------------------
FROM base AS dev

RUN pip install -r requirements/dev.txt

COPY . /app/

EXPOSE 8000

CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "config.asgi:application"]

# ------------------------------------------------------------------------------
# Production stage (minimal prod deps, non-root runtime user)
# ------------------------------------------------------------------------------
FROM base AS prod

RUN pip install -r requirements/prod.txt

RUN groupadd --system vairo && useradd --system --gid vairo --create-home vairo

COPY --chown=vairo:vairo . /app/

RUN mkdir -p /app/staticfiles /app/media && chown -R vairo:vairo /app/staticfiles /app/media

USER vairo

EXPOSE 8000

CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "config.asgi:application"]
