# Vairo Docker Setup Guide

Single-stack Docker configuration for local development (`docker-compose.yml`) and production (`docker-compose.prod.yml`). `/express-backend` is intentionally excluded from Docker.

Fixed stack names prevent duplicate containers, networks, or volumes on rebuilds:
- **Compose project**: `vairo`
- **Network**: `vairo_network`
- **Images**: `vairo-backend:dev|prod`, `vairo-frontend:dev|prod`
- **Named volumes**: `vairo_postgres_data`, `vairo_redis_data`, `vairo_minio_data`, `vairo_backend_static`, `vairo_backend_media`

---

## 1. First-Time Environment Setup

Copy the shared and per-service `.env.example` files into real `.env` files (already ignored by `.gitignore`):

**macOS / Linux / Git Bash:**
```bash
cp .env.example .env
for f in env/*.env.example; do cp "$f" "${f%.example}"; done
```

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
Get-ChildItem env\*.env.example | ForEach-Object { Copy-Item $_.FullName ($_.FullName -replace '\.example$','') }
```

Edit the values once and keep them consistent across rebuilds:
- `env/postgres.env` `POSTGRES_PASSWORD` must match the password in `DATABASE_URL` inside `env/backend.env` and `env/worker.env`.
- `env/minio.env` `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` (min 8 chars) must match `STORAGE_ACCESS_KEY` / `STORAGE_SECRET_KEY` inside `env/backend.env` and `env/worker.env`.
- Generate a random `DJANGO_SECRET_KEY` with:
  ```bash
  python3 -c "import secrets; print(secrets.token_urlsafe(50))"
  ```

---

## 2. Local Development Commands

### Start everything (first build + automatic migrations + MinIO bucket)
```bash
docker compose up --build -d
```

### Start with automatic live sync (Docker Compose Watch)
Syncs `backend/` and `frontend/src/` live into running containers, restarts Celery on backend edits, and rebuilds images only when `requirements/`, `package.json`, or `Dockerfile`s change:
```bash
docker compose watch
```
*(Or combined in one terminal: `docker compose up --build --watch`)*

### Local URLs once healthy
- **Gateway (all services under one origin)**: `http://localhost`
- **Frontend (Vite dev server)**: `http://localhost:3000`
- **Django API**: `http://localhost:8000/api/v1/health/`
- **Django Admin**: `http://localhost:8000/admin/`
- **MinIO Console**: `http://localhost:9001`
- **Mailpit OTP Inbox**: `http://localhost:8025`

### Check service health & startup status
```bash
docker compose ps
```

### View logs
```bash
docker compose logs -f                 # all services
docker compose logs -f backend worker  # specific services
docker compose logs --tail=100 nginx   # recent lines
```

### Stop & rebuild
```bash
docker compose down                    # stop containers (keeps ALL data volumes)
docker compose up --build -d           # rebuild changed layers & restart
docker compose build --no-cache        # full clean rebuild (keeps data volumes)
```

### Django management tasks & tests
```bash
docker compose exec backend python manage.py check
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py seed_catalog
docker compose exec backend python manage.py createsuperuser
docker compose exec backend pytest
```

*(Optional)* Add a `.glb` model folder later by creating `frontend/public/models/` and adding a watch entry in `docker-compose.yml`.

---

## 3. Production Setup

`docker-compose.prod.yml` runs multi-stage production builds with:
- No dev servers (`daphne` ASGI for Django, Nginx static SPA for frontend)
- `DEBUG=False` and fail-fast check requiring a strong `DJANGO_SECRET_KEY`
- No source code mounts and no Watch mode
- Automatic `migrate` + `collectstatic` before services boot

1. Copy and fill `env/production.env.example` → `env/production.env` with managed cloud DB, Redis, S3/R2, and SMTP credentials.
2. Start production stack:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
3. *(Optional)* If self-hosting Postgres/Redis/MinIO instead of managed cloud services:
   ```bash
   docker compose -f docker-compose.prod.yml --profile local-infra up -d --build
   ```
4. Stop production stack:
   ```bash
   docker compose -f docker-compose.prod.yml down
   ```

---

## 4. Switching to Cloud Services (Env Vars Only)

No code changes are required to replace local services:
- **Database** (`DATABASE_URL`): point to Cloud SQL / RDS / Neon / Supabase Postgres URL.
- **Cache, Celery & WebSockets** (`REDIS_URL`, `CACHE_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`): point to managed Redis (`rediss://...`).
- **Storage** (`STORAGE_*`): leave `STORAGE_ENDPOINT` empty for native AWS S3 (or set endpoint for Cloudflare R2 / GCS S3 interop), and set `STORAGE_VERIFY_SSL=True`, `STORAGE_ADDRESSING_STYLE=auto`.
- **Email** (`EMAIL_*`): set `EMAIL_HOST`, `EMAIL_PORT=587`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, and `EMAIL_USE_TLS=True` for SES, Resend, SendGrid, or Postmark.

---

## 5. Backups & Restore

### PostgreSQL backup & restore
```bash
# Backup (loads DB user/name from the running container env)
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup_vairo_$(date +%Y%m%d).sql

# Restore
cat backup_vairo_YYYYMMDD.sql | docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

### MinIO data volume backup
```bash
docker run --rm \
  -v vairo_minio_data:/data:ro \
  -v "$(pwd)":/backup \
  alpine tar czf /backup/backup_minio_$(date +%Y%m%d).tar.gz -C /data .
```

### Django media fallback volume backup
```bash
docker run --rm \
  -v vairo_backend_media:/data:ro \
  -v "$(pwd)":/backup \
  alpine tar czf /backup/backup_media_$(date +%Y%m%d).tar.gz -C /data .
```

---

## 6. Clean Up Unused Images & Cache (Safe — Keeps Data Volumes)

```bash
docker image prune -f         # remove dangling untagged images
docker builder prune -f       # remove old build cache
docker system df              # inspect disk usage
```

> Avoid `docker compose down -v` or `docker system prune --volumes` unless you intentionally want to wipe your database and stored files.

---

## 7. Verification Note
Docker, `pip`, and Django are not installed in the AI Studio build sandbox where these files were generated. Live `docker compose up --build`, migrations, health checks, Compose Watch syncing, and Nginx routing must be verified on your machine with Docker Desktop / Docker Engine installed.
