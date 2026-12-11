<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# SAGE Frontend - AI Architecture & Development Guide

Welcome, AI Agent. This document provides the architectural, schema, security, and backend-integration context for **sage-frontend** — the Next.js 16 operator dashboard and control terminal for the **SAGE** (**Scalping Algorithm with Guided Entries**) trading engine (`../sage`).

> **Important:** Keep the `<!-- BEGIN:nextjs-agent-rules --> ... <!-- END:nextjs-agent-rules -->` block at the top of this file intact; `next dev` regenerates it automatically and `CLAUDE.md` imports `@AGENTS.md`.

---

## 1. System Overview & Backend Integration

`sage-frontend` is a Next.js `16.3.5` (App Router) + React `19.2.8` + TypeScript + Tailwind CSS v4 web application (`TERMINAL_VER = "v1.2.0"` in `constants.ts`). It operates alongside the `sage` Node.js/Express trading engine in two ways:

1. **Shared MongoDB Database (`lib/mongoose.ts`):**
   - Connects via `process.env.MONGODB_ACCESS` (note the backend uses `MONGODB_CONNECT_URI` for the same cluster/database).
   - Reads and writes `"Users"`, `"Trades"`, `"Transactions"`, and `"Backtests"` collections directly from Next.js Server Actions (`app/actions/*.ts`) and NextAuth (`lib/nextauth.ts`).
2. **Server-Side HTTP Control Proxy (`app/actions/server.actions.ts`):**
   - Client components never call the backend directly. All runtime bot commands pass through the `"use server"` `server(data, method)` or `pingServer()` actions targeting `SERVER_ADDRESS = "http://localhost:3001"` (`constants.ts`, matching `SERVER_PORT = 3001` in `sage/configs.ts`).
   - `server()` resolves the authenticated session via `getSession()`, fetches the caller's `UserModel` document, and automatically injects `BotID: user.BotID` into every request payload (`modData`).
   - **GET requests** used by the frontend: `ping`, `getStrategies`, `reloadBot` (`targetBot`).
   - **POST requests** used by the frontend: `heartbeat`, `getHistoricalCandles` (`value: symbol`), `getStrategy`, `forceClose` (`value: symbol | "all"`), `halt` (`value: boolean`), `restart`, `allHeartbeats` (`SUPER` only).
   - When `targetBot !== BotID`, the `sage` backend (`index.ts`) enforces `AccountType === "SUPER"`.

---

## 2. Directory Structure & File Responsibilities

