# SAGE Frontend

SAGE Frontend is the Next.js operator dashboard and control terminal for the [SAGE](../sage) (**Scalping Algorithm with Guided Entries**) automated Binance Futures trading engine. It provides authenticated account management, encrypted Binance API key storage, TOTP two-factor authentication, live bot telemetry, TradingView-style charting, backtest analytics with PDF audit export, fee ledgers, and superuser fleet inspection.

---

## Features

- **Authentication & Two-Factor Security (`lib/nextauth.ts`, `app/actions/twofa.actions.ts`, `/verify-2fa`):**
  - Email/UID + bcrypt password credentials sign-in with brute-force lockout (`5` failed attempts -> `15` minute lock).
  - Google OAuth sign-in and account linking via `ConnectedAccounts`.
  - Google Authenticator TOTP 2FA (`otplib` + `qrcode`) with AES-256-GCM encrypted secrets, 8 single-use SHA-256 hashed recovery codes, and JWT session verification enforcement across protected layouts.
- **Live Bot Dashboard & Operator Inspection (`/dashboard`, `/inspect/[botid]`, `section/UserDashboard.tsx`):**
  - Polls the SAGE backend heartbeat every 3 seconds (`LOAD_INTERVAL` in `constants.ts`) for live wallet balance, bot status, active positions (unrealized PnL, ROE, mark price, liquidation buffer), and streaming execution logs (`components/LogTerminal.tsx`).
  - Interactive candlestick & volume chart (`components/TradingViewChart.tsx` via `lightweight-charts`) with active position price lines and trade markers.
  - Real-time operational controls: pause/resume trading (`halt`), restart bot (`restart`), and force-close active positions (`forceClose`) with confirmation modals (`components/ConfirmationModal.tsx`).
- **Strategy, Risk & Execution Configuration (`/settings`, `/user-settings`):**
  - Configure primary and secondary trading pairs (`DEFAULT_ASSET_PAIRS`, `DEFAULT_SECONDARY_PAIRS`), leverage, strategy assignment, `AvoidLiquidation`, `TPTrailing`, and `Sandbox` / `Demo` / `Live` execution modes.
  - Manage encrypted Binance Futures API key pairs (`AES-256-GCM` via `lib/encryption.ts`), account passwords, and 2FA setup/rotation.
- **Backtest Analytics & PDF Audit Export (`/backtest`, `lib/pdfGenerator/backtest.ts`):**
  - Browse daily/historical `Backtests` runs synced from the SAGE backend, compare ranked strategies across win rate, profit factor, drawdown, and long/short breakdowns (`CustomLineChart`, `CustomBarChart`, `CustomPieChart`).
  - Apply a ranked strategy directly to a bot profile (with active-position force-close guard) and export A4 performance audit reports to PDF via `jsPDF`.
- **Trade History & Service Fee Ledgers (`/trades`, `/trades/[botid]`, `/fees`, `/fees/[botid]`):**
  - Filterable historical trade execution ledger separated by active mode (`LIVE`, `DEMO`, `SANDBOX`) with gross/net PnL, commissions, win rate, and service fees.
  - Platform service-fee balance overview and TRC20 settlement transaction history (`BinanceWithdrawalStatus`).
- **Superuser Fleet Management (`/fleet`, `/create`):**
  - `SUPER` operator directory with live multi-bot heartbeat aggregation (`allHeartbeats`), status filtering (`live`, `demo`, `sandbox`, `halted`, `inactive`, `forced`), global realized profit metrics, `SUKillSwitch` toggle, API key deletion, and new operator provisioning.

---

## Tech Stack

- **Framework:** Next.js `16.3.5` (App Router) & React `19.2.8`
- **Language:** TypeScript `^5`
- **Styling:** Tailwind CSS `^4`, `lucide-react`, `motion`
- **Authentication:** NextAuth (`^4.24.15`, JWT sessions, Credentials + Google OAuth), `bcrypt`, `otplib`, `qrcode`
- **Database:** MongoDB + Mongoose (`^9.10.1`)
- **Charts & Reporting:** `lightweight-charts` (`^5.2.1`), `recharts` (`^3.10.1`), `jspdf` (`^4.2.1`)

---

## Project Structure

