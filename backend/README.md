# Vairo AI — Backend Service

Django modular monolith backend service for **Vairo AI** (AI-powered customizable-products platform).

---

## Technical Architecture

- **Framework**: Django 5+ / Django REST Framework
- **Architecture**: Modular Monolith (`backend/apps/`)
- **Database**: PostgreSQL (via `dj-database-url`, SQLite fallback for development)
- **Authentication**: DRF Token Authentication & Session Authentication with CSRF protection
- **Primary Keys**: UUID (`uuid.uuid4`) across domain models
- **Async Queue Ready**: Redis & Celery integration ready
- **Containerization**: Docker & Docker Compose ready

---

## Project Layout

```text
backend/
├── manage.py                   # Django CLI runner
├── config/                     # Settings package
│   ├── settings/
│   │   ├── base.py             # Base settings
│   │   ├── development.py      # Development settings
│   │   ├── testing.py          # Fast in-memory testing settings
│   │   └── production.py       # Production security settings
│   ├── urls.py                 # Core routing & API v1 URLs
│   ├── wsgi.py                 # WSGI entrypoint
│   └── asgi.py                 # ASGI entrypoint
├── apps/                       # Domain applications
│   ├── accounts/               # Custom User, UserProfile, Address, Auth API
│   ├── catalog/                # Category, Product, ProductImage, ProductVariant
│   └── templates_engine/       # ProductTemplate, PrintableArea
├── common/                     # Base models, custom exception handlers, permissions
├── tests/                      # Automated test suite (Phases 00-05)
├── requirements/               # Python requirements files (base, dev, prod)
├── .env.example                # Environment variables template
├── Dockerfile                  # Production container definition
└── README.md
```

---

## Installation & Environment Setup

### 1. Requirements & Virtual Environment
Using `uv` (recommended) or standard `pip`:

```bash
cd backend
uv venv
source .venv/bin/activate
uv add django djangorestframework django-cors-headers python-dotenv psycopg2-binary dj-database-url
```

### 2. Environment Configuration
Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Key environment variables:
- `DJANGO_SECRET_KEY`: Django secret key
- `DJANGO_DEBUG`: True for development
- `DATABASE_URL`: `postgresql://vairo_user:vairo_password@localhost:5432/vairo` (or `sqlite:///db.sqlite3`)
- `CORS_ALLOWED_ORIGINS`: Allowed frontend origins (e.g. `http://localhost:3000`)

---

## Database & Migrations

Run database migrations:

```bash
uv run python manage.py migrate --settings=config.settings.development
```

Seed development catalog, variants, and printable area templates:

```bash
uv run python manage.py seed_catalog --settings=config.settings.development
```

Create an admin superuser:

```bash
uv run python manage.py createsuperuser --settings=config.settings.development
```

---

## Running the Server

Start Django development server at `http://localhost:8000`:

```bash
uv run python manage.py runserver 0.0.0.0:8000 --settings=config.settings.development
```

---

## Running Tests

Execute the automated test suite covering Phases 00 through 05:

```bash
uv run python manage.py test tests --settings=config.settings.testing
```

---

## Implemented API Endpoints (Phases 00 – 05)

### Health Check
- `GET /api/v1/health/` — System health check (No Auth required)

### Authentication & Users (`apps/accounts`)
- `POST /api/v1/auth/register/` — Register new user account
- `POST /api/v1/auth/login/` — Authenticate user and receive Token
- `POST /api/v1/auth/logout/` — Revoke user auth token
- `GET /api/v1/auth/me/` — Retrieve authenticated user info
- `GET /api/v1/users/profile/` — Retrieve user profile
- `PATCH /api/v1/users/profile/` — Update user profile
- `GET /api/v1/users/addresses/` — List authenticated user's addresses
- `POST /api/v1/users/addresses/` — Add new user address
- `PATCH /api/v1/users/addresses/{id}/` — Update address (Owner isolated)
- `DELETE /api/v1/users/addresses/{id}/` — Delete address (Owner isolated)

### Product Catalog (`apps/catalog`)
- `GET /api/v1/categories/` — List active categories
- `GET /api/v1/categories/{slug}/` — Retrieve category details
- `GET /api/v1/products/` — List/search active products (`?category=`, `?search=`, pagination)
- `GET /api/v1/products/{slug}/` — Retrieve product details with images & variants

### Product Templates & Printable Areas (`apps/templates_engine`)
- `GET /api/v1/templates/` — List product templates with printable areas
- `GET /api/v1/templates/{id}/` — Retrieve template details
- `GET /api/v1/printable-areas/` — List printable surface configurations
- `GET /api/v1/printable-areas/{id}/` — Retrieve printable area details

---

## Completed Phases & Roadmap Status

- [x] **Phase 00 — Backend Foundation**
- [x] **Phase 01 — Configuration & Environment**
- [x] **Phase 02 — Database Foundation**
- [x] **Phase 03 — Accounts & Authentication**
- [x] **Phase 04 — Product Catalog**
- [x] **Phase 05 — Product Templates & Printable Areas**
- [ ] **Phase 06 — Asset Management** (Next Phase)
