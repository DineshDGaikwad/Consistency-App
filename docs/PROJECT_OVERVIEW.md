# Consistency App — Project Overview

> An AI-powered behavior system that lives on your phone — tracks consistency, rewards discipline, and adapts to you over time.

---

## Table of Contents

- [What This App Is](#what-this-app-is)
- [Vision Pillars](#vision-pillars)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Feature Status](#feature-status)
- [Current Production Readiness](#current-production-readiness)
- [Known Gaps & Limitations](#known-gaps--limitations)
- [UI/UX Design System](#uiux-design-system)
- [Social Features](#social-features)

---

## What This App Is

Not a task manager. Not a habit tracker.

An **AI-powered behavior system** — every completion, skip, delay, and pattern is logged and fed into an AI layer that adjusts difficulty, suggests better schedules, and keeps the user engaged through streaks, XP, and rewards.

Think: Duolingo's engagement loop + Habitica's gamification + a personal AI coach — all in one clean mobile app.

---

## Vision Pillars

| Pillar | What It Means | Status |
|--------|--------------|--------|
| Offline-first | Works without internet, syncs when back online | SQLite implemented |
| AI-invisible | AI feels like the app is smart, not a separate feature | Rule engine live |
| Gamified | Streaks, XP, levels, coins — real engagement loops | Live |
| Mobile-native | Haptics, notifications, background sync | Phase 2 |
| Behavior-driven | Every action is logged for future AI improvement | activity_logs table live |

---

## Tech Stack

### Frontend — Mobile

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| React Native (Expo) | SDK 54 | Mobile app framework | Running |
| TypeScript | ~5.9 | Type safety | Done |
| Zustand | ^5.0 | UI / auth state | Done |
| TanStack React Query | ^5.0 | Server state, caching | Done |
| React Navigation | ^7.0 | Stack + bottom tabs | Done |
| Axios | ^1.15 | HTTP client + JWT interceptor | Done |
| Expo SQLite | ~16.0 | Offline local DB | Done |
| AsyncStorage | ^3.0 | Theme persistence | Done |
| @expo/vector-icons | ^15.1 | Ionicons throughout app | Done |
| Expo Notifications | ~0.32 | Push notifications | Phase 2 |
| React Native Reanimated | ~4.1 | Micro-animations | Removed (issues) |
| babel-plugin-module-resolver | ^5.0 | `@/` path aliases → `src/` | Done |

### Backend

| Tool | Version | Purpose | Status |
|------|---------|---------|--------|
| FastAPI | 0.111 | API framework | Running on :8000 |
| Python | 3.9 | Runtime | Done |
| SQLAlchemy | 2.0 | ORM | Done |
| PyMySQL | 1.1 | MySQL driver | Done |
| Pydantic v2 | 2.x | Schema validation | Done |
| python-jose | 3.3 | JWT tokens | Done |
| passlib + bcrypt | 1.7.4 + 4.0.1 | Password hashing | Done |
| Redis | 5.0 | Cache + task queues | Running |
| Celery | 5.4 | Background jobs | Phase 2 |
| Uvicorn | 0.29 | ASGI server | Done |
| pydantic-settings | 2.2.1 | .env config loading | Done |

### Infrastructure

| Tool | Purpose | Status |
|------|---------|--------|
| Docker + Docker Compose | MySQL + Redis containers | Running |
| MySQL 8.0 | Primary database on :3306 | Healthy |
| Redis 7 | Cache + Celery broker on :6379 | Running |
| MongoDB Atlas | Document storage (17 collections) | Connected |

### Planned (Phase 2+)

- Firebase Cloud Messaging — push notifications
- AWS S3 / Cloudinary — image/proof uploads
- WebSockets — real-time group chat
- Alembic — DB migrations (already setup)

---

## System Architecture

### Backend (FastAPI + Python 3.9)

```
API Layer (16 routers, 55+ endpoints)
├── Auth         (register, login, refresh, verify)
├── Tasks        (CRUD, complete, sync)
├── Stats        (dashboard, weekly, insights)
├── Social       (connections, groups, challenges)
├── AI           (suggestions, insights, scoring)
├── Habits, Events, Mood, Professionals
├── Subscriptions, Verification, Admin
└── Notifications (push notification endpoints)

Services Layer
├── AuthService          (JWT, bcrypt)
├── TaskService          (CRUD, completion, XP)
├── AIService            (rule engine, scoring)
├── SocialService        (connections, groups)
├── NotificationService  (FCM integration)
└── AnalyticsService

Data Layer
├── MySQL 8.0  (13 tables, Alembic migrations, 20+ indexes)
├── MongoDB    (17 collections)
└── Redis 7    (caching with TTL, rate limiting)
```

### Mobile (React Native + Expo SDK 54)

```
Presentation Layer (74 TSX files)
├── TodayScreen        (tasks, quick actions, AI insights)
├── CreateScreen       (adaptive task creation with AI suggestions + subscription-aware recurrence)
├── ProgressScreen     (analytics, heatmap, milestones)
├── ProfileScreen      (stats grid, achievements, settings)
├── SocialScreen       (connections, groups, leaderboard, feed)
├── GroupDetailScreen  (chat, challenges, members)
├── SubscriptionScreen (membership plans, renewals, streak freezes)
└── InsightsScreen     (AI insights with swipeable tabs)

State Layer
├── Zustand        (auth, UI state)
├── React Query    (server state, caching)
└── ThemeContext   (dark/light/system)

Data Layer
├── Expo SQLite    (offline storage)
├── Sync Engine    (pending actions queue)
└── API Client     (Axios + JWT interceptor)
```

### Database Schema (MySQL — 38 Tables)

> **Last redesigned:** May 2026 — full schema audit and rebuild for production quality.

#### Core Changes from v1 Schema

| Change | Reason |
|--------|--------|
| Removed `goal` from `users` table | Goal is profile data, not auth data — moved to `user_profiles` |
| Added `user_profiles` table | Holds `avatar_url`, `bio`, `date_of_birth`, `goals` (JSON array), `reminder_hour` |
| `goals` stored as JSON array | Supports multi-goal selection (up to 2) from onboarding |
| `reminder_hour` stored in `user_profiles` | Onboarding reminder preference now actually persisted |
| Added `UniqueConstraint` on `follows(follower_id, following_id)` | Prevents duplicate follows |
| Added `UniqueConstraint` on `rivals(challenger_id, rival_id)` | Prevents duplicate rivals |
| Added `UniqueConstraint` on `group_members(group_id, user_id)` | Prevents duplicate group membership |
| Added `UniqueConstraint` on `message_reactions(message_id, user_id, emoji)` | Prevents same emoji reaction twice |
| Added `UniqueConstraint` on `event_participants(event_id, user_id)` | Prevents joining same event twice |
| Added `is_deleted` to `messages` and `group_messages` | Soft delete support |
| `Payment.amount` changed from `Float` to `Numeric(10,2)` | Float causes money precision loss |
| `Professional.hourly_rate` changed from `Float` to `Numeric(10,2)` | Same reason |
| Added `total_streak_days` to `streaks` | Lifetime streak day counter |
| Added `updated_at` to `streaks` | Track when streak was last modified |
| Added `badges` (JSON) and `created_at` to `user_stats` | Badge tracking and audit trail |
| Removed `task_schedules` table | Orphaned — never used anywhere in codebase |

#### Full Table List

| Table | Purpose |
|-------|---------|
| users | Auth — email, password, flags |
| user_profiles | Profile — goals, avatar, bio, reminder_hour |
| refresh_tokens | JWT refresh token store |
| tasks | Task definitions |
| task_completions | Completion history with idempotency |
| task_skips | Nightly-detected skips for AI scoring |
| task_reminders | Per-task reminder schedule |
| streaks | Streak tracking with recovery window |
| user_stats | XP, level, coins, consistency, badges |
| behavior_scores | AI-computed per-task behavior metrics |
| consistency_snapshots | Daily CI score history |
| personal_records | Fastest completion, most completions/week |
| weekly_analytics | Pre-aggregated weekly stats (Celery) |
| habits | Habit definitions |
| habit_logs | Daily habit log entries |
| habit_streaks | Per-habit streak tracking |
| mood_logs | Mood + energy logs per task |
| follows | Follow graph with unique constraint |
| messages | DM messages with soft delete |
| rivals | Rival pairs with unique constraint |
| groups | Community groups |
| group_members | Membership with unique constraint |
| group_challenges | Time-bound group challenges |
| group_challenge_progress | Per-user challenge progress |
| group_messages | Group chat with soft delete |
| message_reactions | Emoji reactions with unique constraint |
| events | Platform-wide events |
| event_participants | Event joins with unique constraint |
| xp_multiplier_windows | Active XP boost windows |
| professionals | Professional profiles |
| consultations | Booked consultations |
| subscriptions | Plan + status per user |
| payments | Payment records (Numeric precision) |
| fcm_tokens | Push notification device tokens |
| activity_logs | All user actions for AI engine |
| sync_queue | Offline sync pending actions |
| admin_users | Admin panel accounts |
| audit_logs | Admin action audit trail |

---

## Feature Status

### Core MVP Features

| Feature | Backend | Mobile | Integration | Status |
|---------|---------|--------|-------------|--------|
| Authentication (JWT) | 100% | 100% | 100% | Complete |
| Task CRUD | 100% | 100% | 100% | Complete |
| Task Completion | 100% | 100% | 100% | Complete |
| Streak Tracking | 100% | 100% | 100% | Complete |
| XP System | 100% | 100% | 100% | Complete |
| Level System | 100% | 100% | 100% | Complete |
| Dashboard | 100% | 100% | 100% | Complete |
| Stats/Analytics | 100% | 100% | 100% | Complete |
| Theme System | 100% | 100% | 100% | Complete |
| Profile/Settings | 100% | 100% | 100% | Complete |
| Subscription-Gated Recurrence | 100% | 100% | 95% | Complete |

### Social Features

| Feature | Backend | Mobile | Integration | Status |
|---------|---------|--------|-------------|--------|
| Connections | 100% | 100% | 100% | Complete |
| Groups | 100% | 100% | 100% | Complete |
| Group Chat | 100% | 100% | 90% | Needs WebSocket |
| Challenges | 100% | 100% | 95% | Complete |
| Leaderboard | 100% | 100% | 100% | Complete |
| Activity Feed | 100% | 100% | 100% | Complete |

### Smart Sensor Tracking (Implemented May 2026)

| Sensor Type | Mechanism | Auto-Complete | Status |
|-------------|-----------|--------------|--------|
| `steps` | Hardware Pedometer via `expo-sensors` | Yes — when step target hit | Complete |
| `timer` | Inline play/pause countdown | Yes — when duration elapsed | Complete |
| `reps` | Manual `+` tap counter | Yes — when rep target hit | Complete |
| `water` | Visual glass-fill counter | Yes — when glass target hit | Complete |

**Files changed:**
- `hooks/useMotionTracker.ts` — Replaced accelerometer peak detection with `Pedometer` API (hardware step counter, battery-efficient, daily reset)
- `components/SensorProgress.tsx` (new) — Animated progress bar + sensor-specific widget rendered inline in TaskCard
- `components/TaskCard.tsx` — Accepts `liveSteps` prop; renders sensor icon in header + `SensorProgress` widget for sensor tasks
- `screens/TodayScreen.tsx` — Runs `useMotionTracker` only when a steps task exists; passes `liveSteps` to each TaskCard

### Subscription-Driven Planning (Implemented May 2026)

| Plan | Display Name | Recurrence Allowed | Duration | Status |
|------|--------------|--------------------|----------|--------|
| `free` | Free Daily | `daily` | Unlimited | Complete |
| `pro` | Momentum | `daily`, `weekly`, `monthly` | 30 days | Complete |
| `elite` | Horizon | `daily`, `weekly`, `monthly`, `yearly` | 365 days | Complete |

**What changed:**
- Backend task creation/update now checks the active subscription before allowing recurrence types.
- `monthly` and `yearly` schedules were added to the shared task contract and database migration path.
- Expired paid plans fall back to Free Daily entitlements, so paid-only recurrence stops surfacing until renewal.
- `CreateScreen` now adapts task modules from the entered title, steering running/walking toward movement tracking and chores/cooking toward timer/manual flows.
- Membership status is surfaced in Settings, Profile, and the dedicated Subscription screen.

### Phase 2 (Pending)

| Feature | Status | Notes |
|---------|--------|-------|
| Push Notifications | 0% | FCM backend ready, needs Firebase setup |
| Image Uploads | 0% | No camera/picker integration yet |
| Background Sync | 30% | Architecture done, needs testing |
| Events System | 30% | UI exists, functionality incomplete |
| Habits System | 30% | UI exists, tracking incomplete |
| Subscriptions | 80% | Coin-based plans + entitlements live; store billing/payment gateway still missing |
| Advanced Animations | 40% | Reanimated removed due to build issues |

---

## Current Production Readiness

```
Backend:     98%  (55 files, 16 routers, 55+ endpoints)
Mobile:      96%  (74 TSX files, 24+ active screens)
Integration: 90%  (all core flows connected)
Testing:      0%  (manual test cases documented, none automated)
Overall:     95%  (core MVP ready)
```

### What's Working Right Now

- User registration & login (JWT with refresh tokens)
- Task creation & completion with XP/streak tracking
- Dashboard with AI rule-engine insights
- Social features (connections, groups, challenges, chat)
- Offline sync architecture (SQLite + sync queue)
- Theme system (dark/light/system)
- Global status bar follows the active dark/light theme
- Root tab edge-swipe navigation between Today, Progress, Create, Social, and Profile
- Toast notifications (global system)
- Error boundaries on all screens
- Loading/error/empty states everywhere
- Pull-to-refresh on all list screens
- Redis caching (dashboard 10min TTL, leaderboard, feed, connections)
- Rate limiting + security headers

### Metric Highlights

- Backend: 55 Python files, 16 API routers, 55+ endpoints
- Mobile: 74 TSX files, 5 bottom tabs, 24+ screens
- Database: 13 tables (MySQL) + 17 collections (MongoDB)
- Cache: Redis caching with TTL-based invalidation
- App bundled successfully: 1553 modules

---

## Known Gaps & Limitations

### Needs Testing (Architecture Complete)

- **Offline sync** — SQLite + queue exists, not stress-tested with real offline scenarios
- **Group chat** — Working with HTTP polling; WebSocket upgrade needed for scale
- **Message reactions** — Implemented but not fully tested
- **Root tab edge-swipe navigation** — implemented, but still needs real-device gesture tuning

### Not Implemented (Phase 2)

- Push notifications — Expo Go removed FCM in SDK 53; requires a development/production build
- Image uploads — No camera or file picker integrated
- Conflict resolution — Offline sync conflicts not verified

### Removed During Development

- `react-native-reanimated` — Removed due to build instability
- All haptic feedback calls — Removed alongside Reanimated
- Swipe-to-complete on TaskCard
- Background GPS distance tracking (Phase 2)
- Skeleton loaders (animated)
- FloatingActionButton (animated version)

---

## UI/UX Design System

Inspired by Duolingo, Headspace, Calm, Strava, Nike Training Club, Apple Fitness+.

### Design Tokens

- Dark/Light/System theme engine via ThemeContext
- System theme is the initial default until the user overrides it in Settings
- Consistent color palette with gradient accents
- Card-based layout with elevation and shadows
- Ionicons throughout the app (no emojis in production code)

### Key Components

| Component | Description |
|-----------|------------|
| `Header.tsx` | Unified screen header with back, title, subtitle |
| `TaskCard.tsx` | Task display with complete/skip, difficulty colors, XP badge, sensor widget |
| `SensorProgress.tsx` | Inline sensor tracking widget (steps bar, timer, reps counter, water glasses) |
| `SwipeableTabs` | Gesture-based tab switching (PanResponder) |
| `RootNavigator.tsx` | Main navigation shell with bottom tabs and edge-swipe tab switching |
| `EmptyState` | Consistent empty list states |
| `Toast` | Global toast notification system |
| `ErrorBoundary` | Screen-level error boundaries |

### Premium Screen Highlights

**Insights Screen (4 tabs)**
- Overview: Hero stats, AI insights, XP progress, week-over-week comparison
- Progress: Circular XP badge, interactive weekly bar chart, milestone cards
- Activity: 30-day GitHub-style heatmap, performance windows, mood/energy display
- Records: Personal records grid, achievement badges, streak history

**Profile Screen**
- Stats grid (streak, XP, level, completions)
- Achievement badges preview
- Member since date, verified badge, level indicator

**Social Screen**
- Hero card header aligned with Today/Create/Profile visual language
- Swipeable internal tabs for Connections, Groups, Leaderboard, and Feed
- Theme-aware tab chrome and spacing built on shared app primitives

**Navigation Shell**
- Bottom tabs with centered Create action button
- Edge-swipe between root tabs without taking over nested horizontal content
- Theme-aware navigation container and status bar styling

**Home Screen (TodayScreen)**
- Quick Actions bar (Stats, Friends, Profile shortcuts)
- AI Insights card with gradient background
- Task list with real-time completion feedback

---

## Social Features

### Backend Models

- `Connection` — Friend system with status (pending/accepted/rejected/blocked)
- `Group` — Community groups with privacy settings
- `GroupMember` — Roles (admin/moderator/member)
- `GroupChallenge` — Time-bound challenges with goals
- `ChallengeParticipant` — Progress and completion tracking
- `ActivityFeed` — Social events for connection feeds

### API Endpoints

**Connections** (`/api/v1/social/`)
- `POST /connections/request` — Send connection request
- `GET /connections` — Get user's connections
- `POST /connections/{id}/accept` — Accept request
- `POST /connections/{id}/reject` — Reject request
- `DELETE /connections/{id}` — Remove connection
- `GET /leaderboard` — Leaderboard of connected users
- `GET /feed` — Activity feed

**Groups** (`/api/v1/groups/`)
- `POST /` — Create group
- `GET /` — Get user's groups
- `GET /discover` — Discover public groups
- `GET /{id}` — Get group details
- `POST /{id}/join` — Join group
- `POST /{id}/leave` — Leave group
- `GET /{id}/members` — Get members
- `POST /{id}/challenges` — Create challenge
- `GET /{id}/challenges` — Get challenges
