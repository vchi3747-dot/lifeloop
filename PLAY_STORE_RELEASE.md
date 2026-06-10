# Lyfelon — Google Play Store Listing (Beta)

---

## Short Description (80 chars max)

Private life dashboard for couples. Tasks, chat, money, calendar & more.

---

## Full Description

**Lyfelon** is a private, shared command center designed for couples. Manage your life together in one secure space — from daily tasks and shared expenses to meaningful moments and future plans.

### Features

**📋 Dashboard**
See everything at a glance — pending tasks, upcoming reminders, active habits, and your day's total workload. A secondary menu gives quick access to tasks, habits, reminders, and wishes.

**💬 Couple Chat**
Real-time messaging with your partner. Message read receipts (✓ sent, ✓✓ seen), reply to specific messages, and save important chats to the vault. Set a custom status so your partner knows what you're up to.

**💰 Money Manager**
Track shared expenses and income with color-coded records. Log bills with split calculations, set monthly/yearly budgets per category, manage recurring payments (EMIs), and track emergency funds & savings. See exactly who owes whom with the built-in bill settlement tracker.

**📅 Calendar**
Shared calendar for events, reminders, and important dates. Add events directly and see your month at a glance.

**🎯 Tasks & Reminders**
Create tasks with priorities, due dates, and estimated time. Set reminders that notify you in advance. Mark items complete and track progress together.

**🔥 Streaks (Habits)**
Build shared habits with per-user completion tracking. See who completed what on which day with a visual calendar view.

**⭐ Wishlist**
Dream together — add wishes with prices, savings progress, and priority levels. Track what matters most.

**🔐 Vault**
A shared, encrypted space to store passwords, codes, important notes, and saved chat messages. Your shared secrets, safe and organised.

**👤 Profiles & Pairing**
Set up your profile with name, date of birth, and partner details. Connect with your partner using a secure invite code. Update your email or delete your account when needed.

**🎨 Customisable**
Choose from multiple themes (Glass Dark, Glass Light, Neon Arcade, Console Amber) and currency options.

---

## Release Notes — Beta v0.1.0

**This is the initial beta release of Lyfelon.**

What's included:

- Profile setup and couple pairing via invite code
- Real-time couple chat with message status indicators
- Shared task management with priorities, due dates, and ETA
- Reminder management with lead-day notifications
- Habit/streak tracker with per-user completion logging
- Wishlist with savings progress tracking
- Full money manager: expenses, income, bills with split, budgets, recurring payments, and emergency funds
- Interactive shared calendar
- Vault for storing shared secrets and saved chats
- Multiple themes and currency options
- App lock with PIN and biometric authentication

### Known limitations (being addressed):

- E2E encryption for chats, vault, and notes coming in a future update
- Push notifications currently in testing
- iOS support planned

---

## Store Details

| Field | Value |
|-------|-------|
| **App name** | Lyfelon |
| **App ID** | `app.lyfelon` |
| **Category** | Lifestyle |
| **Tags** | Couples, Relationship, Shared Planner, Finance, Budget, Chat |
| **Content rating** | Everyone |
| **Price** | Free |
| **Countries** | All |

---

## Privacy & Data

Lyfelon uses Supabase for backend services. User data is stored securely with row-level security ensuring each couple can only see their own data. Authentication is handled via email OTP. No data is shared with third parties.

A full privacy policy and terms of service should be drafted and linked in the Play Console before publishing.

---

## Before Publishing Checklist

- [ ] Generate a **signed release APK / App Bundle** (not debug)
- [ ] Create a **keystore** for app signing (`keytool -genkey ...`)
- [ ] Build signed bundle: `cd android && ./gradlew bundleRelease`
- [ ] Take screenshots for each supported device size
- [ ] Create a feature graphic (1024×500 px)
- [ ] Write and host **Privacy Policy** (required by Play Store)
- [ ] Write and host **Terms of Service**
- [ ] Set up **content rating questionnaire** in Play Console
- [ ] Add beta testers via Google Play's **Closed Testing** track first

---

> ⚠️ **Important:** The current APK at `android/app/build/outputs/apk/debug/app-debug.apk` is a **debug build** signed with a debug keystore. You need to create a production keystore and build a signed release bundle (`bundleRelease`) before uploading to Google Play Console.
