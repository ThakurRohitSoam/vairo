# Testing Rules

Testing should focus on business-critical functionality.

## Unit Testing

Test:

- business logic
- pricing
- validation
- transformations
- AI job state
- utility functions

## API Testing

Test:

- authentication
- authorization
- validation
- successful responses
- error responses

## Integration Testing

Test:

- database operations
- storage
- background jobs
- AI workflow boundaries

## Frontend Testing

Test important:

- user interactions
- forms
- editor operations
- state transitions

## End-to-End

Prioritize:

Product
→ Customize
→ Upload/Generate
→ Validate
→ Cart
→ Checkout
→ Order

## Regression

Before modifying an existing feature, understand its current behavior.

Do not fix one feature by silently breaking another.

## Completion

A feature is not complete simply because it renders correctly.

Consider:

- behavior
- validation
- errors
- loading
- empty states
- responsive behavior
- accessibility
- regression risk