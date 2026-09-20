# Customization Engine Specification

## Core Principle

The customization engine is one of the primary subsystems of the platform.

It must be reusable across product categories.

---

# Canonical Design Model

The application owns the canonical design model.

Rendering libraries are implementation details.

Do not store internal Fabric.js/Konva state as the permanent domain model.

---

# Layer Model

A layer may contain:

- id
- type
- assetId
- surface
- x
- y
- width
- height
- rotation
- scaleX
- scaleY
- opacity
- zIndex
- visible
- locked
- metadata

Supported types:

- image
- text
- SVG
- shape
- AI-generated artwork

The model must remain extensible.

---

# Coordinates

Prefer normalized coordinates where practical.

Example:

x = 0.25
y = 0.30
width = 0.40
height = 0.20

Normalized coordinates make designs easier to map across:

- screen resolutions
- print resolutions
- mockups
- 3D surfaces

---

# Product Surfaces

A product may define multiple printable areas.

Example:

T-shirt:

front
back
left sleeve
right sleeve

Each printable area should define its own constraints.

---

# Editor Operations

The editor should support:

- add
- move
- resize
- rotate
- delete
- duplicate
- reorder
- lock
- hide
- edit
- undo
- redo

---

# Validation

Validate:

- printable boundary
- safe area
- minimum resolution
- supported formats
- transformations
- clipping
- print quality

---

# Persistence

Designs should support:

- autosave
- manual save
- versions
- duplication
- restoration

---

# Rendering

The canonical model should drive:

Canonical Design
→ 2D Preview

Canonical Design
→ 3D Preview

Canonical Design
→ Mockup

Canonical Design
→ Production File

---

# Product Independence

Do not hard-code the editor around T-shirts.

The same engine should eventually support:

- hoodies
- bags
- caps
- mugs
- shoes
- phone cases
- future products

---

# Editor Performance

Avoid unnecessary React re-renders.

Use appropriate local state and rendering optimization.

Large assets should not be repeatedly copied in memory.

---

# AI Integration

AI-generated assets should enter the editor as normal design assets.

The editor should not need to know whether an asset came from:

- customer upload
- AI generation
- template
- creator marketplace