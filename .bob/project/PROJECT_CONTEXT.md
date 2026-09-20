# Project Context

## Project Identity

This is an AI-powered customizable-product commerce platform.

The platform combines:

- ecommerce
- product customization
- AI image generation
- AI image editing
- AI-assisted design
- product visualization
- print-quality validation
- print-on-demand workflows
- order management
- production workflows

---

# Core Customer Experience

The central experience is:

Discover Product
→ Select Product
→ Select Size/Variant
→ Customize
→ Upload Artwork OR Create with AI
→ Edit Design
→ Preview
→ Validate Print Quality
→ Add to Cart
→ Checkout
→ Production
→ Delivery

This workflow is the heart of the product.

---

# What Makes This Product Different

This is NOT:

- a normal ecommerce store
- a simple image uploader
- a generic AI image generator
- a generic chatbot
- a static product mockup website

It is a unified creative-commerce platform.

The customer should be able to go from:

"I want something"

to:

"I designed it"

to:

"I previewed it"

to:

"I ordered it"

inside the same platform.

---

# Product Categories

The platform should support customizable physical products such as:

- T-shirts
- oversized T-shirts
- hoodies
- sweatshirts
- jackets
- caps
- hats
- bags
- tote bags
- shoes
- socks
- mugs
- cups
- phone cases
- accessories

The architecture must allow future products.

---

# Customer Creation Methods

Customers may create designs through:

## Method 1 — Upload

Upload:

- photo
- logo
- artwork
- SVG
- other supported image formats

## Method 2 — AI Studio

Describe an idea using natural language.

Example:

"Create a futuristic cyberpunk tiger design for a black oversized hoodie."

The AI system generates artwork.

## Method 3 — Manual Editor

Create artwork directly using:

- text
- shapes
- images
- SVG
- layers
- transformations

## Method 4 — Templates

Start from a predefined design template.

---

# AI Philosophy

AI is not a decorative feature.

AI should perform useful product work.

Examples:

- generate artwork
- remove background
- enhance image
- upscale image
- create variations
- replace objects
- replace background
- analyze print quality
- recommend placement
- help select products

---

# Customer Control

AI suggestions are never automatically final.

Customers should be able to:

- accept
- reject
- edit
- regenerate
- compare
- continue editing

---

# Product Customization

The same design system should support multiple printable areas.

Example T-shirt:

- front
- back
- left sleeve
- right sleeve

A design may contain multiple layers.

---

# Visualization

The platform should progressively support:

1. 2D preview
2. realistic mockup
3. 3D preview
4. AR
5. future virtual try-on

Do not force every product to support every visualization method.

Capabilities should be product-specific.

---

# Print Readiness

Before purchase, the platform should determine whether the design is suitable for production.

Potential checks:

- resolution
- DPI
- dimensions
- printable area
- safe area
- clipping
- image quality
- format
- transparency
- production constraints

---

# Ecommerce

The platform must support:

- categories
- products
- variants
- sizes
- colors
- pricing
- cart
- checkout
- payments
- orders
- shipping
- order tracking

---

# Design Persistence

Customers should be able to:

- save designs
- edit designs later
- duplicate designs
- create versions
- reuse designs on other products

Historical orders must not change when saved designs are edited.

---

# Long-Term Platform

The architecture should eventually support:

- creator profiles
- community designs
- design sharing
- remixing
- design marketplace
- bulk personalization
- corporate merchandise
- AI shopping assistant
- semantic search
- visual search
- recommendation engine
- AR
- virtual try-on

These should not unnecessarily complicate the MVP.

---

# Sustainability

Sustainability is part of the project's internship context.

The system should consider:

- efficient AI model selection
- avoiding unnecessary generation
- asset reuse
- storage optimization
- asynchronous compute
- print-on-demand
- reducing avoidable reprints
- measurable sustainability metrics

Do not make unsupported environmental claims.

---

# Product Preservation Rule

When implementing a new feature:

DO NOT change the fundamental product concept.

New features may expand the platform, but they must remain compatible with:

Ecommerce
+
Customization
+
AI Creation
+
Visualization
+
Print Validation
+
Production

---

# Source of Truth

Use this hierarchy:

1. User's explicit current instruction
2. Existing working source code for current implementation state
3. PROJECT_VISION.md for product intent
4. PRODUCT_REQUIREMENTS.md for functional requirements
5. ARCHITECTURE.md for technical architecture
6. DECISIONS.md for accepted architectural decisions
7. Relevant rules
8. Relevant skills
9. Other project documentation

If documents conflict:

- do not silently choose one
- identify the conflict
- explain it
- follow the higher-priority source

---

# Critical Principle

Documentation describes intended behavior.

Source code describes actual implementation.

Never claim something exists merely because it is documented.