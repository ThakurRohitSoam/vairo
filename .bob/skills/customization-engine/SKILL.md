---
name: customization-engine
description: Develop and maintain the product customization engine, canonical design model, printable surfaces, layers, transformations, validation, and design persistence.
---

# Customization Engine Skill

Before modifying the customization engine:

1. Read CUSTOMIZATION_ENGINE.md.
2. Inspect the existing editor implementation.
3. Identify the current canonical design model.
4. Identify the current rendering library.
5. Determine which functionality already exists.
6. Avoid duplicating editor state systems.

The application owns the canonical design model.

Rendering libraries are adapters.

Never make Fabric.js/Konva internal state the permanent database contract.

---

## When implementing editor features

Consider:

- layer state
- selection
- transformation
- undo/redo
- persistence
- autosave
- printable boundaries
- responsive behavior
- performance

---

## Product surfaces

Never assume every product has the same printable areas.

Use product configuration.

---

## AI integration

AI-generated artwork must be treated as a normal design asset.

---

## Validation

Always consider:

- resolution
- boundaries
- safe area
- clipping
- supported formats
- production requirements

---

## Regression

Do not break existing editor functionality when adding a new tool.

Test the full workflow after significant editor changes.