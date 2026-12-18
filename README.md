<div align="center">

# BestBookingApp

### A Full-Stack Hotel Discovery, Booking, and Property Owner Management Platform

**Search stays, explore hotel details, book with Stripe, manage listings, and operate your hospitality portfolio from the Hotel Owner Dashboard.**

[![Live Demo](https://img.shields.io/badge/Live-Demo-2ea44f?style=for-the-badge)](https://bestbooking.onrender.com/)

[![React](https://img.shields.io/badge/React-18-20232A?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4-404D59?logo=express)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)](https://www.mongodb.com/)
[![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?logo=playwright)](https://playwright.dev/)

</div>

---

## Live Demo

**Explore the deployed application:** [BestBookingApp — Live Website](https://bestbooking.onrender.com/)

---

## Overview

BestBookingApp is a full-stack hotel discovery, reservation, and property-owner management platform built with React, TypeScript, Node.js, Express, and MongoDB.

Visitors can search accommodation options, filter and sort hotel listings, explore individual hotel details, and book stays using Stripe PaymentIntents. Authenticated users can manage their personal bookings (`My Bookings`), manage their hotel listings (`My Hotels`), and access a comprehensive **Hotel Owner Dashboard** (`/owner-dashboard`) with real-time property performance, reservation management, revenue analytics, transaction history, and downloadable CSV financial reports.

---

## Features

- **Hotel Search & Filtering:** Search by destination, check-in/check-out dates, and guest capacity; refine results by max price, star rating, hotel type, and facilities; sort by star rating or nightly price.
- **Booking & Stripe Payment Verification:** Server-side price calculation, overlapping reservation conflict detection, duplicate payment prevention, and backend Stripe PaymentIntent status/amount/currency/metadata verification.
- **Customer Booking Management:** View personal reservations, booking status badges, and cancel eligible upcoming bookings.
- **Hotel Owner Dashboard (`/owner-dashboard`):**
  - **Overview:** Portfolio KPIs (total properties, active/paused listings, total bookings, upcoming check-ins/check-outs, gross booking value, customer payments, refunds, platform fees, net owner earnings), 12-month revenue chart, and property-wise performance table.
  - **Booking Management:** Search and filter bookings across owned properties, inspect guest details and status audit trails, update booking statuses (`confirmed` → `checked_in` → `completed`), and process owner cancellations with Stripe refunds.
  - **Properties:** View property-level occupancy and revenue metrics, pause/resume property availability, edit details, or delete properties without active upcoming bookings.
  - **Revenue & Financial Analytics:** Daily, weekly, and monthly revenue breakdowns clearly distinguishing Customer Payments, Gross Booking Revenue, Refunds, Platform Fees (10%), Net Owner Earnings, and Actual Stripe Transfers/Payouts, plus downloadable CSV reports.
  - **Transaction History:** Full ledger of Stripe `PaymentIntent` references, charges, refunds, and payout settlement status.
  - **Account Settings:** Update owner profile, hospitality company name, phone contact, password, and review Stripe Connect payout requirements.
- **Security Hardening:** HTTP-only JWT cookies, NoSQL operator sanitization, regex-escaped search queries, rate limiting, security headers, strict ownership/IDOR checks, and public PII redaction.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Query, React Router v6 |
| Styling and UI | Tailwind CSS, Headless UI, React Icons, AOS |
| Forms | React Hook Form, React Datepicker |
| Backend | Node.js, Express, TypeScript, Express Validator |
| Database | MongoDB, Mongoose |
| Authentication | JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser` |
| Image Management | Cloudinary, Multer |
| Payments | Stripe (`stripe`, `@stripe/react-stripe-js`, `@stripe/stripe-js`) |
| Testing | Playwright (`@playwright/test`) |

---

## Project Structure

```text
BestBookingApp/
├── frontend/
│   ├── .env.example
│   └── src/
│       ├── components/
│       │   ├── OwnerDashboard/  # Overview, Bookings, Properties, Analytics, Transactions, Settings tabs
│       │   └── ...              # Header, SearchBar, Filters, Pagination, Cards, Toast
│       ├── contexts/            # AppContext (Auth/Toast/Stripe) & SearchContext
│       ├── forms/               # BookingForm, GuestInfoForm, ManageHotelForm
│       └── pages/               # Home, Search, Detail, Booking, MyBookings, MyHotels, OwnerDashboard
│
├── backend/
│   ├── .env.example
│   └── src/
│       ├── middleware/          # Auth (JWT), RateLimiter, Security/Sanitization, ErrorHandler
│       ├── models/              # User & Hotel (with embedded Bookings & MongoDB indexes)
│       ├── routes/              # auth, users, hotels, my-hotels, my-bookings, owner-dashboard
│       └── shared/              # Shared TypeScript types
│
├── e2e-tests/
│   ├── .env.example
│   └── tests/                   # Backend API, Frontend UI, and E2E Playwright specs
│
└── TESTING.md                   # Complete testing setup and execution guide
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ or v20+ LTS) and npm
- MongoDB database (local or MongoDB Atlas)
- Cloudinary account for hotel image uploads
- Stripe account (Test mode keys `sk_test_...` and `pk_test_...`)

### 1. Configure the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
MONGODB_CONNECTION_STRING=mongodb://127.0.0.1:27017/best-booking-app
JWT_SECRET_KEY=replace_with_a_strong_32_byte_random_secret_key
COOKIE_SAME_SITE=lax
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
STRIPE_API_KEY=sk_test_your_stripe_secret_key
```

Start the backend development server:

```bash
npm run dev
```

### 2. Configure and Start the Frontend

```bash
cd frontend
npm install
cp .env.example .env
```

Fill in `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_STRIPE_PUB_KEY=pk_test_your_stripe_publishable_key
```

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Build for Production

```bash
cd frontend
npm run build

cd ../backend
npm run build
npm start
```

### 4. Testing

See [TESTING.md](./TESTING.md) for complete instructions on configuring and running the Backend API, Frontend UI, and End-to-End Playwright test suites.

---

## Author

**Pragyan Chetia**

- GitHub: [@pragyanchetia](https://github.com/pragyanchetia)
- Live Project: [BestBookingApp](https://bestbooking.onrender.com/)
