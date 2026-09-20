# Auth Split Plan: Customer App + Vendor Dashboard

## Top-Level Overview

Split the existing single-page React application into two separate auth-gated experiences — a **Customer App** and a **Vendor Dashboard** — without introducing React Router or a real backend. A new root `App.tsx` becomes an auth router that renders a landing page for guests, the customer experience for logged-in customers, and the vendor dashboard for logged-in vendors.

All existing views are preserved. The work is purely organisational and additive: new files are created, existing ones are trimmed or updated.

### Confirmed Decisions (from user)

1. **Landing Hero Video:** The landing page must have a video placeholder section — a muted, looping `<video>` element styled as a full-width or hero background with a poster image fallback. The actual video file will be added by the user later; the component must accept a `videoSrc?: string` prop so it can be wired up without code changes. The video should convey ease of ordering custom-designed products.

2. **Backend Persistence (Django):** The backend at `backend/vayro/` is a scaffolded Django 6+ project. It has no models yet. Two backend tasks are added to the plan:
   - A `products` app with a `Product` model mirroring `PRODUCTS_CATALOG` (vendor-managed availability).
   - An `auth` / `users` app with a `User` model distinguishing `customer` and `vendor` roles.
   - A `designs` app with a `SavedDesign` model for customer design state (layers, product, colour, JSON blob).
   The frontend stays mock-auth for now; the plan records what the Django models must look like so backend work is unblocked in parallel.

3. **Saved Designs State Persistence:** `SavedDesignsView` must preserve full design state (not just a thumbnail). The `SavedDesign` type in `types.ts` will be extended with a `layers` field (the `DesignLayer[]` from the customisation editor). For this frontend sprint, state is kept in `localStorage` under `vairo_saved_designs` so it survives page refreshes. When the Django backend is ready, the service call will replace the `localStorage` read/write with no UI changes required.

---

## Pre-Flight: Known Prop Mismatches to Fix

Before splitting anything, the following prop name bugs in the current codebase must be fixed. They are silent failures (TypeScript ignores them because the mis-named props fall through silently or are optional).

| Component | Interface expects | App.tsx currently passes | Fix |
|---|---|---|---|
| `CartModal` | `onProceedToCheckout` | `onCheckout` | Rename in new `CustomerApp.tsx` |
| `CheckoutModal` | `onOrderPlaced` | `onSuccess` | Rename in new `CustomerApp.tsx` |
| `PrintReadyModal` | `onApplyOptimization` | `onAutoOptimizeComplete` | Rename in new `CustomerApp.tsx` |
| `PrintReadyModal` | `currentScore` (required) | not passed at all | Pass `auditScore` state |

These are fixed in the new `CustomerApp.tsx` — **do not patch the old `App.tsx`**.

---

## Sub-Task 1 — Auth Types (`types.ts`)

**Status:** [ ] pending

### Intent
Introduce `AppMode`, `AuthUser`, and the split workspace types into the shared type file so every downstream file can import them cleanly.

### Expected Outcomes
- `AppMode`, `AuthUser`, `CustomerWorkspace`, `VendorWorkspace` are exported from `types.ts`
- Existing `WorkspaceType` is kept as a union of both for backward compatibility
- No existing type is removed or renamed

### Todo List
1. Add `AppMode` type: `'guest' | 'customer' | 'vendor'`
2. Add `AuthUser` interface: `{ name: string; email: string; role: 'customer' | 'vendor' }`
3. Add `CustomerWorkspace` type: `'explore-store' | 'customization-studio' | 'ai-studio' | '3d-lab' | 'saved-designs'`
4. Add `VendorWorkspace` type: `'vendor-orders' | 'vendor-products' | 'vendor-settings'`
5. Update `WorkspaceType` to be `CustomerWorkspace | VendorWorkspace` (same runtime values, just reorganised)

### Relevant Context
- File: `frontend/src/types.ts` lines 1-10 — current `WorkspaceType` union
- Existing values `'production-hub'`, `'admin-control'`, `'catalog'`, `'settings'` are **retired** — new vendor workspaces use new string literals
- The old string literals still exist in the old `App.tsx` render logic; they will be removed when `App.tsx` is replaced in Sub-Task 6

---

## Sub-Task 2 — Fix `CartModal` prop interface

**Status:** [ ] pending

### Intent
The `CartModal` component defines `onProceedToCheckout` in its interface but `App.tsx` passes `onCheckout`. The component silently ignores the checkout button click. Fix the interface to accept `onCheckout` (simpler name) and update the internal usage.

