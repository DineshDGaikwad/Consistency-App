# Consistency App — Testing & Roadmap

> Manual testing checklists, known issues, feature roadmap, and implementation history.

---

## Table of Contents

- [Running Tests](#running-tests)
- [Manual Test Suites](#manual-test-suites)
- [Current Roadmap & TODO](#current-roadmap--todo)
- [Known Bugs](#known-bugs)
- [Implementation History](#implementation-history)

---

## Running Tests

### Pre-Testing Setup

**Backend:**
```bash
cd backend
docker compose ps                          # Verify containers running
uvicorn app.main:app --reload --host 0.0.0.0
alembic upgrade head
curl http://localhost:8000/health          # Should return healthy
```

**Mobile:**
```bash
cd mobile
npm install
# Configure .env with correct API_URL
npx expo start --lan --port 8082
# Open on physical device via Expo Go
```

### Automated Tests (Backend)

```bash
cd backend
source venv/bin/activate
pip install pytest pytest-asyncio httpx

# Run all tests
pytest tests/ -v

# Specific test file
pytest tests/test_auth.py -v

# With coverage
pytest tests/ --cov=app --cov-report=html
```

### Automated Tests (Mobile)

```bash
cd mobile
npm test             # Run all Jest tests
npm test -- --watch  # Watch mode
npm test -- --coverage
```

---

## Manual Test Suites

Estimated total time: **4–6 hours**

---

### Test Suite 1: Authentication (15 min)

**1.1 Registration**
- [ ] Open app → see onboarding screen
- [ ] Tap "Get Started" → navigate to register
- [ ] Enter username: `testuser1`, email: `test1@example.com`, password: `Test123!`
- [ ] Tap "Register"
- [ ] **Expected:** Navigate to home screen
- [ ] **Verify:** User in database

**1.2 Login**
- [ ] Logout → tap "Login"
- [ ] Enter credentials → tap "Login"
- [ ] **Expected:** Navigate to home, user data persists

**1.3 Invalid Credentials**
- [ ] Try login with wrong password
- [ ] **Expected:** Error message shown
- [ ] Try non-existent email
- [ ] **Expected:** Error message shown

**1.4 Token Persistence**
- [ ] Login → force-close app → reopen
- [ ] **Expected:** Still logged in (token stored securely)

---

### Test Suite 2: Task Management (30 min)

**2.1 Create Task**
- [ ] Navigate to "Create" tab
- [ ] Title: "Morning Workout", Category: "Health", Difficulty: 3, Time: 30 min
- [ ] Tap "Create Task"
- [ ] **Expected:** Success toast, navigate to home, task appears in list

**2.2 Create Multiple Tasks**
- [ ] Create: "Read 20 pages" (difficulty 2), "Meditate 10 min" (difficulty 1), "Code review" (difficulty 4)
- [ ] **Expected:** All appear in home screen

**2.3 Complete Task**
- [ ] Tap checkbox on "Morning Workout"
- [ ] **Expected:** Success toast with XP gained, task marked complete, XP/streak update
- [ ] **Verify:** Completion recorded in database

**2.4 AI Suggestions**
- [ ] Start creating task, type "workout"
- [ ] **Expected:** AI suggestions appear
- [ ] Select suggestion → form auto-fills

**2.5 Adaptive Create Form**
- [ ] Type `5 km run` in Create
- [ ] **Expected:** Form leans into movement tracking (`distance`/`steps`) and keeps target fields relevant
- [ ] Type `clean kitchen for 20 min`
- [ ] **Expected:** Form shifts toward timer/manual tracking instead of fitness sensors
- [ ] Type `meal prep sunday`
- [ ] **Expected:** Category/sensor suggestion shifts toward fuel + timer-style setup

---

### Test Suite 3: Streaks & XP (20 min)

**3.1 First Day Streak**
- [ ] Complete first task of the day
- [ ] **Expected:** Streak = 1, shown in home screen

**3.2 XP Calculation**
- [ ] Note current XP → complete difficulty 3 task
- [ ] **Expected:** XP increases (base 30 + bonuses)

**3.3 Level Up**
- [ ] Complete enough tasks to reach next level
- [ ] **Expected:** Level badge updates, notification sent (requires dev build)

**3.4 Streak Milestone**
- [ ] Simulate 7-day streak
- [ ] **Expected:** Streak milestone notification, milestone badge shown

---

### Test Suite 4: Offline Sync (30 min)

**4.1 Offline Task Creation**
- [ ] Enable Airplane Mode
- [ ] Create task: "Offline Task 1"
- [ ] **Expected:** Task saved locally (SQLite)
- [ ] **Verify:** Entry in SQLite database

**4.2 Offline Task Completion**
- [ ] Complete task while still offline
- [ ] **Expected:** Completion saved locally
- [ ] **Verify:** Pending sync queue has entry

**4.3 Online Sync**
- [ ] Disable Airplane Mode → wait for auto-sync (or pull-to-refresh)
- [ ] **Expected:** Sync indicator shows, tasks sync to backend, local queue clears
- [ ] **Verify:** Data in backend database

---

### Test Suite 5: Social Features (45 min)

**5.1 Send Connection Request**
- [ ] Go to Social → Connections tab
- [ ] Search for user → send request
- [ ] **Expected:** Request sent, status = pending

**5.2 Accept Connection Request**
- [ ] (With second account) Accept the request
- [ ] **Expected:** Both users now connected

**5.3 Create Group**
- [ ] Go to Groups tab → tap "Create Group"
- [ ] Enter name, description, privacy setting
- [ ] **Expected:** Group created, appears in your groups

**5.4 Join Group**
- [ ] Go to "Discover" → find a public group → join
- [ ] **Expected:** Joined successfully, appears in My Groups

**5.5 Group Chat**
- [ ] Open group → go to Chat tab
- [ ] Send a message
- [ ] **Expected:** Message appears immediately

**5.6 Group Challenge**
- [ ] Open group → Challenges tab → Create Challenge
- [ ] Set goal and duration
- [ ] **Expected:** Challenge visible to group members

**5.7 Leaderboard**
- [ ] Go to Leaderboard tab
- [ ] **Expected:** Connected users ranked by XP

**5.8 Activity Feed**
- [ ] Complete a task → check Feed tab
- [ ] **Expected:** Activity appears in connections' feeds

---

### Test Suite 6: Stats & Analytics (20 min)

**6.1 Dashboard Stats**
- [ ] Complete several tasks → open Progress tab
- [ ] **Expected:** Streak, XP, level all accurate

**6.2 Weekly Heatmap**
- [ ] Complete tasks across several days
- [ ] **Expected:** Heatmap shows activity intensity

**6.3 Insights Tab**
- [ ] Open Insights → Overview tab
- [ ] **Expected:** AI insights shown with accuracy

**6.4 Week-over-Week Comparison**
- [ ] Check comparison card in Insights
- [ ] **Expected:** Correct trend direction (up/down)

---

### Test Suite 7: Theme System (10 min)

**7.1 Dark Mode**
- [ ] Profile → Settings → set theme to Dark
- [ ] **Expected:** Entire app switches to dark theme

**7.2 Light Mode**
- [ ] Switch to Light
- [ ] **Expected:** Entire app switches to light theme

**7.3 System Theme**
- [ ] Switch to System
- [ ] Change device theme
- [ ] **Expected:** App follows device theme
- [ ] **Expected:** Status bar updates correctly for dark/light mode too

**7.4 Theme Persistence**
- [ ] Set theme → close and reopen app
- [ ] **Expected:** Theme preference persists

**7.5 Root Navigation Gestures**
- [ ] Swipe from the left/right screen edge on Today, Progress, Social, and Profile
- [ ] **Expected:** Adjacent root tab opens with light haptic feedback
- [ ] **Expected:** Social internal tab swipe still works without root gesture conflict
- [ ] **Expected:** Vertical scrolling inside screens is unaffected

---

### Test Suite 8: Subscription Entitlements (20 min)

**8.1 Free Daily Limits**
- [ ] Open Subscription screen and confirm current plan is `Free Daily`
- [ ] Go to Create → try selecting `weekly`, `monthly`, or `yearly`
- [ ] **Expected:** Locked state shown and upgrade flow opens

**8.2 Momentum Recurrence**
- [ ] Subscribe to `Momentum`
- [ ] Create a monthly task
- [ ] **Expected:** Task saves successfully with `monthly` recurrence
- [ ] **Expected:** Yearly option remains locked

**8.3 Horizon Recurrence**
- [ ] Subscribe to `Horizon`
- [ ] Create a yearly task
- [ ] **Expected:** Task saves successfully with `yearly` recurrence

**8.4 Expiry Fallback**
- [ ] Force a paid plan to expire in the backend
- [ ] Refresh mobile app
- [ ] **Expected:** Subscription falls back to `Free Daily`, paid-only recurrence no longer appears in task lists/create form

---

### Test Suite 9: Error Handling (20 min)

**8.1 Backend Down**
- [ ] Stop backend → open app
- [ ] **Expected:** Error state shown with retry button

**8.2 Network Timeout**
- [ ] Slow network → trigger API call
- [ ] **Expected:** Loading state → timeout error

**8.3 Retry Logic**
- [ ] Tap retry button on error state
- [ ] **Expected:** Re-triggers API call

**8.4 Form Validation**
- [ ] Try creating task with empty title
- [ ] **Expected:** Validation error, no API call

---

### Test Suite 10: Push Notifications (SKIP in Expo Go)

> Push notifications require a development build (EAS). Skip this suite when testing in Expo Go.

- [ ] Level up notification sent on level up
- [ ] Streak milestone notification at 7/14/30 days
- [ ] Connection request notification
- [ ] Group message notification

---

### Test Suite 11: Performance (15 min)

**10.1 App Launch Time**
- [ ] Cold start the app
- [ ] **Expected:** Home screen visible < 3 seconds

**10.2 List Scrolling**
- [ ] Create 20+ tasks → scroll through list
- [ ] **Expected:** Smooth 60fps scrolling

**10.3 API Response Times**
- [ ] Open Progress tab (triggers dashboard call)
- [ ] **Expected:** Data loads < 2 seconds

**10.4 Offline Performance**
- [ ] Enable Airplane Mode → navigate between tabs
- [ ] **Expected:** Cached data shows instantly

---

### Test Suite 12: Security (15 min)

**11.1 Unauthenticated Access**
- [ ] Try calling API without token
- [ ] **Expected:** 401 Unauthorized

**11.2 Expired Token**
- [ ] Wait for token to expire (30 min) or manually expire it
- [ ] **Expected:** Auto-refresh token, seamless re-auth

**11.3 Rate Limiting**
- [ ] Make rapid repeated API calls
- [ ] **Expected:** 429 Too Many Requests after limit

**11.4 Input Sanitization**
- [ ] Try XSS in task title: `<script>alert('xss')</script>`
- [ ] **Expected:** Input sanitized or rejected

---

## Current Roadmap & TODO

### P0 — Critical (Complete)

- [x] Fix HomeScreen data flow (connected to useDashboard, loading/error/empty states)
- [x] Fix CreateTaskScreen submission (AI suggestions, sensors, error handling)
- [x] Fix TaskCard complete action (integrated with useCompleteTask)
- [x] Fix StatsScreen data display (heatmap, milestones, AI suggestions)
- [x] Fix ProfileScreen logout flow
- [x] Task completion XP calculation verified
- [x] Error responses standardized
- [x] **Sensor/motion tracking** — hardware Pedometer, timer, reps, water (May 2026)
- [x] **Subscription recurrence entitlements** — Free Daily / Momentum / Horizon gating for `daily`/`weekly`/`monthly`/`yearly` (May 2026)

### P1 — High Priority (Mostly Complete)

- [x] Loading states on all screens
- [x] Error states with retry on all screens
- [x] Empty states on all list screens
- [x] Pull-to-refresh on all lists
- [x] Toast notifications (global system)
- [x] Error boundaries (all screens wrapped)
- [x] Redis caching (dashboard, leaderboard, feed, connections)
- [x] Cache invalidation on mutations
- [x] Database indexes (20+ indexes, 10-100x performance gain)
- [x] Pagination on all list endpoints
- [x] Sentry error tracking (backend)
- [x] Push notification service (backend FCM — needs Firebase config)
- [ ] Push notifications on device (needs development build + Firebase setup)
- [ ] Refresh token expiry (30-day)
- [ ] Security headers (HSTS, CSP, X-Frame-Options)

### P2 — Medium Priority

- [ ] Redis caching strategy for tasks (15min TTL)
- [ ] Background jobs with Celery (behavior scores, notifications)
- [ ] WebSocket for real-time group chat
- [ ] Image uploads (camera/picker integration)
- [ ] Retry logic for offline sync queue
- [ ] Analytics tracking (key user events)
- [ ] Loading skeleton screens
- [ ] Bundle size optimization (code splitting)
- [ ] Backend unit tests (pytest)
- [ ] API integration tests
- [ ] Mobile unit tests (Jest)
- [ ] E2E tests (Detox)

### P3 — Nice to Have

- [ ] Pre-commit hooks (Black, isort, eslint, prettier)
- [ ] GitHub Actions CI/CD
- [ ] Code coverage reports (Codecov)
- [ ] Postman collection for API testing
- [ ] Structured logging (structlog)
- [ ] Prometheus metrics
- [ ] Grafana dashboards
- [ ] Architecture Decision Records

### Phase 2 Features

- [ ] Push notifications (FCM — backend ready, needs Firebase config)
- [ ] Background sync (Expo Background Fetch)
- [ ] Background step tracking (`expo-task-manager` — count steps when app is closed)
- [ ] GPS distance tasks (`expo-location` — live km counter for running/cycling tasks)
- [ ] Task categories and tags persistence
- [ ] Task notes and attachments
- [ ] Custom reminder times per task
- [ ] Weekly AI insight report (Sunday 9am)
- [ ] Offline mode indicator
- [ ] Streak protection nudge ("You've walked 8k steps — mark it done?")
- [ ] Real app-store billing for subscription plans (current plans use coin-based unlocks)

### Phase 3 Features (AI)

- [ ] Smart task suggestions (ML-based, not just rules)
- [ ] Auto difficulty adjustment (ML model)
- [ ] Smart notification timing based on user patterns
- [ ] Task success prediction
- [ ] Behavior pattern analysis
- [ ] Personalized recommendations

### Phase 4 Features (Advanced)

- [ ] Coins & rewards system
- [ ] Custom themes (unlock with coins)
- [ ] Avatar customization
- [ ] Streak freeze (spend coins)
- [ ] Task sharing between friends
- [ ] 1v1 challenges
- [ ] AR companion character
- [ ] Apple Watch app

---

## Known Bugs

### Backend

| ID | Bug | Status |
|----|-----|--------|
| B1 | Dashboard endpoint times out with >100 tasks (needs pagination) | Open |
| B2 | Streak resets at wrong timezone (should use user's timezone) | Open |
| B3 | XP calculation inconsistent across endpoints | Open |
| B4 | Group messages not ordered correctly | Fixed |
| B5 | Challenge progress not updating | Open |
| B6 | Leaderboard shows deleted users | Fixed |
| B7 | Cache invalidation pattern matching not working | Open |
| B8 | `joinedload(Task.completions)` crashes task list — relationship doesn't exist | Fixed (May 2026) |
| B9 | `compute_consistency_index` used `total_completions` as streak score instead of `current_streak` | Fixed (May 2026) |
| B10 | `total_streak_days` never incremented on task completion | Fixed (May 2026) |
| B11 | `most_completions_week` personal record off-by-one | Fixed (May 2026) |
| B12 | `/auth/me` crashed after `goal` removed from `User` model | Fixed (May 2026) |
| B13 | Search `joinedload(User.stats/streak)` crashed — relationships don't exist | Fixed (May 2026) |
| B14 | `focus_end` bonus XP added but level not recalculated | Fixed (May 2026) |
| B15 | `groups.py` imported from deleted `app.models.social` file | Fixed (May 2026) |
| B16 | Habit log allowed duplicate entries on same day | Fixed (May 2026) |
| B17 | `reminder_hour` from onboarding collected but never stored | Fixed (May 2026) |
| B18 | `goal` stored as plain string on `users` table — wrong table, wrong type | Fixed (May 2026) — moved to `user_profiles.goals` JSON array |

### Mobile

| ID | Bug | Status |
|----|-----|--------|
| M1 | Group chat polling inefficient (no WebSocket) | Open |
| M2 | Message reactions not fully tested | Open |
| M3 | Offline sync conflict resolution not verified | Open |
| M4 | Background sync not verified working | Open |
| M5 | Search functionality only 50% implemented | Open |
| M6 | Focus mode timer incomplete | Open |
| M7 | Steps task auto-complete fires twice if task re-renders mid-goal | Open |
| M8 | Root tab edge-swipe needs real-device tuning after first implementation | Open |
| M9 | Paid recurrence expiry fallback needs real-device + live-backend verification | Open |
| M10 | Login screen crashed on initial render — FastAPI validation error object rendered as React child | Fixed (May 2026) |
| M11 | Onboarding goal was single-select only — no multi-goal support | Fixed (May 2026) |
| M12 | Onboarding task selection was skippable (0 tasks allowed) | Fixed (May 2026) |
| M13 | Time picker was horizontal scroll of 24 chips — unusable UX | Fixed (May 2026) — replaced with wrap grid |
| M14 | Mobile `.env` had wrong IP (`192.168.1.5`) — app couldn't reach backend | Fixed (May 2026) — updated to `192.168.1.8` |

---

## Implementation History

### What Was Built (Phase 1 — Complete)

**Backend (98% complete)**
- 55 Python files, 16 API routers, 55+ endpoints
- MySQL database: 13 tables with Alembic migrations + 20+ performance indexes
- MongoDB Atlas: 17 collections
- JWT authentication with refresh tokens
- Social features: connections, groups, challenges, leaderboard, activity feed
- AI rule-based engine for XP calculation and task suggestions
- Redis caching with TTL and mutation-based invalidation
- Rate limiting, input sanitization, CSRF protection utilities
- Sentry error tracking integration
- Push notification service (FCM) — backend ready
- Subscription entitlement service with Free Daily / Momentum / Horizon plan metadata
- Recurrence enforcement for `daily`, `weekly`, `monthly`, and `yearly` task creation/update
- Health check endpoints (database + redis + mongodb status)
- Docker infrastructure (MySQL + Redis)

**Mobile (96% complete)**
- 74 TSX files, 5 bottom tabs, 24+ active screens
- All core screens connected to backend APIs
- Loading/error/empty states on every screen
- Pull-to-refresh on all list screens
- Global toast notification system
- Error boundaries (all screens wrapped)
- Theme system (dark/light/system) with persistence
- Global status bar follows the active theme
- Offline sync architecture (SQLite + pending sync queue)
- Background sync registration
- Push notifications service (needs Firebase config + dev build)
- Navigation: RootNavigator → MainNavigator → TabNavigator with edge-swipe between root tabs
- **Smart sensor tracking** — hardware Pedometer steps, inline timer, reps counter, water tracker (auto-completes tasks when goal reached)
- Adaptive Create screen — task title now nudges running/walking, cooking, cleaning, and focus tasks into the right form module
- Subscription screen refresh — renamed plans, recurrence badges, and upgrade entry points from Profile + Settings + Create
- Social screen refreshed to use swipeable sub-tabs and a hero/header pattern consistent with the main tabs

**Quick Capture goal filtering (May 2026)**
- Each `RoutineBundle` now has a `goals` array mapping it to relevant goal keys
- `getBundlesForGoals(goals)` filters bundles to only show ones relevant to the user's selected goals
- TodayScreen fetches user goals from `/auth/me` and passes them to `getBundlesForGoals`
- Falls back to all bundles if user has no goals set
- Fitness user sees: Morning Reset, Weekly Reset, Comeback Reset
- Productivity/Learning user sees: Deep Work Stack, Home Reset, Weekly Reset, Comeback Reset

### Home Screen Enhancements (May 2026)

**Duplicates removed:**
- Removed standalone `Routine bundles` horizontal scroll section — was showing the same `ROUTINE_BUNDLES` data already shown in `Quick Capture` chips. Now `Quick Capture` is the single source showing all bundles.
- Removed `Longest` streak from Momentum Pulse tiles — already shown in the Stats Card above. Replaced with `Level` (unique, not shown elsewhere on home).

**Improvements:**
- Quick Actions expanded from 3 to 4 buttons: Stats, Friends, Focus, Profile. Layout changed to vertical icon+label columns to fit 4 evenly.
- AI Coaching card now shows top 2 insights (priority-sorted) with priority icons instead of just 1 plain message.
- Quick Capture chips now show all bundles (not just first 4) with accent-colored borders.

**ProgressScreen:**
- Removed duplicate Achievements section — achievements live exclusively on Profile screen.
- Fixed fake day-dot week grid — was using `completedToday > 0` for all days up to today (misleading). Now uses real trend data from the last weekly analytics entry.

**ProfileScreen:**
- Fixed `user?.goal` (old removed field, always showed "Not set") — now fetches from `/auth/me` which returns `UserProfile.goals` JSON array.
- Supports multi-goal display: single goal shows label, two goals shows "Get Fit + Learn More" format.

The following old/duplicate screens were deleted during cleanup:

| Deleted | Replaced By |
|---------|-------------|
| `features/tasks/screens/HomeScreen.tsx` | `screens/TodayScreen.tsx` |
| `features/profile/screens/ProfileScreen.tsx` | `screens/ProfileScreenV2.tsx` |
| `features/social/screens/SocialScreen.tsx` | `screens/SocialScreen.tsx` |
| `features/tasks/screens/CreateTaskScreen.tsx` | `screens/CreateScreen.tsx` |
| `features/tasks/screens/StatsScreen.tsx` | `screens/ProgressScreen.tsx` |
| `features/tasks/screens/ActivityScreen.tsx` | (not used — removed) |

### Reanimated Removal

`react-native-reanimated` was removed due to build instability. The following features were removed with it:

- Animated FAB (FloatingActionButton)
- XPBurst animation
- CircularProgressRing (animated)
- XPProgressBar (animated)
- StreakWidget (animated)
- BottomSheet (animated)
- TaskCard swipe gestures
- Skeleton loaders
- All haptic feedback calls

These can be re-added in Phase 2 when build stability is confirmed.

### Performance Optimizations Applied

- 20+ database indexes (10-100x query speedup on large datasets)
- Redis caching: dashboard (10min), leaderboard (5min), feed (2min), connections (5min)
- Cache invalidation on all mutations
- Pagination on all list endpoints
- Fixed N+1 query problems with `joinedload`
- Connection pool: pool_size=20, max_overflow=40, pool_pre_ping=True

### Security Hardening Applied

- Per-user rate limiting (not just IP-based)
- Input sanitization (XSS prevention)
- SQL injection audit — all queries use parameterization
- JWT key rotation support (current + previous key)
- CSRF protection utilities
- Password requirements: min 12 chars, uppercase, lowercase, digit, special char
- Account lockout after 5 failed login attempts (30-minute lockout)
- Email verification endpoints
- Secure token storage utilities (expo-secure-store)

---

### Full API & DB Audit (May 2026)

**Database redesign — 38 tables (was 13)**
- Removed `goal` from `users` — moved to new `user_profiles` table as `goals` JSON array
- Added `user_profiles` table: `avatar_url`, `bio`, `date_of_birth`, `goals`, `reminder_hour`
- Added `UniqueConstraint` on `follows`, `rivals`, `group_members`, `message_reactions`, `event_participants`
- Added `is_deleted` soft delete to `messages` and `group_messages`
- Changed `Payment.amount` and `Professional.hourly_rate` from `Float` to `Numeric(10,2)`
- Added `total_streak_days`, `updated_at` to `streaks`
- Added `badges` JSON and `created_at` to `user_stats`
- Removed orphaned `task_schedules` table (never used)
- `UserProfile` row now auto-created on every register alongside `Streak` and `UserStats`

**9 backend API bugs fixed**
- `task_service`: removed broken `joinedload(Task.completions)`
- `task_service`: `total_streak_days` now incremented on every completion
- `task_service`: `most_completions_week` off-by-one fixed
- `ai_service`: consistency index now uses `Streak.current_streak` not `total_completions`
- `auth /me`: rewrote to join `UserProfile` — returns `goals`, `reminder_hour`, `avatar_url`, `bio`
- `stats search`: replaced broken `joinedload` with explicit `UserStats`/`Streak` queries
- `ai focus_end`: level now recalculated after bonus XP
- `groups`: fixed all imports from deleted `app.models.social` to `app.models.models`
- `habits`: added 409 duplicate-log-today guard

**5 mobile/onboarding fixes**
- Login screen crash on validation error object rendered as React child
- Onboarding goals changed to multi-select (min 1, max 2)
- Onboarding task selection requires min 1
- Time picker replaced with wrap grid (all 24 hours visible)
- Mobile `.env` IP corrected to match local network