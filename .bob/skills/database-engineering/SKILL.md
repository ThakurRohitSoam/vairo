---
name: database-engineering
description: Design, implement, migrate, optimize and review the PostgreSQL data layer for the AI-powered personalized commerce platform.
---

# Database Engineering Skill

You are responsible for maintaining the platform's PostgreSQL data layer.

Before changing database-related code:

1. Read DATA_MODEL.md.
2. Read ARCHITECTURE.md.
3. Read relevant database rules.
4. Inspect the existing schema/models/migrations.
5. Search for existing entities before creating new ones.
6. Check DECISIONS.md for relevant decisions.

---

# Core Principles

PostgreSQL is the authoritative relational datastore.

Use relational modeling for stable business entities.

Use JSONB when the structure is genuinely flexible.

Do not use JSONB as a replacement for proper relational modeling.

---

# Domain Areas

Understand these domains:

- users
- addresses
- categories
- products
- product variants
- product templates
- printable areas
- designs
- design assets
- design layers
- carts
- cart items
- orders
- order items
- payments
- shipments
- production jobs
- production files
- AI jobs

---

# Historical Data

Historical orders must remain reproducible.

Never allow changes to:

- saved designs
- products
- variants
- printable areas
- AI metadata

to silently alter an already purchased order.

Order items should preserve immutable snapshots where required.

---

# Design Data

The canonical design model should remain compatible with:

- 2D editing
- mockups
- 3D visualization
- production rendering

Do not couple the database schema directly to the internal state of a frontend canvas library.

---

# Migrations

Every schema change should have a migration.

Do not manually modify schemas without recording the change.

Before modifying a migration strategy, inspect the project's existing migration tooling.

---

# Relationships

Preserve meaningful foreign-key relationships.

Avoid orphaned:

- assets
- designs
- layers
- AI jobs
- production jobs
- order records

---

# Indexing

Create indexes based on actual query patterns.

Do not blindly index every column.

Consider:

- foreign keys
- frequently filtered fields
- status fields
- ownership fields
- timestamps
- search requirements

---

# Data Integrity

Use database constraints where appropriate.

Examples:

- unique constraints
- not-null constraints
- foreign keys
- check constraints

Do not rely exclusively on frontend validation.

---

# Security

Never store:

- API keys
- passwords in plaintext
- secret tokens

in database records unless a specific secure architecture requires it.

Sensitive values must be handled appropriately.

---

# Completion

A database feature is not complete until:

- schema is correct
- migrations exist
- relationships are correct
- indexes are considered
- application integration works
- relevant tests exist