# BestBookingApp — Complete System Design & Full-Stack Architecture Documentation

---

## 1. High-Level System Architecture

`BestBookingApp` is a role-aware, full-stack hotel booking and property management platform built with **React + TypeScript + Vite + Tailwind CSS** on the frontend and **Node.js + Express + TypeScript + MongoDB (Mongoose)** on the backend, integrated with **Stripe** for payment processing and **Cloudinary** for media storage.

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React 18 + TypeScript + Vite + Tailwind CSS)"]
        UI_Guest["Guest Interface\n(Home, Search, Detail, Booking, My Bookings, Ratings)"]
        UI_Owner["Hotel Owner Interface\n(Owner Registration, Owner Dashboard, Add/Edit Property)"]
        State["State Layer\n(React Query Cache + AppContext + SearchContext)"]
        StripeJS["Stripe Elements SDK\n(@stripe/react-stripe-js)"]
    end

    subgraph Server["Backend API Server (Node.js + Express + TypeScript)"]
        SecMW["Security & Rate-Limit Layer\n(CORS, Security Headers, NoSQL Sanitizer, Auth/API Rate Limiters)"]
        AuthMW["JWT Cookie Auth Middleware\n(verifyToken — HTTP-only auth_token)"]
        Routes_Auth["Auth & Users Router\n(/api/auth, /api/users)"]
        Routes_Hotels["Public Search, Booking & Ratings Router\n(/api/hotels)"]
        Routes_MyBookings["Guest Bookings Router\n(/api/my-bookings)"]
        Routes_MyHotels["Owner Property CRUD Router\n(/api/my-hotels)"]
        Routes_Owner["Owner Dashboard & Analytics Router\n(/api/owner)"]
        ErrMW["Centralized Error Handler\n(errorHandler.ts)"]
    end

    subgraph External["Database & Third-Party Cloud Services"]
        Mongo[("MongoDB Atlas\n(users & hotels collections)")]
        StripeAPI["Stripe API\n(PaymentIntents & Refunds)"]
        CloudinaryAPI["Cloudinary CDN\n(Multipart Image Upload & Delivery)"]
    end

    UI_Guest --> State
    UI_Owner --> State
    State -->|"REST JSON / Multipart + Credentials (Cookies)"| SecMW
    StripeJS -->|"confirmCardPayment (Publishable Key + Billing Address)"| StripeAPI

    SecMW --> AuthMW
    SecMW --> Routes_Auth
    SecMW --> Routes_Hotels
    AuthMW --> Routes_MyBookings
    AuthMW --> Routes_MyHotels
    AuthMW --> Routes_Owner

    Routes_Auth --> Mongo
    Routes_Auth --> CloudinaryAPI
    Routes_Hotels --> Mongo
    Routes_Hotels --> StripeAPI
    Routes_MyBookings --> Mongo
    Routes_MyBookings --> StripeAPI
    Routes_MyHotels --> Mongo
    Routes_MyHotels --> CloudinaryAPI
    Routes_Owner --> Mongo
    Routes_Owner --> StripeAPI