```text
sage-frontend/
├── app/
│   ├── actions/                       # Server Actions ("use server") — DB + backend RPCs
│   │   ├── backtest.actions.ts        # getRecentBacktestSummary()
│   │   ├── server.actions.ts          # server(), pingServer() -> http://localhost:3001
│   │   ├── trades.actions.ts          # getRecentTrades(), generateDailyTradeAnalytics(), getUserTrades(), getOverallRealizedProfit(), getBotStats()
│   │   ├── transactions.actions.ts    # getTransactionsByTimeRange()
│   │   ├── twofa.actions.ts           # setupOrRotateTwoFactor(), disableTwoFactor(), verifyTwoFactorCode()
│   │   └── user.actions.ts            # getUserByEmail(), getUserByBotID(), getAllUsers(), updateUser(), createUser(), updateKillSwich(), updateUserDemoMode(), deleteAPIKey(), changePassword()
│   ├── api/auth/[...nextauth]/route.ts # NextAuth route handler
│   ├── Auth/Callback/                 # OAuth callback page & client query handler
│   ├── backtest/                      # Ranked backtest viewer, strategy apply, PDF export
│   ├── create/                        # SUPER-only operator & bot provisioning
│   ├── dashboard/                     # Authenticated user live trading dashboard
│   ├── fees/ & fees/[botid]/          # Unpaid fees & transaction settlement ledger
│   ├── fleet/                         # SUPER-only multi-bot fleet directory & controls
│   ├── inspect/[botid]/               # SUPER-only live dashboard for target BotID
│   ├── settings/                      # Bot config (strategy, pairs, leverage, mode, API keys)
│   ├── trades/ & trades/[botid]/      # Trade execution history & performance metrics
│   ├── user-settings/                 # Password change & Google Authenticator 2FA management
│   ├── verify-2fa/                    # 2FA TOTP / recovery-code verification screen
│   ├── AuthProvider.tsx               # SessionProvider + useAuth() context
│   ├── globals.css                    # Tailwind v4 base styles & dark scrollbar rules
│   ├── layout.tsx                     # Root layout & Geist fonts
│   └── page.tsx                       # Login page & session/2FA redirect gate
├── components/                        # Reusable UI & chart components
│   ├── ConfirmationModal.tsx
│   ├── CustomBarChart.tsx
│   ├── CustomLineChart.tsx
│   ├── CustomPieChart.tsx
│   ├── LogTerminal.tsx
│   └── TradingViewChart.tsx
├── lib/
│   ├── pdfGenerator/backtest.ts       # exportBacktestPdf() using jsPDF
│   ├── authorizer.ts                  # AuthorizeUser() lock & active status check
│   ├── encryption.ts                  # "server-only" AES-256-GCM encrypt()/decrypt()
│   ├── mongoose.ts                    # Global cached Mongoose connector
│   ├── nextauth.ts                    # authOptions & getSession()
│   └── serverUtils.ts                 # HashPassword() & handleFailedAttempt()
├── schema/                            # Mongoose schemas (shared MongoDB collections)
│   ├── backtest.ts                    # BacktestModel ("Backtests")
│   ├── trades.ts                      # TradesModel ("Trades")
│   ├── transactions.ts                # TransactionModel ("Transactions")
│   └── users.ts                       # UserModel ("Users")
├── section/                           # Large page-level client views
│   ├── FeesPage.tsx
│   ├── Footer.tsx
│   ├── FullScreenLoading.tsx
│   ├── LoginPage.tsx
│   ├── UserDashboard.tsx
│   └── UserTrades.tsx
├── types/
│   ├── global.d.ts                    # global.mongoose typing
│   └── next-auth.d.ts                 # Session, User, & JWT module augmentations
├── constants.ts                       # SERVER_ADDRESS, AUTH_ERROR*, pairs, lockout, TERMINAL_VER
├── interfaces.ts                      # Runtime, Strategy, Heartbeat, & Backtest TypeScript types
└── utils.ts                           # formatCurrency, formatPercent, IDs, ConstructAnalytics()
```

---

## 3. Shared Schemas, Type Parity & Encryption Invariants

### Cross-Repo Type & Schema Parity
- **`interfaces.ts`** must remain structurally compatible with `sage/Interfaces.ts` and `sage/strategyInterface.ts` (`BotHeartbeat`, `HeartbeatActiveTrade`, `Candle`, `Position`, `Strategy`, `LifecycleRule`, `StrategyFilter`, `StrategyIndicators`, `StrategyCondition`, `SLCondition`, `Direction`, `Exchange`, `BinanceWithdrawalStatus`, `BacktestSummary`, `StrategyBacktestResult`, `BacktestTrade`).
- **Mongoose Collection Names (`schema/`):**
  - `schema/users.ts` -> `"Users"` (model `"user"`).
  - `schema/trades.ts` -> `"Trades"` (model `"trades"`). Queries in `trades.actions.ts` filter by `Exchange`: `user.Sandbox ? Exchange.SANDBOX : (user.Demo ? Exchange.DEMO : Exchange.LIVE)` and `isFilled: true`.
  - `schema/transactions.ts` -> `"Transactions"` (model `"transactions"`).
  - `schema/backtest.ts` -> `"Backtests"` (model `"backtests"`). Populated by the `sage` backend (`Backtester.ts` / `serverCron.ts`) and read by `backtest.actions.ts`.
  - Note: `SBBalanceModel` (`"Balances"` collection) is owned/updated on the backend (`sage/Schema/SBBalance.ts`); sandbox balance is surfaced to the frontend via `BotHeartbeat.Balance`.

