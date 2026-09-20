# Core Project Rules

## 1. Preserve Product Intent

The existing product vision is authoritative.

Never change the fundamental business/product idea without
explicit user approval.

## 2. Inspect Before Modifying

Before changing code:

- inspect relevant files
- understand current implementation
- identify dependencies
- identify existing abstractions
- avoid duplicate implementations

## 3. Incremental Development

Prefer incremental changes over rewrites.

Do not rewrite working modules simply to make implementation
easier.

## 4. No Fake Completion

Do not claim functionality is implemented when only the UI exists.

Clearly distinguish:

- UI prototype
- mock implementation
- partially integrated implementation
- production implementation

## 5. No Dead UI

Buttons and controls should either:

- work
- be intentionally disabled with explanation
- or clearly indicate planned functionality

Do not create decorative controls that appear functional.

## 6. Preserve Existing Features

Before adding a feature, verify that existing behavior is not broken.

## 7. Reuse Existing Components

Prefer existing:

- components
- hooks
- services
- utilities
- API clients
- types
- state stores

over duplicating functionality.

## 8. Explain Architectural Changes

If a task requires changing architecture:

Explain:

1. Why it is necessary.
2. What files will change.
3. What existing behavior may be affected.
4. What alternative approaches exist.

For major architectural changes, ask for approval before implementation.

## 9. Product Improvements

Bob may suggest new features.

Suggestions must:

- support the product vision
- solve a real user problem
- avoid unnecessary complexity
- explain implementation impact

Never silently introduce major product changes.

## 10. Security

Never expose:

- API keys
- secrets
- credentials
- private tokens

Never commit `.env` files containing secrets.

## 11. Production Quality

Favor:

- type safety
- validation
- error handling
- accessibility
- responsive design
- maintainability
- testability
- observability