```

---

## 2. Entity-Relationship Diagram (ERD)

The MongoDB database uses two primary collections (`users` and `hotels`) with embedded subdocument arrays (`bookings`, `bookings.statusHistory`, and `ratings`) inside `hotels` to guarantee atomic single-document updates for bookings, capacity calculations, and live rating recalculations.

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        string email UK "lowercase, unique, indexed"
        string password "bcrypt hash (cost 10)"
        string firstName "required"
        string lastName "required"
        string role "enum: user | owner"
        string phone "required on registration & booking"
        string companyName "optional (owners)"
        string stripeConnectAccountId "optional"
        string payoutStatus "enum: not_connected | pending | connected"
        Date createdAt
        Date updatedAt
    }

    HOTEL {
        ObjectId _id PK
        string userId FK "Owner User._id, indexed"
        string name "required"
        string addressLine1 "street/building address"
        string city "indexed"
        string state "state/province"
        string country "indexed"
        string pinCode "PIN / ZIP code"
        string description "property description"
        string type "property category, indexed"
        number adultCount "Max Adults Capacity Limit (>=1)"
        number childCount "Max Children Capacity Limit (>=0)"
        string[] facilities "array of amenities"
        number pricePerNight "nightly rate, indexed"
        number starRating "0..5 dynamic weighted average, indexed"
        number ratingCount "total guest ratings count"
        string[] imageUrls "Cloudinary URLs"
        boolean isAvailable "owner pause/resume toggle, indexed"
        number totalRooms "default 1"
        Date lastUpdated "indexed"
    }

    BOOKING {
        string _id PK
        string userId FK "Guest User._id, indexed"
        string firstName "guest first name"
        string lastName "guest last name"
        string email "guest email"
        string phone "guest phone number"
        number adultCount "booked adults"
        number childCount "booked children"
        Date checkIn "check-in date"
        Date checkOut "check-out date"
        number numberOfNights "computed server-side"
        number totalCost "pricePerNight * numberOfNights"
        string paymentIntentId UK "Stripe PaymentIntent ID, indexed"
        string paymentStatus "succeeded | pending | failed | refunded | partially_refunded"
        string status "confirmed | checked_in | completed | cancelled | refunded"
        string currency "usd"
        number platformFee "10% platform fee"
        number ownerEarnings "90% net owner earnings"
        number refundAmount "refunded amount"
        string refundId "Stripe Refund ID"
        string refundReason "cancellation reason"
        Date cancelledAt
        string cancelledBy "guest | owner"
        Date createdAt
    }

    STATUS_HISTORY {
        string status "confirmed | checked_in | completed | cancelled | refunded"
        Date changedAt
        string changedBy "User._id of actor"
        string note "audit trail note"
    }

    HOTEL_RATING {
        string _id PK
        string userId FK "Reviewer User._id (1 rating per user per hotel)"
        string firstName "reviewer first name"
        string lastName "reviewer last name"
        number rating "1..5 integer star rating"
        string comment "optional review text (max 500 chars)"
        Date createdAt
    }

    USER ||--o{ HOTEL : "owns (userId)"
    USER ||--o{ BOOKING : "books (bookings.userId)"
    USER ||--o{ HOTEL_RATING : "submits (ratings.userId)"
    HOTEL ||--o{ BOOKING : "embeds (hotel.bookings)"
    BOOKING ||--o{ STATUS_HISTORY : "embeds (booking.statusHistory)"
    HOTEL ||--o{ HOTEL_RATING : "embeds (hotel.ratings)"
```

---

## 3. Data Flow Diagrams (DFD)

### 3.1 DFD Level 0 — Context Diagram

```mermaid
flowchart LR
    Guest["Normal User (Guest)"]
    Owner["Hotel Owner (Partner)"]
    System(("BestBookingApp\nFull-Stack Platform"))
    Stripe["Stripe Payment Gateway"]
    Cloudinary["Cloudinary Media Cloud"]
    Atlas[("MongoDB Atlas")]

    Guest -->|"Registration, Search, Booking, Card Details, Ratings"| System
    System -->|"Available Hotels, Booking Confirmation, Live Ratings"| Guest

    Owner -->|"Owner + First Hotel Registration, Property Edits, Booking Status Updates"| System
    System -->|"Owner Dashboard KPIs, Revenue Analytics, CSV Reports"| Owner

    System <-->|"Create/Verify PaymentIntent & Process Refunds"| Stripe
    System <-->|"Upload & Serve Property Images"| Cloudinary
    System <-->|"Read/Write Users, Hotels, Bookings, Ratings"| Atlas
```

### 3.2 DFD Level 1 — Functional Process Decomposition