### Encryption & Secret Sanitization Rules
1. **AES-256-GCM Compatibility (`lib/encryption.ts`):**
   - Marked `import "server-only"`. Requires `ENCRYPTION_KEY` as a 64-character hex string matching `sage/lib/encryption.ts` byte-for-byte.
   - Ciphertext format is `{ encrypted: string, iv: string, authTag: string }` (base64-encoded, 12-byte random IV).
   - Used for `APIKeys[].apiKey`, `APIKeys[].apiSecret`, and `TwoFA.TwoFactorSecret`.
2. **Never Leak Raw Secrets or Password Hashes to Client Components:**
   - All user queries in `app/actions/user.actions.ts` strip `Password` (`.select("-Password")`) and transform documents through `PlainUser(userData)`, which:
     - Masks `DecryptedSecret` with `"*".repeat(secret.length)` (or `SECRET_PLACEHOLDER`), never returning the plaintext API secret.
     - Strips `TwoFA.TwoFactorSecret` completely from `IUserInfoRuntime`.
   - `updateUser()` explicitly strips immutable/privileged fields (`_id`, `BotID`, `UID`, `AccountType`, `DemoStats`, `LiveStats`, `IsApproved`, `IsActive`, `Password`, `ConnectedAccounts`, `APIKeys`, `LockUntil`, `TwoFA`, `DecryptedAPIKeys`) from client-supplied payloads before `$set` updates, and only appends new API keys where `id === "new"` (enforcing at most one key per `isDemo` side and deduplicating keys).

---

## 4. Authentication, Authorization & 2FA Flow

### NextAuth (`lib/nextauth.ts`)
- Session strategy: `'jwt'`, `maxAge: SESSION_AGE` (`86400`s = 24 hours).
- **Credentials Login:** Accepts `Email` or `UID`, compares password via `bcrypt` (with timing-safe dummy hash compare if user is missing), enforces `LockUntil` and `AuthorizeUser()` (`LOC` / `INA`), and increments `FailedAttempts` via `handleFailedAttempt()` (`5` retries -> `15` min `LockUntil`).
- **Google OAuth:** Looks up `ConnectedAccounts` (`platform: "google"`, `providerAccountId`). If logged in as an existing user without Google linked, links the account and redirects to `/auth/callback?msg=GLINK...`; if unlinked and unauthenticated, redirects with `msg=GNL`.
  - *Caveat:* `lib/nextauth.ts` emits lowercase `/auth/callback?...` callback URLs while the route directory is `app/Auth/Callback/` (`page.tsx`). Keep case sensitivity in mind on Linux/production deployments.

### Two-Factor Authentication (`app/actions/twofa.actions.ts`, `app/verify-2fa/`)
- Setup/rotation (`setupOrRotateTwoFactor(rotate)`) generates a Base32 TOTP secret (`otplib`, issuer `"SAGE"`, 6 digits, 30s period), QR PNG data URL (`qrcode`), encrypts the secret with AES-256-GCM, and stores 8 SHA-256 hashed recovery codes (`XXXX-XXXX`).
- Verification (`verifyTwoFactorCode(code)`) accepts a 6-digit TOTP (`epochTolerance: 30`) or single-use recovery code (`crypto.timingSafeEqual`, spliced out on match), resets `FailedAttempts`, and sets a 60-second `TwoFA.TwoFactorVerifiedUntil` timestamp.
- The client then calls `useSession().update({ twoFactorVerified: true })`; the NextAuth `jwt()` callback checks `TwoFactorVerifiedUntil > Date.now()` in MongoDB, upgrades `token.twoFactorVerified = true`, and clears `TwoFactorVerifiedUntil`. Never trust client-supplied `twoFactorVerified: true` without the DB timestamp check.