### Expected Outcomes
- `CartModal` interface uses `onCheckout` (no more `onProceedToCheckout`)
- The checkout button inside `CartModal` calls `onCheckout`
- No other file is broken

### Todo List
1. In `CartModal.tsx`, rename `onProceedToCheckout` → `onCheckout` in the interface
2. Find and update the internal call site where the button calls `onProceedToCheckout()`
3. Verify the interface no longer references the old name

### Relevant Context
- File: `frontend/src/components/CartModal.tsx` — interface at top, button at line ~212
- The new `CustomerApp.tsx` (Sub-Task 4) will pass `onCheckout={handleProceedToCheckout}`

---

## Sub-Task 3 — Fix `CheckoutModal` and `PrintReadyModal` prop interfaces

**Status:** [ ] pending

### Intent
`CheckoutModal` expects `onOrderPlaced` but will receive `onOrderSubmitted`. `PrintReadyModal` expects `onApplyOptimization` and a required `currentScore` that was never passed. Fix both interfaces.

### Expected Outcomes
- `CheckoutModal` interface uses `onOrderPlaced` (keep as-is, fix the call site in `CustomerApp`)
- `PrintReadyModal` interface uses `onApplyOptimization` (keep as-is, fix the call site in `CustomerApp`)
- Both modals have clear, correct interfaces that `CustomerApp.tsx` can use

### Todo List
1. In `CheckoutModal.tsx`, confirm the interface already uses `onOrderPlaced` — no change needed there; the fix will be in `CustomerApp.tsx`
2. In `PrintReadyModal.tsx`, confirm the interface already uses `onApplyOptimization` and `currentScore` — no change needed there; the fix will be in `CustomerApp.tsx`
3. Document in comments which props are passed from `CustomerApp.tsx` so they're clear

### Relevant Context
- `CheckoutModal`: interface `onOrderPlaced(orderId: string): void`
- `PrintReadyModal`: interface `onApplyOptimization(): void`, `currentScore: number` (required)
- In `CustomerApp.tsx`, pass `onOrderPlaced={handleOrderSubmitted}` and `onApplyOptimization={() => {}}` with `currentScore={auditScore}`

---

## Sub-Task 4 — `CustomerApp.tsx` (New File)

**Status:** [ ] pending

### Intent
Extract the customer portion of the current `App.tsx` into a standalone `CustomerApp` component. It receives an `AuthUser` and an `onLogout` callback from the root. It owns all customer state, renders the customer shell (sidebar, header, modals), and routes between the five customer workspaces.

### Expected Outcomes
- File `frontend/src/CustomerApp.tsx` exists
- All customer state lives here: `currentWorkspace`, `selectedProduct`, `activeArtworkUrl`, `activeDesignTitle`, `cartItems`, modal open flags, `auditScore`
- All five customer views render correctly based on `currentWorkspace`
- `ProductionHubView` and `SettingsView` are NOT imported here
- All prop mismatches documented in the pre-flight section are corrected here
- After order placed, the customer is **not** redirected to a vendor view — just close the checkout modal and clear the cart
- A "Sign Out" button in the sidebar footer calls `onLogout`

### Todo List
1. Create `frontend/src/CustomerApp.tsx`
2. Import `CustomerWorkspace`, `AuthUser` from `types.ts`
3. Copy state from `App.tsx`: workspace, product, artwork, cart, modal flags — add `auditScore: number` state (default 87)
4. Import and render `Sidebar` (customer-only, after Sub-Task 7) and `Header`
5. Import and render five views: `CatalogView` (default), `CustomizationStudioView`, `AIStudioView`, `ThreeDLabView`, `SavedDesignsView`
6. Import and render modals: `CartModal`, `CheckoutModal`, `PrintReadyModal`, `SearchModal`, `NotificationCenter`, `ShareModal`
7. Use correct prop names: `onCheckout`, `onOrderPlaced`, `onApplyOptimization`, `currentScore={auditScore}`
8. `handleOrderSubmitted` clears cart and closes checkout modal — no workspace redirect to vendor area
9. Pass `user` and `onLogout` down to `Sidebar` for the sign-out button

