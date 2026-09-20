# Backend Rules

## Technology

Use:

- Python
- FastAPI
- PostgreSQL
- Redis
- Celery

---

## API

APIs should be:

- predictable
- validated
- versioned where appropriate
- documented
- authenticated where required

---

## Validation

Never trust frontend input.

Validate:

- request body
- query parameters
- uploaded files
- IDs
- product configuration
- design configuration
- pricing inputs

---

## Business Logic

Business logic should not be implemented directly inside route handlers.

Prefer:

Router
→ Service
→ Repository/Domain
→ Database

where appropriate.

---

## Pricing

Final pricing must be calculated server-side.

---

## Authentication

Authentication and authorization must be enforced server-side.

Never rely only on frontend route protection.

---

## Errors

Use consistent API error responses.

Do not expose internal stack traces to customers.

---

## Background Jobs

Use Celery for expensive operations.

Examples:

- AI generation
- image processing
- upscaling
- print generation
- bulk personalization

---

## Database

Use migrations for schema changes.

Never manually modify production schema without a migration strategy.

---

## Files

Large files should use object storage.

Do not unnecessarily store binary files directly in PostgreSQL.