### Route & Server Action Authorization
- **Server-Component Layout Guards (`app/*/layout.tsx`):**
  - Authenticated user routes (`dashboard`, `settings`, `user-settings`, `fees`, `trades`, `backtest`): redirect to `/` if `!user`, and redirect to `/verify-2fa` if `user.requiresTwoFactor && !user.twoFactorVerified`.
  - `SUPER` routes (`fleet`, `inspect/[botid]`, `fees/[botid]`, `trades/[botid]`): enforce `user.accountType === SUPER_USER_ROLE` (`"SUPER"`) + 2FA gate (`create/layout.tsx` enforces `SUPER` without the 2FA redirect).
- **Server Action Guards (`app/actions/*.ts`):**
  - Every action that reads/mutates user, trade, transaction, or backend state must call `getSession()` and verify ownership (`session.user.email === targetEmail` or `session.user.uid === botID`) or `session.user.accountType === SUPER_USER_ROLE` (`"SUPER"`).
  - Note: `backtest.actions.ts` (`getRecentBacktestSummary()`) currently queries `BacktestModel.find()` directly without a session check—preserve or tighten carefully if modifying.

---

## 5. UI, Charting & Reporting Conventions

- **Dark Terminal Theme (`app/globals.css`):** `#09090b` background, `#121214` card surfaces, `#27272a` borders, Geist Sans & Geist Mono fonts.
- **TradingView Chart (`components/TradingViewChart.tsx`):** Uses `lightweight-charts` (`^5.2.1`) with `CandlestickSeries`, `HistogramSeries` (volume), `createSeriesMarkers`, and `IPriceLine` overlays for active trade entry, liquidation, and take-profit levels. Note `TZ_OFFSET_SEC = 5 * 60 * 60` (`Asia/Karachi`, `+05:00`) is applied to bar timestamps.
- **Analytics & Recharts (`utils.ts`, `components/Custom*.tsx`):** `ConstructAnalytics(trades, days)` normalizes both `ITrades` and `BacktestTrade` arrays into cumulative PnL (`CustomLineChart`) and daily fee/net-PnL breakdown (`CustomBarChart`).
- **Backtest PDF Export (`lib/pdfGenerator/backtest.ts`):** `exportBacktestPdf({ summary, strategy, dayWiseData })` builds an A4 dark-themed audit report using `jsPDF` (`^4.2.1`) with `Asia/Karachi` formatted dates.
- **Mode Switching & Strategy Changes:** Changing `Demo` mode (`updateUserDemoMode`), deleting an active API key (`deleteAPIKey`), or applying a new strategy with open trades (`/backtest`) intentionally triggers `forceClose` (`value: "all"`) before `restart` / `reloadBot` on the backend so positions are never orphaned across strategies or API keys.

---

## 6. AI Development Workflows & Verification

- **Adding/Updating a Protected Route:** Create `app/<route>/layout.tsx` with `getSession()`, `requiresTwoFactor && !twoFactorVerified` -> `redirect('/verify-2fa')`, `SUPER_USER_ROLE` check if admin-only, and wrap children in `<AuthProvider user={user}>`.
- **Adding a Backend RPC:** Ensure the corresponding `GET`/`POST` handler exists in `../sage/index.ts`, update shared types in `interfaces.ts`, and call it via `server()` in `app/actions/server.actions.ts` (never `fetch` `localhost:3001` from client components).
- **Verification Commands (`package.json`):**
  - Dev server: `npm run dev` (`next dev`)
  - Lint: `npm run lint` (`eslint`)
  - Type check: `npx tsc --noEmit`
  - Production build: `npm run build` (`next build`)
  - Production server: `npm run start` (`next start`)