### Relevant Context
- Source to adapt: `frontend/src/App.tsx` (lines 1-227)
- Customer workspaces: `'explore-store' | 'customization-studio' | 'ai-studio' | '3d-lab' | 'saved-designs'`
- `CatalogView` currently maps to `'catalog'` in old `App.tsx`; in `CustomerApp` it maps to `'explore-store'`
- `SavedDesignsView` stays on `'saved-designs'`
- CartModal prop fix: `onCheckout` not `onProceedToCheckout`
- CheckoutModal prop fix: `onOrderPlaced` (already correct in component)
- PrintReadyModal prop fix: `onApplyOptimization` + `currentScore={auditScore}`
- `NotificationCenter` receives `onClearAll` only (no role-specific prop needed yet)

---

## Sub-Task 5 — `VendorApp.tsx` + `VendorSidebar.tsx` + `VendorProductsView.tsx` (New Files)

**Status:** [ ] pending

### Intent
Build the vendor management experience: a new root vendor component that owns vendor workspace state and renders three views — Order Tracker (existing `ProductionHubView`), Product Catalogue management (new), and Settings (existing `SettingsView`).

### Expected Outcomes
- `frontend/src/VendorApp.tsx` renders the vendor shell with three workspace routes
- `frontend/src/components/VendorSidebar.tsx` shows only vendor nav items (Orders, Products, Settings)
- `frontend/src/views/VendorProductsView.tsx` shows product catalogue with availability toggles
- No customer modals (cart, checkout, design editor) are rendered in vendor context
- Sign-out button in vendor sidebar calls `onLogout`

### Todo List

**VendorSidebar.tsx:**
1. Create `frontend/src/components/VendorSidebar.tsx`
2. Props: `currentWorkspace: VendorWorkspace`, `setWorkspace: (ws: VendorWorkspace) => void`, `user: AuthUser`, `onLogout: () => void`
3. Nav items: Orders (`vendor-orders`), Manage Products (`vendor-products`), Settings (`vendor-settings`)
4. Bottom: show `user.name` / `user.email` + "Sign Out" button
5. Use same visual style as customer `Sidebar.tsx` (same Tailwind classes, same layout pattern)

**VendorProductsView.tsx:**
1. Create `frontend/src/views/VendorProductsView.tsx`
2. Import `PRODUCTS_CATALOG` from `mockData.ts`
3. Local state: `products` (copy of `PRODUCTS_CATALOG` + `available: boolean` flag per product)
4. Render a table/card list showing: product image, name, category, base price, print price, availability toggle
5. Toggle availability updates local state only (mock — no backend)
6. Minimal, clean UI — no design editor components

**VendorApp.tsx:**
1. Create `frontend/src/VendorApp.tsx`
2. Props: `user: AuthUser`, `onLogout: () => void`
3. State: `currentWorkspace: VendorWorkspace` (default: `'vendor-orders'`)
4. Import and render `VendorSidebar`
5. Render workspace content:
   - `vendor-orders` → `ProductionHubView`
   - `vendor-products` → `VendorProductsView`
   - `vendor-settings` → `SettingsView`
6. No `Header` required (vendor has no cart/search), or render a minimal header with just brand name + user info

### Relevant Context
- `ProductionHubView` and `SettingsView` live in `frontend/src/views/`
- `PRODUCTS_CATALOG` from `frontend/src/data/mockData.ts` (6 products)
- `VendorWorkspace` type from `types.ts` (added in Sub-Task 1)
- `AuthUser` from `types.ts`
- Mirror the Sidebar visual pattern from `frontend/src/components/Sidebar.tsx`

---

## Sub-Task 6 — `LandingView.tsx` + `AuthModal.tsx` (New Files)

**Status:** [ ] pending

### Intent
Build the guest-facing entry point: a polished landing page with a hero video section and a shared auth modal that handles both customer and vendor login flows with mock authentication.

### Expected Outcomes
- `frontend/src/views/LandingView.tsx` renders with brand name, tagline, video hero, customer CTA, and vendor login link
- `frontend/src/components/AuthModal.tsx` handles login/register for both roles
- Submitting any non-empty email + password logs in (mock auth, no backend)
- Successful auth calls `onAuthenticated(user: AuthUser)` which the root App.tsx uses to set `appMode`

### Todo List

