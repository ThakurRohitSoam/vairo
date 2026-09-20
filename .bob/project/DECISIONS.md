# Architecture Decision Record

## ADR-001: Canonical Design Model

Decision:
The application owns the canonical design representation.

Reason:
The same design must support 2D editing, 3D visualization,
preview generation and production output.

Do not:
Store Fabric.js/Konva internal state as the permanent database contract.

---

## ADR-002: Coordinates

Decision:
Use normalized coordinates where practical.

Example:

x: 0.25
y: 0.35
width: 0.40
height: 0.20

Reason:
Allows designs to be mapped across different resolutions,
preview sizes and rendering systems.

---

## ADR-003: Order Design Snapshot

Decision:
Every order item stores an immutable design snapshot.

Reason:
Historical orders must never change when the customer edits
their saved design later.

---

## ADR-004: AI Jobs

Decision:
Long-running AI operations use asynchronous jobs.

Flow:

API → Redis → Celery → AI Worker → Storage → DB → Client

---

## ADR-005: Pricing

Decision:
Pricing is calculated server-side.

The frontend may display estimates but cannot determine
the authoritative final price.

---

## ADR-006: Modular Monolith First

Decision:

The initial backend should use a modular monolith rather than multiple microservices.

Reason:

The project is an internship/portfolio project and early-stage platform.

A modular architecture provides separation without unnecessary operational complexity.

Future services may be separated when scale or workload requires it.

---

## ADR-007: AI Provider Abstraction

Decision:

Application business logic must not depend directly on a single AI provider or model.

Reason:

The platform may use different models for:

- generation
- editing
- upscaling
- segmentation
- analysis

The model layer should remain replaceable.

---

## ADR-008: Asset Storage

Decision:

Large binary assets should be stored outside PostgreSQL using object storage.

Reason:

Images, generated artwork, mockups, 3D models and production files can become large.

PostgreSQL should primarily store metadata and references.

---

## ADR-009: Vertical Feature Development

Decision:

Features should preferably be developed as complete vertical slices.

Example:

Product
→ Customize
→ Upload
→ Save
→ Validate
→ Cart
→ Order

Reason:

Avoid disconnected UI-only implementations.

---

## ADR-010: Product Configuration Over Hardcoding

Decision:

Product-specific behavior should be configuration-driven where practical.

Reason:

The platform must support many product types.

Printable areas, dimensions, variants and visualization capabilities should not be hard-coded into the editor.