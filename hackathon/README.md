# MarketIntel.AI — Enterprise Decision Intelligence Platform

MarketIntel.AI is an enterprise-grade financial analytics dashboard and AI-driven business intelligence platform. It has been transformed from a single-file prototype into a modular, production-ready full-stack application.

---

## 🚀 Key Features

1. **Enterprise-Grade UI/UX**:
   - Modern glassmorphism themes with soft shadows and professional gradients.
   - Smooth animations, loading skeletons, responsive widgets, and transition animations.
   - Light/Dark mode toggling with automatic Chart.js color palette swaps.
   - Collapsible navigation sidebar and full mobile/tablet responsive layouts.

2. **Secure Role-Based Authentication**:
   - Register, Login, Logout, Remember Me, Forgot Password, and auto session timeouts.
   - Role-Based Access Control (RBAC) supporting:
     - `Admin` & `Owner`: Full access to settings, databases, reports, and ledger deletes.
     - `Manager`: Add/edit ledger records and configure settings (cannot change legal profile parameters).
     - `Employee`: Read-only insights with capability to insert raw transaction entries.
   - Powered by Supabase Auth (with a client-side localStorage session simulator fallback).

3. **Real-time Synchronization Database**:
   - Syncs expenses ledger, user profiles, goals, chat histories, and system variables in real time.
   - Integrates with Supabase (PostgreSQL / Firestore style client) or transparently falls back to an offline localStorage database.

4. **ChatGPT-Style AI Assistant & Analytics**:
   - Streaming chatbot interface with message timestamps, clear chat, and query templates.
   - Deep business diagnostics (Summary, Evidence calculations, Impact analysis, Actions, Expected savings, tables, and priority rankings).
   - Real-time Gemini API integration (users can enter their key in Settings for live queries).

5. **Analytical Dashboards & Cash Projections**:
   - Dynamic Chart.js visualizations showing Actuals vs. AI Forecast run-rates.
   - Predictive cash flow windows (Tomorrow, Weekly, Monthly forecast margins).
   - Anomaly detection warning engines mapping out cost concentrations.

6. **Expenses & OCR Receipts Scanner**:
   - Ledger CRUD and filters (search matching, category groupings, date ranges).
   - Mock OCR receipt upload scanner parsing amounts, titles, and dates instantly.
   - PDF/Print Strategic Audit compilers and spreadsheet CSV/Excel file exporters.

---

## 📂 Project Structure

```
MarketIntel-AI/
│
├── index.html                  # Main Web Shell & Auth Panels
│
├── css/
│     ├── style.css             # Theme variables, resetting, layout overrides
│     ├── dashboard.css         # Dashboard layout, KPI grids, live cards
│     ├── components.css        # Modals, chat bubbles, skeleton states, buttons
│     ├── animations.css        # Keyframes, fade-ins, loading indicators
│     └── responsive.css        # Custom mobile/tablet media queries
│
├── js/
│     ├── app.js                # Core controller, onboarding, routing, bootstraps
│     ├── dashboard.js          # Dashboard workspace widgets rendering & recent logs
│     ├── charts.js             # Chart.js initialization and dynamic rendering
│     ├── expenses.js           # Expense ledger CRUD, OCR loading, CSV exports
│     ├── ai.js                 # Chatbot core, markdown renderer, streaming print
│     ├── auth.js               # Supabase auth + simulator, RBAC role restrictions
│     ├── forecast.js           # Cash flow projection grids, health scores
│     ├── reports.js            # Strategic print-preview report generators
│     ├── profile.js            # Profiles syncing, Base64 image files uploads
│     ├── settings.js           # Supabase keys updates, telemetry checkers
│     ├── language.js           # Translation dictionaries & language updates
│     ├── storage.js            # Database engine: Supabase Client + local DB fallback
│     └── utils.js              # Helpers: form sanitizers, formatters, validation
│
├── README.md                   # System documentation (This file)
└── LICENSE                     # MIT License
```

---

## ⚙️ Installation & Setup

1. **Locally Running**:
   - Double-click `index.html` to run in any modern web browser.
   - The application will boot immediately using the **LocalStorage Simulator Mode**. All authentication and database operations will function locally.

2. **Supplying Cloud Database (Supabase)**:
   - Create a project on [Supabase](https://supabase.com/).
   - In your database, create an `expenses` table with the following schema:
     ```sql
     create table expenses (
         id text primary key,
         title text not null,
         category text not null,
         amount double precision not null,
         date date not null,
         industry text not null,
         created_at timestamp with time zone default timezone('utc'::text, now()) not null
     );
     ```
   - Go to your Supabase project API settings, copy the **Project URL** and **Anon API Key**.
   - Open MarketIntel.AI, navigate to the **Control Matrix** (Settings) tab, insert the URL and Key under "Supabase Configuration", and click "Save Config Matrix".

3. **Gemini Live AI Configuration**:
   - Obtain a Gemini API Key from Google AI Studio.
   - Navigate to the **Control Matrix** (Settings) tab, enter the key in the "Google Gemini API Key" box, and click save. The AI Chatbot will now utilize the live Gemini 1.5 Flash LLM to analyze your business metrics.

---

## 🔑 Default Accounts (For Local Sandbox Mode)

You can log in immediately using the following credentials:
- **Admin**: `admin@bistro.ai` (Password: `password123`)
- **Owner**: `owner@bistro.ai` (Password: `password123`)
- **Manager**: `manager@bistro.ai` (Password: `password123`)
- **Employee**: `employee@bistro.ai` (Password: `password123`)

---

## ⚖️ License

Distributed under the MIT License. See `LICENSE` for more information.