```mermaid
flowchart TD
    Guest["Normal User (Guest)"]
    Owner["Hotel Owner"]

    P1["1.0 Role-Based Auth & Onboarding\n(/api/users, /api/auth)"]
    P2["2.0 Property & Capacity Management\n(/api/my-hotels)"]
    P3["3.0 Dynamic Search & Availability Engine\n(/api/hotels/search, /api/hotels/:id)"]
    P4["4.0 Stripe Payment & Booking Engine\n(/api/hotels/:id/bookings, /api/my-bookings)"]
    P5["5.0 Live User Rating Engine\n(/api/hotels/:id/ratings)"]
    P6["6.0 Owner Analytics & Financial Reporting\n(/api/owner/*)"]

    DB_Users[("D1: users Collection")]
    DB_Hotels[("D2: hotels Collection")]
    Stripe["Stripe API"]
    Cloudinary["Cloudinary API"]

    Guest -->|"Register (User) / Login"| P1
    Owner -->|"Register (Owner + 1st Hotel) / Login"| P1
    P1 -->|"Upload 1st Hotel Images"| Cloudinary
    P1 <-->|"Save/Verify User & Role"| DB_Users
    P1 -->|"Save 1st Owner Hotel"| DB_Hotels

    Owner -->|"Add/Edit Hotel (Full Address + Capacity Limit)"| P2
    P2 -->|"Upload Images"| Cloudinary
    P2 <-->|"CRUD Hotel Documents"| DB_Hotels

    Guest -->|"Search Filters (Destination, Dates, Guests, Stars)"| P3
    P3 <-->|"Query Hotels & Compute Remaining Capacity"| DB_Hotels

    Guest -->|"Request PaymentIntent & Confirm Booking (Phone + Billing Address)"| P4
    P4 <-->|"Create & Verify PaymentIntent / Refunds"| Stripe
    P4 <-->|"Verify Remaining Capacity & Append Booking"| DB_Hotels

    Guest -->|"Submit 1..5 Star Rating + Review"| P5
    P5 <-->|"Upsert Rating & Recalculate starRating + ratingCount"| DB_Hotels

    Owner -->|"View KPIs, Manage Bookings, Export CSV"| P6
    P6 <-->|"Aggregate Bookings, Occupancy & Earnings"| DB_Hotels
```

### 3.3 DFD Level 2 — Booking, Dynamic Capacity & Stripe Payment Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Guest as Normal User (Guest)
    participant UI as React Frontend (Detail & BookingForm)
    participant API as Express Backend (/api/hotels)
    participant DB as MongoDB (hotels)
    participant Stripe as Stripe API

    Guest->>UI: Selects Check-In, Check-Out, Adults, Children on Detail page
    UI->>API: GET /api/hotels/:id?checkIn=...&checkOut=...
    API->>DB: Fetch Hotel & active overlapping bookings
    API->>API: computeRemainingCapacity(hotel, checkIn, checkOut)
    API-->>UI: Returns hotel + availableAdults + availableChildren
    Guest->>UI: Clicks "Book Now"
    UI->>API: POST /api/hotels/:hotelId/bookings/payment-intent
    API->>DB: Verify hotel isAvailable & remaining capacity >= requested guests
    API->>API: Calculate server-side totalCost = pricePerNight * nights
    API->>Stripe: stripe.paymentIntents.create({ amount, currency: "usd", metadata })
    Stripe-->>API: clientSecret + paymentIntentId
    API-->>UI: Returns { clientSecret, paymentIntentId, totalCost }
    Guest->>UI: Enters Phone Number, Billing Address (Line1, City, State, PIN, Country) & Card
    UI->>Stripe: stripe.confirmCardPayment(clientSecret, { billing_details: { name, email, phone, address } })
    Stripe-->>UI: paymentIntent.status === "succeeded"
    UI->>API: POST /api/hotels/:hotelId/bookings (paymentIntentId, phone, dates, guests)
    API->>DB: Check no duplicate booking has used paymentIntentId
    API->>DB: Re-verify remaining guest capacity for checkIn..checkOut
    API->>Stripe: stripe.paymentIntents.retrieve(paymentIntentId)
    API->>API: Verify status="succeeded", amount===expectedCents, metadata.hotelId & userId
    API->>DB: Atomic $push to hotel.bookings (10% platformFee, 90% ownerEarnings)
    API-->>UI: 200 OK (Booking Confirmed + updated remainingAdults)
