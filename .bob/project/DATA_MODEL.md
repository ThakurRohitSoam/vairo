# Data Model

## Core Domains

The database should be organized around these domains.

---

# Identity

## users

Stores customer/admin/production user information.

Important concepts:

- identity
- role
- profile
- account status

## addresses

Stores customer addresses.

---

# Catalog

## categories

Product categories.

## products

Base product definitions.

## product_variants

Specific combinations such as:

- color
- size
- material
- SKU
- pricing
- availability

## product_templates

Reusable design templates.

## printable_areas

Defines where artwork can be placed.

Examples:

- front
- back
- sleeve
- chest
- side

Printable areas should contain enough metadata to support:

- dimensions
- coordinates
- masks
- safe areas
- supported operations
- preview mapping
- production mapping

---

# Design

## designs

Customer-owned designs.

Possible data:

- user
- name
- status
- canonical design JSON
- version
- timestamps

## design_assets

References uploaded/generated assets.

## design_layers

Normalized representation of individual design layers.

Possible properties:

- id
- design_id
- type
- asset_id
- surface
- x
- y
- width
- height
- rotation
- scale
- opacity
- z_index
- visibility
- lock state
- metadata

---

# Commerce

## carts

Customer cart.

## cart_items

Product + variant + design + quantity.

## orders

Customer order.

## order_items

Purchased products.

Each order item should preserve an immutable:

design_snapshot

The snapshot represents exactly what the customer purchased.

---

# Payments

## payments

Payment transaction records.

---

# Shipping

## shipments

Shipment and tracking information.

---

# Production

## production_jobs

Tracks production processing.

## production_files

Stores references to generated print assets.

---

# AI

## ai_jobs

Tracks AI operations.

Possible properties:

- user
- task
- model
- status
- progress
- input assets
- output assets
- parameters
- error
- timestamps
- usage metadata

---

# Important Relationships

User
→ Designs

Design
→ Assets

Design
→ Layers

Product
→ Variants

Product
→ Printable Areas

Cart
→ Cart Items

Cart Item
→ Product Variant
→ Design

Order
→ Order Items

Order Item
→ Immutable Design Snapshot

AI Job
→ Input Assets
→ Output Assets

Production Job
→ Order Item
→ Production Files

---

# Historical Integrity

Never rely on mutable product/design records to reconstruct historical orders.

Order data must remain reproducible even if:

- product changes
- price changes
- printable area changes
- design changes
- AI output metadata changes