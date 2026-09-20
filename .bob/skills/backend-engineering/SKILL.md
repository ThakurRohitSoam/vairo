---
name: backend-engineering
description: Build and maintain the FastAPI backend, services, APIs, database integration, background jobs, storage and business logic.
---

# Backend Engineering Skill

Before modifying backend code:

1. Read ARCHITECTURE.md.
2. Read DATA_MODEL.md.
3. Read relevant rules.
4. Inspect existing implementation.
5. Identify existing services and repositories.
6. Reuse existing abstractions.

---

# API Development

For a new endpoint consider:

- authentication
- authorization
- request schema
- response schema
- validation
- service logic
- database interaction
- error handling
- tests

---

# Business Logic

Keep business logic out of route handlers where practical.

Prefer clear service/domain boundaries.

---

# Database

Use existing models and migrations.

Do not create duplicate representations of the same business entity without justification.

---

# Background Jobs

Use asynchronous jobs for expensive operations.

Track:

- job ID
- status
- inputs
- outputs
- errors
- timestamps

---

# File Storage

Large assets should use object storage rather than unnecessary database blobs.

---

# Security

Treat all client input as untrusted.

Never trust client-provided pricing or authorization information.

---

# Completion

Do not consider a backend feature complete until the relevant API,
business logic, validation and tests have been addressed.