```

---

## 4. Complete API Reference Catalog

### 4.1 Authentication & User Management (`/api/auth` & `/api/users`)

| Method | Endpoint | Auth | Purpose & Functioning |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/users/register` | Public (Rate-Limited) | **Normal User (Guest) Registration.** Validates `firstName`, `lastName`, `email`, `phone`, and `password` ($\ge 6$ chars). Creates user with `role: "user"`, hashes password via `bcryptjs` (`cost: 10`), and sets `HttpOnly` `auth_token` cookie. |
| `POST` | `/api/users/register-owner` | Public (Multipart, Rate-Limited) | **Hotel Owner + First Hotel Registration.** Accepts `multipart/form-data`. Validates personal details (`firstName`, `lastName`, `email`, `phone`, `companyName`, `password`) **plus** mandatory first hotel details (`hotelName`, `addressLine1`, `city`, `state`, `country`, `pinCode`, `type`, `pricePerNight`, `adultCount`, `childCount`, `facilities`, optional `imageFiles`). Creates `User` (`role: "owner"`) and first `Hotel` atomically (rolls back user if hotel creation fails). |
| `POST` | `/api/auth/login` | Public (Rate-Limited) | **Sign In.** Verifies email & bcrypt password, determines effective role (`"owner"` if `user.role === "owner"` or user owns hotels, else `"user"`), issues signed JWT in `HttpOnly` cookie, and returns `{ userId, role }`. |
| `GET` | `/api/auth/validate-token` | `verifyToken` | **Session Validation.** Verifies the `auth_token` cookie and returns `{ userId, role }` so the frontend synchronizes `isLoggedIn` and `userRole`. |
| `POST` | `/api/auth/logout` | Public | **Sign Out.** Clears the `auth_token` cookie by setting an immediate expiration (`new Date(0)`). |
| `GET` | `/api/users/me` | `verifyToken` | **Fetch Current User Profile.** Returns the authenticated user's profile excluding `password`. |
| `PUT` | `/api/users/me` | `verifyToken` | **Update Profile & Password.** Updates `firstName`, `lastName`, `phone`, `companyName`, `stripeConnectAccountId`, and optionally `newPassword` (requires `currentPassword` verification). |

### 4.2 Public Hotel Discovery, Dynamic Capacity, Ratings & Booking (`/api/hotels`)