**LandingView.tsx:**
1. Create `frontend/src/views/LandingView.tsx`
2. Props: `onOpenCustomerAuth: () => void`, `onOpenVendorAuth: () => void`, `videoSrc?: string`
3. **Hero video section:** full-width `<video>` element — `autoPlay`, `loop`, `muted`, `playsInline`; uses `videoSrc` prop if provided, otherwise shows a styled poster placeholder (`BRAND_ASSETS.tshirtRender`) with a play-icon overlay and text "Video coming soon"; cover the full viewport height on desktop
4. Overlay on video: gradient fade from transparent to dark at bottom; "Vairo" brand name + tagline ("Design it. Print it. Ship it.") in white text centred on the hero
5. Below hero: features strip ("AI-powered design" / "Print-on-demand" / "Ships in 48 hrs") with icons from `lucide-react`
6. Prominent "Shop & Customize →" button — calls `onOpenCustomerAuth()`
7. Subtle "Vendor Login →" text link in bottom-right corner — calls `onOpenVendorAuth()`
8. Use design tokens from `frontend/src/index.css` (`text-primary`, `bg-surface-container`, etc.)
9. Pass `videoSrc={undefined}` from `App.tsx` for now — user wires up the real URL later with no code change

**AuthModal.tsx:**
1. Create `frontend/src/components/AuthModal.tsx`
2. Props: `isOpen: boolean`, `onClose: () => void`, `role: 'customer' | 'vendor'`, `onAuthenticated: (user: AuthUser) => void`
3. Internal state: `mode: 'login' | 'register'`, `name`, `email`, `password`, `businessName`
4. Customer login: Email + Password fields, toggle to Register (adds Name field)
5. Vendor login: Business Name + Email + Password fields, note: "Apply for Vendor Access"
6. Social sign-in row (Google, Apple) — buttons rendered but no action (UI only for customer flow)
7. Submit: if all fields non-empty, call `onAuthenticated({ name: name || email, email, role })` and `onClose()`
8. No real validation beyond non-empty check (mock auth)

### Relevant Context
- `AuthUser` interface from `types.ts` (Sub-Task 1)
- Design system tokens in `frontend/src/index.css`
- `BRAND_ASSETS` in `frontend/src/data/mockData.ts`
- Follow the same modal pattern as `CartModal.tsx` (overlay + centered panel)

---

## Sub-Task 6b — Django Backend Models (Documentation + Scaffold)

**Status:** [ ] pending

### Intent
Record the required Django data model structure for `products`, `users/auth`, and `designs` so backend work can proceed in parallel with the frontend sprint. In this sub-task, create the Django app folders, model files, and migrations stubs — no API endpoints yet.

### Expected Outcomes
- Three Django apps exist: `users`, `products`, `designs`
- Each has a `models.py` with the correct fields
- Migrations are created (`makemigrations`) but not run against any database yet
- Frontend is **not changed** in this sub-task

### Todo List

**`backend/vayro/users` app:**
1. Create `backend/vayro/users/` Django app (`manage.py startapp users`)
2. `User` model extending `AbstractUser`:
   - `role`: `CharField(choices=[('customer','Customer'),('vendor','Vendor')])`, default `'customer'`
   - `business_name`: `CharField(blank=True)` — used for vendor accounts
3. Set `AUTH_USER_MODEL = 'users.User'` in `settings.py`
4. Register app in `INSTALLED_APPS`

**`backend/vayro/products` app:**
1. Create `backend/vayro/products/` Django app
2. `Product` model:
   - `product_id`: `CharField(unique=True)` — matches frontend mock ID (e.g. `prod-tee-01`)
   - `name`: `CharField`
   - `category`: `CharField`
   - `base_price`: `DecimalField`
   - `print_price`: `DecimalField`
   - `available`: `BooleanField(default=True)` — vendor toggles this
   - `owner`: `ForeignKey(User, null=True, blank=True)` — optional vendor association
   - `created_at`, `updated_at`: auto timestamps
3. Register app in `INSTALLED_APPS`

**`backend/vayro/designs` app:**
1. Create `backend/vayro/designs/` Django app
2. `SavedDesign` model:
   - `id`: auto UUID primary key
   - `customer`: `ForeignKey(User)`
   - `title`: `CharField`
   - `product_id`: `CharField` — references `Product.product_id`
   - `product_name`: `CharField`
   - `thumbnail_url`: `URLField(blank=True)`
   - `color_name`: `CharField`
   - `color_hex`: `CharField(max_length=7)`
   - `layers`: `JSONField` — stores the full `DesignLayer[]` array
   - `print_feasibility_score`: `IntegerField(null=True)`
   - `created_at`, `updated_at`: auto timestamps
3. Register app in `INSTALLED_APPS`
4. Run `python manage.py makemigrations` for all three apps

