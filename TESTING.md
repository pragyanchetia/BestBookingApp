# Testing Guide — BestBookingApp (Unit, API, Frontend & E2E)

This document explains how to run the complete **Unit**, **Backend API**, **Frontend UI**, and **End-to-End (E2E)** Playwright test suites for `BestBookingApp`.

---

## 1. Test Suite Overview

All automated test suites are located in `e2e-tests/tests/`:

| Test File | Category | What It Tests |
| :--- | :--- | :--- |
| `tests/unit-tests.spec.ts` | **Unit Tests** | Pure business logic & algorithms: Dynamic Guest Capacity Limit (`computeRemainingCapacity`), Dynamic User Rating weighted average & deduplication (`upsertHotelRating`), NoSQL Injection Sanitizer (`sanitizeNoSqlPayload`), Stripe India ISO country code mapper (`toIsoCountryCode`), and 10% platform commission / 90% owner earnings math. |
| `tests/backend-api.spec.ts` | **Backend API & Security Integration** | Normal User (`POST /api/users/register`) & Hotel Owner (`POST /api/users/register-owner`) registration, shared `firstName`/`lastName` across users, JWT `HttpOnly` cookies, IDOR ownership protection, full hotel address CRUD, dynamic guest ratings (`POST /api/hotels/:hotelId/ratings`), owner self-rating prevention (`403`), Stripe `PaymentIntent` & capacity limit validation, and Owner Dashboard analytics/CSV export. |
| `tests/frontend-flows.spec.ts` | **Frontend UI & Role Routing** | Protected route redirects, `GuestOnlyRoute` hiding/redirecting `/my-bookings` for hotel owners, Normal User vs. Hotel Owner registration role switcher, required phone number validation, SearchBar clear/filter/sort controls, and all 6 Owner Dashboard tabs. |
| `tests/owner-dashboard-e2e.spec.ts` | **Owner E2E Workflow** | Complete owner lifecycle: registering as an owner with a mandatory first hotel (full address + guest capacity limits), adding a second hotel from the Owner Dashboard, and pausing/resuming property availability. |
| `tests/auth.spec.ts` | **Auth E2E** | User sign-in and normal guest registration with required phone number. |
| `tests/manage-hotels.spec.ts` | **Property Management E2E** | Adding a hotel with full address (`addressLine1`, `city`, `state`, `country`, `pinCode`) and guest capacity limits (`adultCount`, `childCount`), and editing properties via the Owner Dashboard. |
| `tests/search-hotels.spec.ts` | **Customer Booking & Stripe E2E** | Searching hotels by destination, viewing hotel details & remaining capacity, completing the Stripe India-compliant booking form (phone + billing address + test card `4242...`), and verifying the booking in `My Bookings`. |

---

## 2. Prerequisites & Environment Setup

1. **Backend (`backend/.env`)**:
   Ensure `MONGODB_CONNECTION_STRING`, `JWT_SECRET_KEY`, `FRONTEND_URL=http://localhost:5173`, `CLOUDINARY_*`, and `STRIPE_API_KEY` (test secret key `sk_test_...`) are configured.
2. **Frontend (`frontend/.env`)**:
   Ensure `VITE_API_BASE_URL=http://localhost:3000` and `VITE_STRIPE_PUB_KEY` (test publishable key `pk_test_...`) are configured.
3. **Install Dependencies**:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   cd ../e2e-tests && npm install
   npx playwright install
   ```

---

## 3. Running the Application Servers

Before running API, Frontend, or E2E tests (note: **Unit tests** can run even without the servers running), start the backend and frontend in two terminals:

**Terminal 1 — Backend (`http://localhost:3000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

---

## 4. Running the Tests

Open a third terminal in `e2e-tests/`:

```bash
cd e2e-tests
```

### Run Unit Tests Only (Fast, Zero External Dependencies)
```bash
npm run test:unit
```

### Run Backend API & Security Integration Tests
```bash
npm run test:backend
```

### Run Frontend UI & Dashboard Flow Tests
```bash
npm run test:frontend
```

### Run Full End-to-End (E2E) Browser Workflows
```bash
npm run test:e2e
```

### Run Every Test Suite Together
```bash
npm test
```

### Run in Interactive Playwright UI Mode
```bash
npm run test:ui
```