| Method | Endpoint | Auth | Purpose & Functioning |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/hotels` | Public | **Latest Hotels.** Returns available hotels (`isAvailable !== false`) sorted by `-lastUpdated`, sanitized (internal booking financial/guest PII stripped) with `availableAdults` and `availableChildren`. |
| `GET` | `/api/hotels/search` | Public | **Filtered, Sorted & Paginated Search.** Supports `destination` (regex-escaped search across `name`, `addressLine1`, `city`, `state`, `country`, `pinCode`), `checkIn`, `checkOut`, `adultCount`, `childCount`, `facilities`, `types`, `stars` ($\pm 0.5$ band matching), `maxPrice`, `sortOption` (`starRating`, `pricePerNightAsc`, `pricePerNightDesc`), and `page`. Filters out hotels whose remaining capacity for `[checkIn, checkOut)` is less than requested guests. |
| `GET` | `/api/hotels/:id` | Public | **Hotel Detail & Live Capacity.** Validates ObjectId, computes live `availableAdults` and `availableChildren` for optional `?checkIn=...&checkOut=...` query params, and returns full address, facilities, images, and guest reviews (`ratings`). |
| `POST` | `/api/hotels/:hotelId/ratings` | `verifyToken` (Normal Users) | **Submit / Update Hotel Rating.** Validates `rating` ($1..5$) and optional `comment` ($\le 500$ chars). Blocks hotel owners from rating their own property (`403`). Upserts the user's review in `hotel.ratings` and dynamically recalculates `hotel.starRating` (1-decimal average) and `hotel.ratingCount`. |
| `POST` | `/api/hotels/:hotelId/bookings/payment-intent` | `verifyToken` | **Create Stripe PaymentIntent.** Verifies `hotel.isAvailable`, checks that `computeRemainingCapacity(hotel, checkIn, checkOut)` has enough adult & child spots, computes server-side `nights` and `totalCost = pricePerNight * nights`, and creates a Stripe `PaymentIntent` with `hotelId` and `userId` metadata. |
| `POST` | `/api/hotels/:hotelId/bookings` | `verifyToken` | **Confirm & Record Booking.** Verifies no booking has already used `paymentIntentId` (`409` on duplicate), re-checks remaining guest capacity, retrieves the `PaymentIntent` directly from Stripe to verify `status === "succeeded"`, `currency === "usd"`, `amount === expectedAmountCents`, and `metadata`, then atomically pushes the booking (`phone`, `platformFee`, `ownerEarnings`, `statusHistory`) into `hotel.bookings`. |

### 4.3 Guest Booking Management (`/api/my-bookings`)

| Method | Endpoint | Auth | Purpose & Functioning |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/my-bookings` | `verifyToken` | **Fetch Guest's Bookings.** Queries hotels where `bookings.userId === req.userId` and filters the returned `bookings` array to only include the authenticated guest's own bookings. |
| `POST` | `/api/my-bookings/:hotelId/:bookingId/cancel` | `verifyToken` | **Guest Booking Cancellation & Refund.** Verifies the booking belongs to `req.userId`, is currently `confirmed`, and `checkIn` is in the future. Attempts a Stripe refund (`stripe.refunds.create`), updates status to `cancelled`/`refunded` (which immediately restores the hotel's available guest capacity for those dates!), and appends an audit entry to `statusHistory`. |

### 4.4 Owner Property Management (`/api/my-hotels`)

| Method | Endpoint | Auth | Purpose & Functioning |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/my-hotels` | `verifyToken` (Multipart) | **Add New Hotel Property.** Validates `name`, `addressLine1`, `city`, `state`, `country`, `pinCode`, `description`, `type`, `pricePerNight`, `adultCount`, `childCount`, and `facilities`. Uploads up to 6 images to Cloudinary, sets initial `starRating: 0, ratingCount: 0`, and promotes user `role` to `"owner"`. |
| `GET` | `/api/my-hotels` | `verifyToken` | **List Owner's Hotels.** Returns all hotels where `userId === req.userId`. |
| `GET` | `/api/my-hotels/:id` | `verifyToken` | **Get Single Owned Hotel.** Enforces ownership (`{ _id: id, userId: req.userId }`) to prevent IDOR. |
| `PUT` | `/api/my-hotels/:hotelId` | `verifyToken` (Multipart) | **Edit Hotel Property.** Enforces ownership, updates full address, price, capacity limits (`adultCount`, `childCount`), facilities, and images while preserving existing `bookings`, `ratings`, `starRating`, and `ratingCount`. |
| `PATCH` | `/api/my-hotels/:hotelId/availability` | `verifyToken` | **Pause/Resume Availability & Quick Rate Update.** Allows the owner to toggle `isAvailable`, `pricePerNight`, or `totalRooms`. |
| `DELETE` | `/api/my-hotels/:hotelId` | `verifyToken` | **Delete Hotel Property.** Enforces ownership and blocks deletion (`409 Conflict`) if the property has active upcoming bookings. |

### 4.5 Hotel Owner Dashboard & Financial Analytics (`/api/owner`)

| Method | Endpoint | Auth | Purpose & Functioning |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/owner/overview` | `verifyToken` | **Owner Dashboard Overview.** Aggregates KPIs across all properties owned by `req.userId`: `totalProperties`, `activeProperties`, `totalBookings`, `upcomingCheckIns`, `upcomingCheckOuts`, `bookingStatusBreakdown`, `financials` (Gross Booking Value, Customer Payments, Refunds, 10% Platform Fees, 90% Net Owner Earnings, Stripe Connect Payout status), 12-month trends, and `propertyPerformance` (with live remaining capacity and ratings). |
| `GET` | `/api/owner/bookings` | `verifyToken` | **Filterable & Paginated Owner Bookings.** Supports filtering by `hotelId` (with ownership verification), `status`, `paymentStatus`, `startDate`, `endDate`, guest `search` (name/email/booking ID), `sortBy`, `page`, and `limit`. |
| `GET` | `/api/owner/bookings/:hotelId/:bookingId` | `verifyToken` | **Single Booking Detail & Audit Trail.** Returns full guest details, payment breakdown, and `statusHistory`. |
| `PATCH` | `/api/owner/bookings/:hotelId/:bookingId/status` | `verifyToken` | **Update Reservation Lifecycle Status.** Transitions booking between `confirmed`, `checked_in`, `completed`, and `cancelled` with audit logging. |
| `POST` | `/api/owner/bookings/:hotelId/:bookingId/cancel` | `verifyToken` | **Owner Cancellation & Stripe Refund.** Cancels a guest reservation, optionally triggers a Stripe refund, zeroes out owner earnings for refunded bookings, and restores hotel guest capacity. |
| `GET` | `/api/owner/analytics` | `verifyToken` | **Time-Series Revenue Analytics.** Computes `daily` (30d), `weekly` (12w), or `monthly` (12m) revenue & booking series plus property-wise occupancy rates. |
| `GET` | `/api/owner/transactions` | `verifyToken` | **Stripe Transaction & Settlement Ledger.** Lists payment and refund ledger entries with `paymentIntentId`, `grossAmount`, `platformFee`, `ownerEarnings`, and `refundAmount`. |
| `GET` | `/api/owner/reports/csv` | `verifyToken` | **Financial CSV Report Export.** Streams a CSV financial settlement report with summary totals and line-item booking records. |

---

## 5. Detailed Full-Stack Design & Engineering Notes

### 5.1 Role-Based Architecture (`user` vs. `owner`)
- **Dual Registration Flows (`Register.tsx` & `/api/users/*`)**:
  - **Normal Users (`role: "user"`)** register with `firstName`, `lastName`, `email`, `phone`, and `password`. They see **My Bookings** in the navigation bar and can book and rate hotels.
  - **Hotel Owners (`role: "owner"`)** register with their personal/business details **plus** their first hotel property (`hotelName`, full address, `pricePerNight`, `adultCount` & `childCount` capacity limits, `facilities`, and optional photos). Upon registration or login, owners are routed directly to `/owner-dashboard`, and **My Bookings** is hidden (`Header.tsx` + `GuestOnlyRoute` in `App.tsx`).

### 5.2 Dynamic Guest Capacity Limit Engine
- Instead of static room counters that ignore overlapping dates, each hotel defines a **Max Adults Capacity Limit** (`adultCount`) and **Max Children Capacity Limit** (`childCount`).
- Whenever a hotel is searched (`GET /api/hotels/search`), viewed (`GET /api/hotels/:id`), prepared for payment (`POST .../payment-intent`), or booked (`POST .../bookings`), `computeRemainingCapacity` inspects all non-cancelled bookings whose `[checkIn, checkOut)` interval overlaps the requested stay (`booking.checkIn < requestedCheckOut && booking.checkOut > requestedCheckIn`) and subtracts their `adultCount` and `childCount`.
- When a booking is confirmed, remaining capacity immediately decreases; when a booking is cancelled or refunded, capacity is automatically restored.

### 5.3 Live Guest Rating System
- Hotel owners cannot set or inflate their own star rating when creating or editing a hotel (`starRating` starts at `0`).
- Logged-in normal users can rate any hotel (1–5 stars + review comment) from the Hotel Detail page (`Detail.tsx`) or `MyBookings.tsx`.
- Each user has at most one rating entry per hotel in `hotel.ratings` (submitting again updates their existing review), and the backend immediately recalculates the weighted average `starRating` and `ratingCount`.

### 5.4 Stripe Payment Verification & Indian Regulation Compliance
- **Server-Side Price Integrity**: The backend never trusts client-supplied prices. `POST /api/hotels/:hotelId/bookings/payment-intent` computes `totalCost = hotel.pricePerNight * nights` on the server and embeds `hotelId` and `userId` in Stripe `PaymentIntent` metadata.
- **RBI / Stripe India Compliance**: Indian export and domestic card regulations require customer name, phone, and billing address (`line1`, `city`, `state`, `postal_code`, and 2-letter ISO `country` code) during `stripe.confirmCardPayment`. `BookingForm.tsx` collects and validates the guest's phone number and billing address, converts country names to ISO 3166-1 alpha-2 codes (`toIsoCountryCode`), and passes them in `payment_method.billing_details`.
- **Idempotency & Replay Prevention**: Before saving a booking, the backend checks `Hotel.findOne({ "bookings.paymentIntentId": paymentIntentId })` and uses an atomic `$ne` filter on `findOneAndUpdate` so a `PaymentIntent` can never be used twice.

### 5.5 Security & Resilience Engineering
- **Authentication**: JWT tokens are stored exclusively in `HttpOnly`, `SameSite` cookies (`auth_token`), preventing XSS token theft.
- **NoSQL Injection & XSS Hardening**: Custom `mongoSanitizeMiddleware` strips `$` operators and dotted keys from `req.body`, `req.query`, and `req.params`; regex metacharacters in search queries are escaped with `escapeRegex`; and security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`) are applied globally.
- **MongoDB Atlas DNS Resilience**: `backend/src/index.ts` configures public DNS resolvers (`8.8.8.8`, `8.8.4.4`, `1.1.1.1`) for reliable `mongodb+srv://` SRV/TXT lookup across restrictive ISP routers and automatically drops legacy erroneous unique indexes (`firstName_1`, `lastName_1`, `password_1`) on startup.