```text
sage-frontend/
├── app/
│   ├── actions/                       # Next.js Server Actions ("use server")
│   │   ├── backtest.actions.ts        # Fetch ranked backtest summaries from MongoDB
│   │   ├── server.actions.ts          # Authenticated RPC proxy & ping to SAGE backend
│   │   ├── trades.actions.ts          # Trade queries, daily analytics, & SUPER stats
│   │   ├── transactions.actions.ts    # Fee withdrawal transaction ledger queries
│   │   ├── twofa.actions.ts           # TOTP setup/rotation, disable, & code verification
│   │   └── user.actions.ts            # User CRUD, key encryption/deletion, mode & kill switch
│   ├── api/
│   │   └── auth/[...nextauth]/route.ts # NextAuth GET/POST route handler
│   ├── Auth/
│   │   └── Callback/                  # OAuth callback status & redirect handler
│   │       ├── AuthCallbackClient.tsx
│   │       └── page.tsx
│   ├── backtest/                      # Backtest leaderboard, analytics & PDF export
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── create/                        # SUPER-only user & bot provisioning screen
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── dashboard/                     # Authenticated operator live trading terminal
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── fees/                          # Operator & SUPER-scoped fee/transaction ledgers
│   │   ├── [botid]/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── fleet/                         # SUPER-only multi-bot fleet directory & controls
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── inspect/[botid]/               # SUPER-only live dashboard inspection per BotID
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── settings/                      # Bot strategy, mode, risk, & Binance API key settings
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── trades/                        # Operator & SUPER-scoped trade history
│   │   ├── [botid]/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── user-settings/                 # Password management & 2FA authenticator setup
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── verify-2fa/                    # TOTP / recovery-code verification gate
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── AuthProvider.tsx               # Client NextAuth SessionProvider & useAuth() context
│   ├── favicon.ico
│   ├── globals.css                    # Tailwind v4 imports & dark terminal scrollbars
│   ├── layout.tsx                     # Root HTML layout & metadata
│   └── page.tsx                       # Login entry point (redirects authenticated users)
├── components/
│   ├── ConfirmationModal.tsx          # Reusable danger/warning/info action modal
│   ├── CustomBarChart.tsx             # Recharts interactive metric bar chart
│   ├── CustomLineChart.tsx            # Recharts area/line PnL chart
│   ├── CustomPieChart.tsx             # Recharts donut/pie breakdown chart
│   ├── LogTerminal.tsx                # Filterable, copyable live bot log viewer
│   └── TradingViewChart.tsx           # lightweight-charts candlestick + volume + markers
├── lib/
│   ├── pdfGenerator/
│   │   └── backtest.ts                # jsPDF multi-page A4 backtest audit generator
│   ├── authorizer.ts                  # Account lock & active-status guard
│   ├── encryption.ts                  # Server-only AES-256-GCM encrypt/decrypt helpers
│   ├── mongoose.ts                    # Cached MongoDB connection helper
│   ├── nextauth.ts                    # NextAuth config (Credentials, Google, JWT/2FA callbacks)
│   └── serverUtils.ts                 # bcrypt hashing & atomic failed-attempt lockout
├── schema/                            # Mongoose models matching the SAGE backend collections
│   ├── backtest.ts                    # BacktestModel ("Backtests" collection)
│   ├── trades.ts                      # TradesModel ("Trades" collection)
│   ├── transactions.ts                # TransactionModel ("Transactions" collection)
│   └── users.ts                       # UserModel ("Users" collection)
├── section/                           # Feature page views & shared layout sections
│   ├── FeesPage.tsx                   # Fee & transaction ledger view
│   ├── Footer.tsx                     # Terminal footer
│   ├── FullScreenLoading.tsx          # Loading overlay
│   ├── LoginPage.tsx                  # Sign-in screen with backend ping indicator
│   ├── UserDashboard.tsx              # Live dashboard & bot control panel
│   └── UserTrades.tsx                 # Trade history & performance metrics view
├── types/
│   ├── global.d.ts                    # Global Mongoose connection cache declaration
│   └── next-auth.d.ts                 # Extended NextAuth Session, User, & JWT types
├── constants.ts                       # SERVER_ADDRESS, error codes, pairs, intervals, version
├── eslint.config.mjs                  # ESLint configuration (Next.js core-web-vitals + TS)
├── interfaces.ts                      # Shared runtime, strategy, heartbeat, & backtest types
├── next.config.ts                     # Next.js configuration
├── package.json                       # Dependencies & npm scripts
├── postcss.config.mjs                 # Tailwind CSS v4 PostCSS plugin config
├── tsconfig.json                      # TypeScript compiler configuration (@/* path alias)
├── utils.ts                           # Formatting, ID generators, & ConstructAnalytics()
├── AGENTS.md                          # AI coding agent architecture & invariants guide
├── CLAUDE.md                          # Claude Code entrypoint referencing AGENTS.md
└── README.md                          # Project overview
```

---

