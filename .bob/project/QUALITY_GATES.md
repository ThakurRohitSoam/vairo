# Quality Gates

A feature should not be considered complete merely because the UI renders.

---

# Gate 1 — Product Alignment

Verify:

- feature supports the product vision
- feature does not change the fundamental idea
- feature fits the customer journey

---

# Gate 2 — UX

Verify:

- primary action is clear
- loading state exists
- error state exists
- empty state exists where applicable
- success state exists
- mobile experience is considered
- accessibility is considered

---

# Gate 3 — Frontend

Verify:

- TypeScript types are correct
- components are reusable
- state is appropriate
- API calls use centralized services
- no unnecessary duplication exists

---

# Gate 4 — Backend

When applicable:

- API exists
- request validation exists
- response validation exists
- authorization exists
- business logic is server-side
- error handling exists

---

# Gate 5 — Database

When applicable:

- schema is correct
- migrations exist
- relationships are correct
- constraints are considered
- indexes are considered

---

# Gate 6 — AI

When applicable:

- task is clearly defined
- model/provider is abstracted
- expensive operations are asynchronous
- job state exists
- failures are handled
- outputs are stored correctly
- AI output integrates with the actual product workflow

---

# Gate 7 — Customization

When applicable:

- canonical design model is preserved
- printable areas are respected
- design persistence works
- validation works
- editor state does not become the database contract

---

# Gate 8 — Security

Verify:

- no secrets committed
- authentication enforced where required
- authorization enforced
- uploads validated
- user input treated as untrusted

---

# Gate 9 — Testing

Test appropriate:

- unit behavior
- API behavior
- integration behavior
- UI behavior
- critical user journey

---

# Gate 10 — Regression

Verify existing functionality still works.

---

# Completion Levels

Use one of:

PROTOTYPE

MOCKED

PARTIALLY IMPLEMENTED

IMPLEMENTED

INTEGRATED

TESTED

PRODUCTION READY

Never use "production ready" casually.