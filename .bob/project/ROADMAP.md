PHASE 0
Project foundation
↓
PHASE 1
Design system + application shell
↓
PHASE 2
Authentication + users
↓
PHASE 3
Product catalog
↓
PHASE 4
Product variants + printable areas
↓
PHASE 5
2D customization engine
↓
PHASE 6
Asset upload + image processing
↓
PHASE 7
AI Design Studio
↓
PHASE 8
AI generation pipeline
↓
PHASE 9
Mockups + realistic previews
↓
PHASE 10
3D customization
↓
PHASE 11
Cart + checkout
↓
PHASE 12
Orders + production
↓
PHASE 13
AI shopping assistant
↓
PHASE 14
Creator/community system
↓
PHASE 15
Bulk personalization
↓
PHASE 16
AR / virtual try-on
↓
PHASE 17
Advanced AI + optimization

---

# DEVELOPMENT RULE

The roadmap represents the preferred development order.

Do not randomly jump between unrelated phases.

A later phase may be started early only when:

- it is required by the current feature,
- it is needed to unblock architecture,
- or the user explicitly requests it.

---

# Vertical Slice Principle

Prefer completing a feature end-to-end rather than building dozens of disconnected UI screens.

For example:

Product Customization should progress toward:

Product
→ Editor
→ Asset Upload
→ Design Persistence
→ Validation
→ Cart
→ Order

rather than implementing only the visual editor and calling it complete.

---

# Current State Tracking

Each phase should eventually contain:

- planned
- in progress
- completed
- blocked
- deferred

Do not mark a feature complete based solely on UI implementation.