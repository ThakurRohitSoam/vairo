# Frontend Engineering Rules

Use:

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

## TypeScript

Avoid `any` unless absolutely necessary.

Prefer explicit domain types.

Keep API types separate from UI-only types where useful.

## Components

Prefer small composable components.

Avoid huge components containing:

- API calls
- business logic
- rendering
- state management
- validation

all together.

## State

Use local state for local UI concerns.

Use Zustand for shared application state.

Do not put every component's state into global state.

## API

Use centralized API services.

Components should not contain scattered Axios requests.

## Loading

Every asynchronous operation should consider:

- loading
- success
- error
- empty
- retry

## Responsive Design

All customer-facing interfaces must work on:

- desktop
- tablet
- mobile

The customization editor requires special mobile UX rather than simply shrinking desktop UI.

## Accessibility

Use:

- semantic HTML
- keyboard navigation
- visible focus states
- labels
- appropriate ARIA where necessary
- sufficient contrast

## Design System

Do not introduce arbitrary colors, spacing or typography.

Use the established design system.
