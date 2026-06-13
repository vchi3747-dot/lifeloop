# Lyfelon — Complete Architecture & Documentation

**Application:** Lyfelon (Couple Copilot)  
**Type:** Private couple life dashboard (PWA + Android native)  
**Stack:** TanStack Start (SSR) + Supabase + Capacitor  
**Primary runtime:** Node.js with Bun package manager  

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Project Structure](#3-project-structure)
4. [Architecture Overview](#4-architecture-overview)
5. [Database Schema](#5-database-schema)
6. [Routing](#6-routing)
7. [State Management & Data Flow](#7-state-management--data-flow)
8. [Authentication & Authorization](#8-authentication--authorization)
9. [Design System & Theming](#9-design-system--theming)
10. [Core Feature Modules](#10-core-feature-modules)
11. [Realtime Subscriptions](#11-realtime-subscriptions)
12. [Push Notifications](#12-push-notifications)
13. [Build & Deployment](#13-build--deployment)
14. [Configuration Reference](#14-configuration-reference)

---

## 1. Project Overview

Lyfelon is a **private, shared command center** for couples. It provides a secure space where two partners can:

- **Life Management:** Track tasks, habits, wishes, reminders, important dates
- **Money Management:** Log expenses (income/expense), split bills, budget planning, EMI tracking, settlements
- **Communication:** Real-time messaging with read receipts and replies
- **Home Dashboard:** Quick overview with today's priorities, milestones, streaks, spending snapshot
- **Security:** PIN lock, biometric unlock (WebAuthn)
- **Vault:** Save important messages and information

The app is built as a **TanStack Start** SSR application with Supabase as the backend (auth, database, realtime, edge functions). It wraps as a native Android app via Capacitor.

---

## 2. Technology Stack

### Frontend
| Library | Purpose |
|---------|---------|
| **TanStack React Router** v7 | File-based routing with SSR support |
| **TanStack React Query** v5 | Server state management, caching, invalidation |
| **TanStack React Start** | Full-stack meta-framework (SSR, server functions, RSC-like) |
| **React 19** | UI framework |
| **TypeScript** | Type safety |
| **Tailwind CSS v4** | Utility-first styling |
| **shadcn/ui** | Accessible UI primitives (Radix-based) |
| **date-fns** | Date formatting and manipulation |
| **Zod** | Schema validation (shared client/server) |
| **Lucide React** | Icon library |
| **clsx + tailwind-merge** | Classname utilities |
| **Sonner** | Toast notifications |

### Backend / Infrastructure
| Service | Purpose |
|---------|---------|
| **Supabase** | Auth, PostgreSQL database, Realtime, Edge Functions |
| **PostgreSQL (via Supabase)** | Primary data store |
| **Supabase Realtime** | WebSocket-based live sync |
| **Supabase Edge Functions** | Serverless functions (push notifications) |
| **Capacitor** | Native Android wrapper |
| **FCM (Firebase Cloud Messaging)** | Push notifications on Android |
| **Cloudflare Pages** | Web deployment (via Wrangler) |

### Tooling
| Tool | Purpose |
|------|---------|
| **Bun** | Package manager and runtime |
| **Vite** | Build tool |
| **Wrangler** | Cloudflare Pages CLI |
| **ESLint** | Linting with flat config |

---

## 3. Project Structure

```
lifeloop/
├── public/                     # Static assets (manifest.json, sw.js, logo, icons)
├── src/
│   ├── components/             # React components
│   │   ├── ui/                 # shadcn/ui primitives (60+ components)
│   │   ├── Add*.tsx            # Dialog components for creating items
│   │   ├── *DetailDialog.tsx   # Detail/edit dialogs
│   │   ├── *Panel.tsx          # Main section panels (Home, Life, Chat, Profile)
│   │   ├── CalendarPanel.tsx   # Calendar with month/week/day views
│   │   ├── HabitTracker.tsx    # Habit tracking with streak calendar
│   │   ├── TimelinePanel.tsx   # Activity/milestone timeline
│   │   ├── ImportantDatesSection.tsx
│   │   ├── BudgetEditDialog.tsx
│   │   ├── CategoriesDialog.tsx
│   │   ├── SettleBillDialog.tsx
│   │   ├── SplashScreen.tsx, AppGate.tsx
│   │   └── ConfirmDelete.tsx
│   ├── hooks/
│   │   ├── use-dialog-back.ts  # Android back button handler for dialogs
│   │   └── use-mobile.tsx      # Mobile detection
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts       # Supabase browser client
│   │       ├── client.server.ts # Supabase server client (SSR)
│   │       ├── types.ts        # Generated Supabase types
│   │       ├── auth-attacher.ts # SSR auth cookie management
│   │       └── auth-middleware.ts # SSR auth middleware
│   ├── lib/
│   │   ├── app-store.tsx       # Global state context (currency, theme, auth, lock, PIN)
│   │   ├── auth.ts             # getCurrentUserId helper
│   │   ├── utils.ts            # cn() classname utility, toTitleCase()
│   │   ├── money.functions.ts  # Server functions: expenses, bills, budgets, EMIs, settlements
│   │   ├── tasks.functions.ts  # Server functions: CRUD + toggle for tasks
│   │   ├── reminders.functions.ts
│   │   ├── wishes.functions.ts
│   │   ├── habits.functions.ts
│   │   ├── dates.functions.ts  # Important dates CRUD
│   │   ├── categories.functions.ts # Expense categories (with defaults seed)
│   │   ├── chat.functions.ts   # Messages, seen tracking, push trigger
│   │   ├── couple.functions.ts # Profile, couple create/join/leave, invite codes, account delete
│   │   ├── vault.functions.ts  # Vault items CRUD
│   │   ├── notifications.functions.ts # Activity feed
│   │   └── push-notifications.ts # Capacitor push registration
│   ├── routes/                 # TanStack file-based routes
│   │   ├── __root.tsx          # Root layout with AppProvider, AppGate, theme
│   │   ├── index.tsx           # Main dashboard (Home/Chat/Life/Money/Profile)
│   │   ├── login.tsx           # Phone/OTP login + magic link
│   │   ├── onboarding.tsx      # Onboarding wizard (profile + couple)
│   │   ├── settings.tsx        # Settings page
│   │   ├── settings.profile.edit.tsx
│   │   └── privacy-policy.tsx
│   ├── routeTree.gen.ts        # Auto-generated route tree
│   ├── router.tsx              # Router configuration
│   ├── start.ts                # App entry point (createStartHandler)
│   └── styles.css              # Global styles, design tokens, themes, animations
├── supabase/
│   ├── config.toml             # Supabase local dev config
│   ├── functions/
│   │   └── send-chat-push/     # Edge function for push notification delivery
│   │       └── index.ts
│   └── migrations/             # 20+ SQL migration files
├── android/                    # Capacitor Android native project
├── capacitor.config.ts         # Capacitor configuration
├── vite.config.ts              # Main Vite config (SSR)
├── vite.config.staging.ts      # Staging Vite config
├── vite.config.web.ts          # Web-only Vite config
├── wrangler.jsonc              # Cloudflare Pages config
├── tsconfig.json
├── components.json             # shadcn/ui config
├── package.json
├── bun.lock / bunfig.toml      # Bun config
├── eslint.config.js
└── .prettierrc
```

---

## 4. Architecture Overview

### Application Flow

```
User → Browser/Native App
         ↓
    AppGate (auth guard, splash, lock screen, push registration)
         ↓
    __root.tsx (AppProvider, theme initialization)
         ↓
    Routes (login → onboarding → main dashboard)
         ↓
    Main Dashboard (index.tsx) → 5 tabs: Home, Chat, Life, Money, Profile
```

### Request Flow (Server Functions)

```
Browser → TanStack Start SSR
           ↓
    Server Functions (src/lib/*.functions.ts)
           ↓
    Zod Validation → Supabase Client
           ↓
    RLS Policies → PostgreSQL
           ↓
    Response → Browser (React Query cache)
```

### Realtime Flow

```
PostgreSQL Change → Supabase Realtime WebSocket
           ↓
    React Component (useEffect subscription)
           ↓
    queryClient.invalidateQueries() → UI re-render
```

---

## 5. Database Schema

The database is hosted on **Supabase PostgreSQL** with Row-Level Security (RLS) enabled on all tables. Every shared table has `couple_id`, `created_by`, `created_at`, `updated_by`, `updated_at` columns.

### Core Tables

#### `profiles`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK, references auth.users |
| phone | text | From auth |
| name | text | User's display name |
| dob | date | Date of birth |
| gender | enum | male, female, other, prefer_not_to_say |
| relationship_status | enum | married, unmarried |
| partner_label | enum | spouse, girlfriend, boyfriend, partner |
| partner_name | text | Partner's name (not joined) |
| avatar_url | text | Profile photo |
| couple_id | UUID | FK → couples, nullable |
| onboarded_at | timestamptz | Whether onboarding is complete |
| chat_status | text | Custom status message |

#### `couples`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| invite_code | text | Unique, 6-char alphanumeric |
| invite_expires_at | timestamptz | 7-day expiry |
| status | enum | pending, active |
| created_by | UUID | FK → auth.users |
| relation_started_on | date | "Together since" date |

#### `couple_members`
| Column | Type | Notes |
|--------|------|-------|
| couple_id | UUID | FK → couples |
| user_id | UUID | FK → auth.users |
| role | enum | initiator, partner |
| last_seen_at | timestamptz | Chat presence |
| PK | (couple_id, user_id) | Composite PK |

### Feature Tables

#### `tasks`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| title | text | Required |
| details | text | Optional description |
| priority | text | Low, Medium, High |
| owner_label | text | "You", "Partner", "Both" |
| due_date | date | Nullable |
| eta | text | "2 hours", "3 days", etc. |
| done | boolean | Default false |

#### `wishlist_items`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| title | text | Required |
| details | text | Description |
| priority | text | Low, Medium, High |
| due_date | date | Nullable |
| is_product | boolean | Whether it's a purchasable product |
| finances_arranged | boolean | Budget allocated |
| price | numeric | Product price |
| saved | numeric | Amount saved so far |
| done | boolean | Fulfilled status |

#### `reminders`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| title | text | Required |
| due_date | date | Required |
| lead_days | int | Days before to alert (0, 1, 3, 7) |
| done | boolean | |

#### `habits`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| name | text | Habit name |
| assigned_to | UUID | FK → auth.users, nullable (both) |
| completions | jsonb | `{ "user_id": ["2024-01-01", ...] }` |

#### `important_dates`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| title | text | Required |
| date | date | Required (annual recurrence inferred) |
| category | text | Relationship, Birthday, Family, etc. |
| notes | text | Optional |
| reminder_schedule | int | Days before reminder (0, 1, 3, 7, 14, 30) |
| active | boolean | Default true |

### Money Tables

#### `expenses`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| item_name | text | Required |
| category | text | References expense_categories |
| subcategory | text | Optional subcategory |
| amount | numeric | Positive value |
| paid_by_label | text | "You", "Partner", "Both" |
| spent_on | date | Transaction date |
| is_income | boolean | Income or expense |
| notes | text | Optional |

#### `bills`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| title | text | Required |
| amount | numeric | Total bill amount |
| due_day | int | Day of month (1-31) |
| share_a | numeric | User A's share ratio (0-1) |
| share_b | numeric | User B's share ratio (0-1) |
| paid_by_label | text | Who paid |
| notes | text | Optional |

#### `bill_settlements`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| from_label | text | Who paid |
| to_label | text | Who received |
| amount | numeric | Settlement amount |
| settled_on | date | Date of settlement |
| note | text | Optional |

#### `budgets`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| category | text | Budget category |
| subcategory | text | Optional subcategory |
| planned | numeric | Planned amount |
| spent | numeric | Auto-synced from expenses |
| period | text | "monthly" or "yearly" |

#### `emis` (Recurring Payments)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| title | text | Loan/subscription name |
| monthly | numeric | Amount per period |
| remaining_months | int | Payments remaining |
| total_months | int | Original total payments |
| next_due | date | Next payment date |
| owner_label | text | Who owns it |
| frequency | text | daily, weekly, monthly, every_2_months, etc. |

#### `expense_categories`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| name | text | Category name |

### Communication Tables

#### `messages`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| sender_id | UUID | FK → auth.users |
| body | text | Message content |
| reply_to_id | UUID | FK → messages (self) |

#### `notifications` / Activity Feed
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| actor_id | UUID | Who performed the action |
| entity | text | task, reminder, wish |
| entity_id | UUID | The item's UUID |
| action | text | created, completed, fulfilled, deleted, reopened |
| message | text | Human-readable description |

### Other Tables

#### `vault_items`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| couple_id | UUID | FK → couples |
| label | text | Display label |
| value | text | The stored content |
| category | text | "note", "chat", etc. |

#### `fcm_tokens` (managed via RPC)
Stores Firebase Cloud Messaging tokens for push notifications.

### Key Indexes
- `profiles(couple_id)`
- `expenses(couple_id, spent_on)`
- `notifications(couple_id, created_at desc)`
- `tasks(couple_id, done)`
- All tables indexed on `couple_id`

### RLS Strategy
- All tables use `couple_id = current_user_couple_id()` for SELECT/UPDATE/DELETE
- INSERT requires `couple_id = current_user_couple_id()` AND `created_by = auth.uid()`
- Helper functions: `current_user_couple_id()`, `is_couple_member()`
- Couple limit: trigger enforces max 2 members
- Profiles: can SELECT self OR same-couple partner; UPDATE only self

---

## 6. Routing

TanStack React Router v7 with file-based routing:

| Route | Component | Auth Required | Description |
|-------|-----------|---------------|-------------|
| `/` | `Index` | Yes | Main dashboard (5 tabs) |
| `/login` | Login page | No | Phone/OTP + magic link auth |
| `/onboarding` | Onboarding wizard | Yes (new users) | Profile + couple setup |
| `/settings` | Settings | Yes | Currency, theme, security |
| `/settings/profile/edit` | Profile edit | Yes | Edit profile fields |
| `/privacy-policy` | Privacy policy | No | Static legal page |

The `__root.tsx` wraps all routes with:
- `AppProvider` (global state context)
- `AppGate` (auth guard, splash, lock screen, push registration)
- Theme class application on `<html>` element
- Metadata and SEO tags

---

## 7. State Management & Data Flow

### Global State (`src/lib/app-store.tsx`)
React Context providing:
- `currency` (CurrencyCode: INR, USD, EUR, etc.) + `symbol`
- `theme` (ThemeId: glass-dark, glass-light, neon-arcade, console-amber)
- `auth` (User, Session, phone) — synced with Supabase auth
- `lock` (PIN, biometric enabled, locked status)
- Functions: `setCurrency`, `setTheme`, `signOut`, `setPin`, `clearPin`, `lockApp`, `unlock`, etc.
- Persisted to `localStorage` under `"couple-copilot:v2"`
- Broadcast channel for cross-tab auth sync

### Server State (TanStack React Query)
Every backend call uses `useQuery` / `useServerFn`:
- **Query keys:** `["tasks", coupleId]`, `["expenses", coupleId]`, `["messages", coupleId]`, etc.
- **Cache invalidation:** After every mutation via `qc.invalidateQueries()`
- **Refetch intervals:** Chat presence (30s), habits (10s)
- **Optimistic updates:** Used in HabitTracker for instant toggle feedback

### Data Flow Pattern
```
1. Component mounts → useQuery fetches data
2. User action → server function call (validate with Zod)
3. Supabase insert/update/delete → RLS validates
4. On success → invalidate React Query cache
5. Realtime subscription → auto-invalidate on other client's changes
6. UI re-renders with fresh data
```

---

## 8. Authentication & Authorization

### Flow
1. **Phone Login** (`/login`): Enter phone → Supabase OTP → Verify OTP → Session created
2. **Magic Link**: Email-based passwordless login
3. **Auto-profile creation**: `handle_new_user()` trigger creates profile row on signup
4. **Onboarding**: First-time users see `/onboarding` to fill profile (name, DOB, gender, partner label)
5. **Couple linking**: Create invite code or join via code
6. **Session management**: `AppGate` redirects unauthenticated users to `/login`

### RLS Model
- **Isolation by couple:** All shared data filtered by `couple_id`
- **Personal couples:** If no partner, `ensureCouple()` creates a solo couple so all features work
- **Chat restriction:** Chat requires `couple.status === "active"` (both members joined)
- **Account deletion:** OTP verification → `delete_current_user` RPC

---

## 9. Design System & Theming

### CSS Architecture
- **Tailwind CSS v4** with `@theme inline` custom properties
- **Custom design tokens** defined in `src/styles.css`:
  - `--color-background`, `--color-foreground`, `--color-muted-foreground`, etc.
  - `--color-ambient` / `--color-ambient-dim` (accent color)
  - `--color-console` / `--color-panel` (card/panel backgrounds)
  - `--shadow-console` / `--shadow-glow` (effects)
- **Theme classes:** `.theme-glass-dark` (default), `.theme-glass-light`, `.theme-neon-arcade`, `.theme-console-amber`
- All colors use **oklch** color space

### Animations
- `rise-in`: Fade + slide up on mount (staggered with `animationDelay`)
- `scanline`: Horizontal beam sweep effect
- `slide-in-right` / `slide-in-left`: Panel transitions
- `pulse-glow`: Pulsing glow effect
- Reduced motion respected via `@media (prefers-reduced-motion: reduce)`

### UI Components (shadcn/ui)
60+ accessible primitives: Accordion, Alert Dialog, Avatar, Badge, Button, Calendar, Card, Checkbox, Collapsible, Command, Dialog, Drawer, Dropdown Menu, Form, Input, Label, Popover, Progress, Radio Group, Scroll Area, Select, Separator, Sheet, Sidebar, Skeleton, Slider, Switch, Table, Tabs, Textarea, Toggle, Tooltip, etc.

### Font
**Outfit** via Google Fonts (loaded in `__root.tsx`)

---

## 10. Core Feature Modules

### Home Tab (`HomePanel`)
- Quick action buttons (Add task, reminder, wish, expense)
- Today's overview (tasks due, reminders, spending snapshot)
- Recent activity feed (milestones)
- Money snapshot (monthly spend, budget usage, task completion, wishes)
- Active streaks from habits
- Upcoming important dates countdown
- Relationship streak ("X days together")

### Chat Tab (`ChatPanel`)
- Real-time messaging via Supabase Realtime
- Message list with sent/delivered (✓✓) indicators
- Reply-to-message (swipe gesture or button)
- Save-to-vault (bookmark messages)
- Partner presence (online / last seen)
- Custom status display
- Couple linking UI if not connected: Create or Join
- 200 message limit per fetch
- Push notification trigger on send

### Life Tab (`LifePanel`)
7 sub-tabs with floating navigation:

1. **Timeline** — Activity feed showing completed milestones (tasks done, wishes fulfilled), grouped by day
2. **Tasks** — Action matrix with priority badges, owner labels, due dates. Completed tasks in collapsible dialog
3. **Habits** — Daily habit tracker with completion check, streak calendar detail view (per-user streaks), edit dialog
4. **Reminders** — Reminder queue with lead-day alerts. Completed reminders in collapsible dialog
5. **Important Dates** — Annual recurrence tracking with countdown, categories (Birthday, Anniversary, etc.), reminder schedule
6. **Wishlist** — Shared wishes with product tracking (price vs saved, finances arranged), fulfillment dialog
7. **Calendar** — Month/week/day views with color-coded events (tasks, reminders, EMIs, bills) and inline add

### Money Tab
5 sub-sections with floating navigation:

1. **Overview** — Summary cards: monthly out, budget used %, EMI tracker, bill split balance
2. **Expenses** (`ExpensesView`) — List with income (+) green and expense (−) red, net total, month/year toggle, past archives grouped by month
3. **Split (Bills)** — Bill tracking with percentage-based splitting (50/50, percent, amount), settlements, balance calculation, grouped by month
4. **Budget** — Category cards with progress bars, month/year view, subcategory tracking, auto-synced spent from expenses
5. **EMIs** — Loan/subscription tracker with "Paid this term" button (auto-creates expense entry), revert, frequency settings

### Profile Tab (`ProfilePanel`)
Collapsible sections:
- **Profile header** with avatar initial
- **Partner** — Create/join/leave couple, invite code management
- **Profile** — Display name, DOB, gender, email
- **App Lock** — PIN setup (4-6 digits), biometric unlock (WebAuthn), lock now
- **Preferences** — Currency selector (9 currencies), Theme selector (4 themes)
- **Account** — Sign out, change email (OTP verified), delete account (OTP verified)

### Common Patterns
- **Dialogs:** All CRUD operations use dialogs with read-only detail view mode + edit mode
- **Confirmation:** `ConfirmDelete` uses AlertDialog for destructive actions
- **Editable fields:** Inline editing for overview fields
- **Completed items:** Separate collapsible dialogs for completed tasks/reminders/wishes

---

## 11. Realtime Subscriptions

The app uses **Supabase Realtime** (`postgres_changes` channel) for live sync:

| Channel Scope | Tables | Purpose |
|---------------|--------|---------|
| `tasks:{coupleId}` | tasks | Live task updates |
| `wishes:{coupleId}` | wishlist_items | Live wish updates |
| `reminders:{coupleId}` | reminders | Live reminder updates |
| `expenses,bills,budgets,emis:{coupleId}` | expenses, bills, budgets, emis | Live money updates |
| `messages:{coupleId}` | messages | Live chat messages |
| `members-seen:{coupleId}` | couple_members | Chat presence |
| `timeline:{coupleId}` | notifications | Activity feed updates |

Each subscription triggers `qc.invalidateQueries()` to refresh the React Query cache.

---

## 12. Push Notifications

### Architecture
1. **Capacitor Push Plugin** registers device with FCM
2. Token saved to Supabase via `save_fcm_token` RPC
3. When a chat message is sent, the `sendMessage` function invokes the **Supabase Edge Function** `send-chat-push`
4. Edge function delivers push to the partner's device(s)

### Edge Function
Located at `supabase/supabase/functions/send-chat-push/index.ts` (or similar path):
- Triggered by `supabase.functions.invoke("send-chat-push")` after message insert
- Retrieves partner's FCM tokens
- Sends push notification via FCM HTTP v1 API

### Registration
```typescript
registerForPushNotifications(userId: string)
```
- Checks permissions
- Creates Android notification channel ("Messages")
- Registers listener for token → saves to DB
- Listens for foreground notifications and tap actions

---

## 13. Build & Deployment

### Commands
| Command | Description |
|---------|-------------|
| `bun run dev` | Local dev server (SSR) |
| `bun run build` | Production build |
| `bun run preview` | Preview production build |
| `bun run build:staging` | Staging build |
| `bun run build:web` | Web-only build |
| `bun run deploy:staging` | Deploy staging to Cloudflare |
| `npx cap sync` | Sync Capacitor with native project |
| `npx cap open android` | Open in Android Studio |

### Config Files
- **`vite.config.ts`** — Main SSR Vite config
- **`vite.config.staging.ts`** — Staging-specific config
- **`vite.config.web.ts`** — Web-only (non-SSR) config
- **`wrangler.jsonc`** — Cloudflare Pages deployment config
- **`capacitor.config.ts`** — Native app settings, splash screen, etc.
- **`bunfig.toml`** — Bun runtime configuration

### Deployment Targets
- **Web:** Cloudflare Pages (via Wrangler)
- **Android:** Google Play Store (via Capacitor + Android Studio)

### Environment Variables
Uses `.env` files for:
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anon/public key
- `VITE_SERVER_URL` — Server URL for SSR

---

## 14. Configuration Reference

### `package.json` Key Dependencies
```json
{
  "@tanstack/react-router": "^7.x",
  "@tanstack/react-query": "^5.x",
  "@tanstack/react-start": "^1.x",
  "@supabase/supabase-js": "^2.x",
  "@capacitor/core": "^7.x",
  "@capacitor/push-notifications": "^7.x",
  "react": "^19.x",
  "tailwindcss": "^4.x",
  "zod": "^3.x",
  "date-fns": "^4.x",
  "lucide-react": "^0.x",
  "sonner": "^2.x"
}
```

### `tsconfig.json` Key Settings
- Path alias: `@/` → `src/`
- Strict mode enabled
- JSX: react-jsx

### `components.json` (shadcn/ui)
- Style: default (New York)
- Tailwind CSS v4
- CSS variables for theming

---

## Summary: Key Architectural Decisions

1. **SSR via TanStack Start** — Enables server functions (API routes co-located with frontend code) without a separate backend server
2. **Supabase as single backend** — Handles auth, database, realtime, and edge functions; no additional backend services
3. **React Query for server state** — All data fetching, caching, and invalidation through a single pattern
4. **Server Functions with Zod** — Type-safe API layer with shared validation between client and server
5. **Capacitor for native** — Wraps the web app as a native Android app using WebView
6. **RLS for security** — Every database query is restricted by couple_id at the database level
7. **Realtime for collaboration** — Both partners see updates instantly without polling
8. **PIN + Biometric security** — Local app lock using stored PIN and WebAuthn (independent of auth session)