## Routes & Access Control

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Sign-in page (`LoginPage`) with backend online/offline check; redirects authenticated sessions |
| `/verify-2fa` | Authenticated (pending 2FA) | 6-digit TOTP or recovery-code challenge before accessing terminal routes |
| `/dashboard` | User & Superuser | Live bot telemetry, candlestick chart, active positions, logs, and controls |
| `/settings` | User & Superuser | Strategy, symbol/secondary symbol, leverage, risk toggles, mode switch, and Binance API keys |
| `/user-settings` | User & Superuser | Password change and Google Authenticator 2FA enable/rotate/disable |
| `/backtest` | User & Superuser | Historical backtest leaderboard, analytics, strategy application, and PDF export |
| `/trades` | User & Superuser | Personal trade history and PnL/commission/win-rate metrics |
| `/fees` | User & Superuser | Personal unpaid service fees and withdrawal transaction history |
| `/fleet` | `SUPER` only | Multi-bot fleet monitor, global realized PnL, kill switches, and key management |
| `/create` | `SUPER` only | Provision new user/bot operator accounts and initial encrypted API keys |
| `/inspect/[botid]` | `SUPER` only | Inspect and control a specific operator's live dashboard |
| `/trades/[botid]` | `SUPER` only | Inspect trade history for a specific `BotID` |
| `/fees/[botid]` | `SUPER` only | Inspect fee statements and transactions for a specific `BotID` |

---

## Environment & Configuration

Create a `.env` or `.env.local` file in the project root (see `.env.example` for local shape):

```env
MONGODB_ACCESS="mongodb+srv://<username>:<password>@<cluster>/<database>"
ENCRYPTION_KEY="<64-character-hex-string>"
NEXTAUTH_SECRET="<random-secret-string>"
NEXTAUTH_URL="http://localhost:3000"
TZ="Asia/Karachi"

# Optional: required only if Google OAuth sign-in / linking is enabled
GOOGLE_CLIENT_ID="<google-oauth-client-id>"
GOOGLE_CLIENT_SECRET="<google-oauth-client-secret>"
```

> [!IMPORTANT]
> **CRITICAL REQUIREMENT:** `ENCRYPTION_KEY` **must exactly match** the 32-byte (64-character hex) AES-256-GCM key configured in the `sage` backend's `.env`. Both applications read and write encrypted `APIKeys` and `TwoFA.TwoFactorSecret` documents in the shared MongoDB `"Users"` collection.

---

## Requirements & Usage

- **Node.js** (v20+) and **npm**
- **MongoDB** (shared database with the `sage` backend)
- **SAGE Backend** running on `http://localhost:3001` (`SERVER_ADDRESS` in `constants.ts`) for live heartbeats, strategies, candles, and bot control actions

```bash
npm install        # Install dependencies
npm run dev        # Start Next.js development server (http://localhost:3000)
npm run lint       # Run ESLint checks
npx tsc --noEmit   # Run TypeScript type checks
npm run build      # Build production bundle
npm run start      # Start production server
```

---

[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-red.svg)](LICENSE)
# SAGE - Proprietary Software License

**Copyright (c) 2025–2026 Ali A. Wains. Developed under WayneDev**

All rights reserved.

This software, source code, strategies, backtesting engines, and associated documentation files (collectively, the "Software") are licensed for **personal, educational, and non-commercial evaluation use only**.

### 1. Grant of License & Restrictions

You are **NOT permitted** to:
- Modify, adapt, alter, or create derivative works from any part of this Software.
- Reverse engineer, decompile, disassemble, or extract trade secrets or algorithms from this Software.
- Redistribute, sell, sublicense, publish, rent, lease, or mirror this Software to any third party or publicly hosted repository.
- Deploy, run, or utilize this Software for commercial trading, proprietary funds, automated execution services, or profit-generating activities without explicit prior written authorization.

### 2. Financial & Trading Disclaimer

- **No Investment Advice:** This Software is built strictly for personal research and algorithmic backtesting purposes. Nothing contained in this codebase constitutes financial, investment, legal, or tax advice.
- **Trading Risks:** Cryptocurrency and financial market trading carry substantial risks of capital loss. You acknowledge that automated trading execution, backtest results, indicators, and strategy logic can yield unexpected trading behavior, slippage, API execution delays, or complete capital loss.

### 3. Disclaimer of Warranty & Limitation of Liability

- **AS IS Provision:** This Software is provided "AS IS", without warranty of any kind, express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, non-infringement, accuracy, or operational uptime.
- **Limitation of Liability:** In no event shall the author or copyright holders be held liable for any direct, indirect, incidental, special, exemplary, or consequential damages (including financial losses, trading losses, loss of profits, system outages, or data loss) arising out of or in connection with the use or inability to use this Software.

### 4. Support & Modifications

The author maintains no obligation to provide maintenance, technical support, bug fixes, updates, or modifications for this Software.

### 5. Commercial Licensing Requests

To request authorization for commercial deployment, institutional integration, strategic partnership, or custom licensing, please contact:

**Contact:** alimalikwayne@gmail.com
