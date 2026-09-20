# System Architecture

## 1. Architecture Philosophy

The platform should use a modular architecture with clear boundaries.

The initial implementation should avoid unnecessary microservices.

Prefer a modular monolith with asynchronous workers where practical.

---

# 2. High-Level Architecture

Frontend
    ↓
API Gateway / Reverse Proxy
    ↓
FastAPI Backend
    ↓
┌───────────────┬────────────────┬──────────────────┐
│ PostgreSQL    │ Redis          │ Object Storage   │
└───────────────┴────────────────┴──────────────────┘
                      ↓
                 Celery Workers
                      ↓
        ┌─────────────┴─────────────┐
        │                           │
 Image Processing              AI Workers
        │                           │
        └─────────────┬─────────────┘
                      ↓
               Generated Assets

---

# 3. Frontend

Technology:

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Zustand
- React Hook Form
- Zod
- Axios
- Lucide React
- Framer Motion

The frontend is responsible for:

- presentation
- interaction
- client-side state
- optimistic UX where appropriate
- editor rendering
- 3D rendering
- API communication

The frontend must not be the authority for:

- pricing
- permissions
- production state
- order validity
- security decisions

---

# 4. Backend

Technology:

- Python
- FastAPI
- PostgreSQL
- Redis
- Celery

Backend responsibilities:

- authentication
- authorization
- business logic
- product management
- customization validation
- pricing
- orders
- payments integration
- AI job orchestration
- asset metadata
- production workflows

---

# 5. Object Storage

Large binary assets should not normally pass repeatedly through the application server.

Use object storage for:

- original uploads
- processed images
- AI outputs
- design exports
- print-ready files
- mockups
- product assets
- 3D models

Prefer signed upload/download mechanisms where appropriate.

---

# 6. Background Processing

Long-running operations should be asynchronous.

Examples:

- AI generation
- image processing
- upscaling
- background removal
- print file generation
- mockup generation
- bulk personalization

General flow:

Client
→ API
→ Job Created
→ Queue
→ Worker
→ Storage
→ Database
→ Client Status Update

---

# 7. AI Architecture

AI must be abstracted from business logic.

The application should not depend directly on a single AI model.

Use:

AI Task
→ AI Orchestrator
→ Model Selection
→ Provider/Model Adapter
→ Generation
→ Validation
→ Storage

Potential model categories:

- text-to-image
- image-to-image
- inpainting
- outpainting
- upscaling
- segmentation
- background removal
- image analysis
- moderation

---

# 8. Customization Architecture

The application owns the canonical design representation.

The rendering engine does not own the database representation.

Canonical Design
→ 2D Renderer
→ 3D Renderer
→ Mockup Renderer
→ Production Renderer

This allows different rendering technologies to coexist.

---

# 9. Database

PostgreSQL is the primary relational database.

Use relational tables for stable domain entities.

Use JSONB for flexible structured information where appropriate.

Do not use JSONB as an excuse to avoid proper relational modeling.

---

# 10. Security Boundary

Frontend input is untrusted.

Backend validates:

- authentication
- authorization
- pricing
- product configuration
- design configuration
- uploaded assets
- AI parameters
- order data

---

# 11. Deployment

Initial development:

Docker Compose

Expected services:

- frontend
- backend
- worker
- postgres
- redis
- nginx

Future scaling may separate AI workers and other workloads.

Do not introduce Kubernetes or unnecessary distributed infrastructure before it is justified.

---

# 12. Architectural Evolution

When architecture changes:

1. Explain why.
2. Document the decision.
3. Update DECISIONS.md.
4. Update this document.
5. Update affected rules.
6. Implement incrementally.

Never silently replace a major subsystem.