### Relevant Context
- Backend: `backend/vayro/` — Django 6+ project
- Frontend `DesignLayer` type at `frontend/src/types.ts` lines 32-51 — this is what `layers: JSONField` stores
- Frontend `SavedDesign` type at `frontend/src/types.ts` lines 111-126
- `PRODUCTS_CATALOG` IDs: `prod-tee-01`, `prod-hoodie-01`, `prod-flask-01`, `prod-mug-01`, `prod-tote-01`, `prod-cap-01`
- This sub-task is **backend only** — no frontend API calls wired yet

---

## Sub-Task 6c — Extend `SavedDesign` Type + `localStorage` Persistence

**Status:** [ ] pending

### Intent
Extend the `SavedDesign` type to carry full design layer state, and add a lightweight `localStorage` service so saved designs survive page refreshes. The service is designed to swap to a real API call when the Django backend is ready, with no UI changes.

### Expected Outcomes
- `SavedDesign` in `types.ts` gains a `layers?: DesignLayer[]` optional field
- A new `frontend/src/services/savedDesigns.ts` service wraps `localStorage` reads/writes
- `SavedDesignsView` uses the service to list designs
- `CustomerApp.tsx` calls the service's `save()` when the customer saves a design
- Designs persist across browser refreshes

### Todo List
1. In `types.ts`, add `layers?: DesignLayer[]` to the `SavedDesign` interface
2. Create `frontend/src/services/savedDesigns.ts`:
   - `const STORAGE_KEY = 'vairo_saved_designs'`
   - `listDesigns(): SavedDesign[]` — reads + parses from localStorage, returns `[]` on parse error
   - `saveDesign(design: SavedDesign): void` — appends to list, writes back
   - `deleteDesign(id: string): void` — filters out by id, writes back
   - Initialize from `INITIAL_SAVED_DESIGNS` if localStorage is empty (first run)
3. Update `SavedDesignsView` to call `listDesigns()` on mount instead of reading from static mock
4. In `CustomerApp.tsx`, add a `handleSaveDesign(design: SavedDesign)` handler that calls `saveDesigns.saveDesign(design)` and passes it to `CustomizationStudioView` as a prop
5. Add a `onSaveDesign` prop to `CustomizationStudioView` (only if it doesn't already have one — check first)

### Relevant Context
- `DesignLayer` type at `frontend/src/types.ts` lines 32-51
- `SavedDesign` type at `frontend/src/types.ts` lines 111-126
- `INITIAL_SAVED_DESIGNS` from `frontend/src/data/mockData.ts` (3 designs)
- `SavedDesignsView` at `frontend/src/views/SavedDesignsView.tsx`
- `CustomizationStudioView` at `frontend/src/views/CustomizationStudioView.tsx` — check for existing `onSaveDesign` prop before adding

---

## Sub-Task 7 — Update `Sidebar.tsx` (Customer-Only) + Root `App.tsx`

**Status:** [ ] pending

### Intent
Strip vendor items from the existing `Sidebar.tsx` so it becomes the customer-only sidebar. Then replace `App.tsx` with the auth router that selects `LandingView`, `CustomerApp`, or `VendorApp` based on `appMode`.

### Expected Outcomes
- `Sidebar.tsx` no longer contains `admin-control` / `production-hub` nav items
- `Sidebar.tsx` accepts `user: AuthUser` and `onLogout: () => void` props and renders a sign-out footer
- `App.tsx` contains only auth-routing state (`appMode`, `authUser`) and renders three branches
- No business logic remains in root `App.tsx`

### Todo List

**Sidebar.tsx:**
1. Remove `admin-control` nav item (Settings) from secondary nav
2. Remove `production-hub` nav item (Order Tracker) from primary nav
3. Change `WorkspaceType` prop to `CustomerWorkspace`
4. Add `user: AuthUser` and `onLogout: () => void` props
5. Add a sign-out section at bottom of sidebar (user avatar placeholder, name, email, Sign Out button)
6. Update nav items to use new `CustomerWorkspace` values (`'explore-store'` replaces `'catalog'`)

**App.tsx:**
1. Replace entire file content — keep it minimal
2. State: `appMode: AppMode` (default `'guest'`), `authUser: AuthUser | null`
3. Modal state: `isCustomerAuthOpen: boolean`, `isVendorAuthOpen: boolean`
4. Import `LandingView`, `CustomerApp`, `VendorApp`, `AuthModal`
5. `handleAuthenticated(user)` → set `authUser`, set `appMode` to `user.role`
6. `handleLogout()` → set `appMode` to `'guest'`, clear `authUser`
7. Render:
   - `appMode === 'guest'` → `<LandingView>` + two `<AuthModal>` instances
   - `appMode === 'customer'` → `<CustomerApp user={authUser} onLogout={handleLogout} />`
   - `appMode === 'vendor'` → `<VendorApp user={authUser} onLogout={handleLogout} />`

### Relevant Context
- `AppMode`, `AuthUser` from `types.ts`
- `CustomerWorkspace` from `types.ts` for the Sidebar prop type
- Existing Sidebar nav items at lines 30-84 in `frontend/src/components/Sidebar.tsx`
- The `'explore-store'` workspace already exists in old `WorkspaceType` — keep it

---

## Sub-Task 8 — Smoke Test & Prop Audit

**Status:** [ ] pending

### Intent
Verify the TypeScript build passes with no new errors. Ensure all components receive the correct props, no dead imports remain, and the three app branches (guest, customer, vendor) are reachable.

### Expected Outcomes
- `bun run lint` (tsc --noEmit) passes with no new errors
- No component receives an undefined required prop
- Old workspace strings (`'production-hub'`, `'admin-control'`, `'catalog'`, `'settings'`) are no longer used anywhere except possibly old type backward-compat union

### Todo List
1. Run `cd frontend && bun run lint` and capture output
2. Fix any type errors (most likely: wrong workspace string literals, missing props, stale imports)
3. Remove any unused imports from modified files
4. Confirm `App.tsx` no longer imports `CustomizationStudioView`, `ProductionHubView`, etc. directly
5. Confirm no customer component imports `VendorSidebar` or vice versa

### Relevant Context
- Build command: `cd frontend && bun run lint`
- Type check only (no ESLint configured)
- Target: zero new errors relative to baseline

---

## Dependencies Between Sub-Tasks

```
Sub-Task 1 (types)
  ├── Sub-Task 2 (CartModal fix)
  ├── Sub-Task 3 (CheckoutModal/PrintReadyModal fix)
  ├── Sub-Task 4 (CustomerApp) — depends on 1, 2, 3
  ├── Sub-Task 5 (VendorApp) — depends on 1
  └── Sub-Task 6 (LandingView + AuthModal) — depends on 1
        └── Sub-Task 7 (Sidebar + App.tsx) — depends on 1, 4, 5, 6
              └── Sub-Task 8 (smoke test) — depends on all
```

---

## Files Created / Modified

### New Frontend Files
| File | Purpose |
|---|---|
| `frontend/src/views/LandingView.tsx` | Guest landing page with video hero |
| `frontend/src/components/AuthModal.tsx` | Shared login/register modal |
| `frontend/src/CustomerApp.tsx` | Customer experience shell |
| `frontend/src/VendorApp.tsx` | Vendor dashboard shell |
| `frontend/src/components/VendorSidebar.tsx` | Vendor-only navigation |
| `frontend/src/views/VendorProductsView.tsx` | Product catalogue management |
| `frontend/src/services/savedDesigns.ts` | localStorage persistence service for saved designs |

### Modified Frontend Files
| File | Change |
|---|---|
| `frontend/src/types.ts` | Add `AppMode`, `AuthUser`, workspace types; extend `SavedDesign` with `layers?` |
| `frontend/src/App.tsx` | Replace with auth router |
| `frontend/src/components/Sidebar.tsx` | Customer-only, add sign-out footer |
| `frontend/src/components/CartModal.tsx` | Fix `onProceedToCheckout` → `onCheckout` |
| `frontend/src/views/SavedDesignsView.tsx` | Read from `savedDesigns` service instead of static mock |

### New Backend Files
| File | Purpose |
|---|---|
| `backend/vayro/users/` | Django app — `User` model with `role` field |
| `backend/vayro/products/` | Django app — `Product` model with `available` toggle |
| `backend/vayro/designs/` | Django app — `SavedDesign` model with `layers` JSONField |

### Unchanged Frontend Files
| File | Reason |
|---|---|
| `frontend/src/components/CheckoutModal.tsx` | Interface already correct; fix is in CustomerApp |
| `frontend/src/components/PrintReadyModal.tsx` | Interface already correct; fix is in CustomerApp |
| `frontend/src/components/Header.tsx` | Already works; CustomerApp passes correct props |
| `frontend/src/components/NotificationCenter.tsx` | No changes needed |
| `frontend/src/data/mockData.ts` | No changes needed |
