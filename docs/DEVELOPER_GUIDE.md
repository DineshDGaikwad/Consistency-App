# Consistency App — Developer Guide

> Complete guide for setup, development workflow, deployment, and configuration.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start (5 Minutes)](#quick-start-5-minutes)
- [Backend Setup (Detailed)](#backend-setup-detailed)
- [Mobile Setup (Detailed)](#mobile-setup-detailed)
- [Development Workflow](#development-workflow)
- [Project Structure](#project-structure)
- [Adding New Features](#adding-new-features)
- [Push Notifications Setup](#push-notifications-setup)
- [Production Deployment](#production-deployment)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18+ LTS | https://nodejs.org |
| Python | 3.9+ | https://python.org |
| Docker Desktop | Latest | https://docker.com |
| Git | Latest | https://git-scm.com |

### Mobile Development

| Platform | Tool |
|----------|------|
| Physical Device | Expo Go (App Store / Play Store) |
| iOS Simulator | Xcode 14+ (Mac only) |
| Android Emulator | Android Studio |

### Verify Installation

```bash
node --version    # v18.0.0+
python3 --version # 3.9.0+
docker --version  # 20.0.0+
git --version     # 2.0.0+
```

---

## Quick Start (5 Minutes)

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/consistency-app.git
cd consistency-app
```

### 2. Start Backend

```bash
cd backend
docker compose up -d
python3 -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env           # Edit with your settings
python init_mongodb.py
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0
```

### 3. Start Mobile

```bash
cd mobile
npm install
# Set your machine's local IP
REACT_NATIVE_PACKAGER_HOSTNAME=<YOUR_IP> npx expo start --lan --port 8082
# Windows PowerShell:
# $env:REACT_NATIVE_PACKAGER_HOSTNAME="<YOUR_IP>"; npx expo start --lan --port 8082
```

### 4. Open App

- Install Expo Go on your phone
- Ensure phone and computer are on the same Wi-Fi
- Scan the QR code from the terminal

### Health Check

```bash
curl http://localhost:8000/health/detailed
# Expected: {"database": "healthy", "redis": "healthy", "mongodb": "healthy"}
```

---

## Backend Setup (Detailed)

### Infrastructure (Docker)

```bash
cd backend

# Start all services (MySQL + Redis)
docker compose up -d

# Check status
docker compose ps

# View logs
docker compose logs -f

# Stop services
docker compose down
```

**Services started:**
- MySQL 8.0 on port 3306
- Redis 7 on port 6379

### Python Environment

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate     # Mac/Linux
venv\Scripts\activate        # Windows

# Install dependencies
pip install -r requirements.txt
```

### Environment Configuration

```bash
cp .env.example .env
```

Key variables in `.env`:

```env
DATABASE_URL=mysql+pymysql://consistency:consistency@localhost:3306/consistency_db
REDIS_URL=redis://localhost:6379/0
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-secret-key-min-32-chars
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=30
SENTRY_DSN=your_sentry_dsn (optional)
FCM_SERVER_KEY=your_fcm_key (for push notifications)
ENVIRONMENT=development
```

### Database Migrations

```bash
# Apply all migrations
alembic upgrade head

# Check migration status
alembic current

# Create new migration
alembic revision --autogenerate -m "description"

# Rollback one migration
alembic downgrade -1
```

### Initialize MongoDB

```bash
python init_mongodb.py
```

### Start Backend Server

```bash
# Development (with hot reload)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Production
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

API docs available at: `http://localhost:8000/docs`

---

## Mobile Setup (Detailed)

### Install Dependencies

```bash
cd mobile
npm install
```

### Environment Configuration

Create `mobile/.env`:

```env
API_URL=http://<YOUR_MACHINE_IP>:8000/api/v1
```

Find your local IP:
- Mac/Linux: `ifconfig | grep inet`
- Windows: `ipconfig` → look for IPv4 Address

### Start Development Server

```bash
# With LAN (recommended for physical device)
npx expo start --lan --port 8082

# With tunnel (if LAN doesn't work)
npx expo start --tunnel

# Clear cache if issues
npx expo start --clear --lan --port 8082
```

### Push Notifications Note

Push notifications were removed from Expo Go in SDK 53. To test push notifications you need a development build:

```bash
# Install EAS CLI
npm install -g eas-cli
eas login
eas build --platform android --profile development
```

All other features work normally in Expo Go.

---

## Development Workflow

### Daily Workflow

```bash
# Terminal 1 — Backend
cd backend
source venv/bin/activate
docker compose up -d
uvicorn app.main:app --reload --host 0.0.0.0

# Terminal 2 — Mobile
cd mobile
$env:REACT_NATIVE_PACKAGER_HOSTNAME="<YOUR_IP>"
npx expo start --lan --port 8082
```

### Branch Strategy

```
main           — Production-ready code
develop        — Development branch

feature/task-categories
feature/push-notifications
feature/social-features

bugfix/streak-calculation
bugfix/offline-sync

hotfix/critical-auth-bug
```

### Commit Convention

```
<type>(<scope>): <subject>

Types:
  feat      — New feature
  fix       — Bug fix
  docs      — Documentation
  style     — Formatting only
  refactor  — Code restructuring
  test      — Tests
  chore     — Maintenance

Examples:
  feat(tasks): add task categories
  fix(auth): resolve token expiration issue
  refactor(backend): optimize dashboard query
```

---

## Project Structure

### Backend

```
backend/
├── app/
│   ├── main.py              # FastAPI app entry point
│   ├── core/
│   │   ├── config.py        # Settings from .env
│   │   ├── security.py      # JWT utilities
│   │   └── sentry.py        # Error tracking
│   ├── api/v1/              # Route handlers (16 routers)
│   ├── models/              # SQLAlchemy models
│   ├── schemas/             # Pydantic request/response schemas
│   ├── services/            # Business logic
│   └── db/                  # Database setup
├── alembic/versions/        # Database migrations
├── requirements.txt
└── docker-compose.yml
```

### Mobile

```
mobile/src/
├── features/               # Domain-driven feature modules
│   ├── auth/               # Login, Register screens + hooks
│   ├── tasks/              # Task-related screens + hooks
│   ├── social/             # Social tabs + hooks
│   ├── subscription/       # Membership plans + entitlement hooks
│   └── profile/            # Profile-related hooks
├── screens/                # Active screens used by navigation
│   ├── TodayScreen.tsx     # Home tab
│   ├── CreateScreen.tsx    # Create tab (adaptive task form + plan-aware recurrence)
│   ├── ProgressScreen.tsx  # Stats tab
│   ├── SocialScreen.tsx    # Social tab
│   └── ProfileScreenV2.tsx # Profile tab
├── components/             # Shared UI components
├── navigation/             # RootNavigator + types
├── services/               # API client, push notifications
├── store/                  # Zustand stores
├── hooks/                  # Shared hooks
├── design-system/          # Theme tokens, colors
└── utils/                  # Utilities
```

**Active screens (used by navigation):**
- `screens/TodayScreen.tsx` (replaces old HomeScreen)
- `screens/ProfileScreenV2.tsx` (replaces old ProfileScreen)
- `screens/SocialScreen.tsx` (replaces old features/social version)
- `screens/CreateScreen.tsx` (replaces old CreateTaskScreen)
- `screens/ProgressScreen.tsx` (replaces old StatsScreen)
- `features/subscription/screens/SubscriptionScreen.tsx` (stack screen for memberships and renewals)

---

## Adding New Features

### New Backend Endpoint

**1. Schema** (`app/schemas/feature.py`):

```python
from pydantic import BaseModel

class FeatureCreate(BaseModel):
    name: str
    value: int
```

**2. Model** (`app/models/feature.py`):

```python
from sqlalchemy import Column, Integer, String
from app.db.base import Base

class Feature(Base):
    __tablename__ = "features"
    id = Column(Integer, primary_key=True)
    name = Column(String(255))
```

**3. Router** (`app/api/v1/feature.py`):

```python
from fastapi import APIRouter, Depends
from app.core.security import get_current_user

router = APIRouter()

@router.get("/")
async def list_features(current_user = Depends(get_current_user)):
    return []
```

**4. Register router** (`app/main.py`):

```python
from app.api.v1 import feature
app.include_router(feature.router, prefix="/api/v1/features", tags=["features"])
```

**5. Migration**:

```bash
alembic revision --autogenerate -m "add features table"
alembic upgrade head
```

### New Mobile Screen

**1. Create screen** (`src/screens/NewScreen.tsx`):

```tsx
import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@/design-system/theme';

export default function NewScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Text style={{ color: colors.text }}>New Screen</Text>
    </View>
  );
}
```

**2. Add to navigator** (`src/navigation/RootNavigator.tsx`):

```tsx
import NewScreen from '@/screens/NewScreen';
// Add to Stack.Screen or Tab.Screen
<Stack.Screen name="NewScreen" component={NewScreen} />
```

---

## Push Notifications Setup

### Overview

Push notifications require Firebase Cloud Messaging (FCM). The backend service is fully implemented — you only need to configure Firebase credentials.

### Step 1: Create Firebase Project

1. Go to https://console.firebase.google.com
2. Click "Add project" → name it "Consistency App"
3. Disable Google Analytics (optional)
4. Click "Create project"

### Step 2: Add Android App

1. In Firebase Console → "Add app" → Android
2. Package name: `com.anonymous.mobile` (from `app.json`)
3. Download `google-services.json`
4. Place in `mobile/` directory

### Step 3: Add iOS App

1. In Firebase Console → "Add app" → iOS
2. Bundle ID: `com.anonymous.mobile`
3. Download `GoogleService-Info.plist`
4. Place in `mobile/` directory

### Step 4: Get FCM Server Key

1. Firebase Console → Project Settings → Cloud Messaging tab
2. Enable "Cloud Messaging API (Legacy)"
3. Copy "Server key"
4. Add to `backend/.env`:
   ```
   FCM_SERVER_KEY=your_server_key_here
   ```

### Step 5: Configure Expo

```bash
cd mobile
npm install -g eas-cli
eas login
eas build:configure
```

### Step 6: Build Development Client

```bash
# Android
eas build --platform android --profile development

# iOS
eas build --platform ios --profile development
```

### Notes

- Push notifications do NOT work in Expo Go (removed in SDK 53)
- All notification code is implemented — only Firebase credentials needed
- Backend automatically sends notifications for: level up, streak milestones (7/14/30/60/100 days), connection requests, group messages

### If You Get "Unable to resolve expo-device"

```bash
cd mobile
npm install expo-device expo-constants
npx expo start --clear
```

---

## Production Deployment

### Backend — Railway (Recommended for MVP)

```bash
# Install Railway CLI
npm install -g @railway/cli
railway login

# Initialize and deploy
cd backend
railway init
railway add mysql
railway add redis

# Set environment variables
railway variables set DATABASE_URL="mysql+pymysql://..."
railway variables set REDIS_URL="redis://..."
railway variables set JWT_SECRET="your-64-char-secret"
railway variables set MONGODB_URI="mongodb+srv://..."
railway variables set CORS_ORIGINS='["https://your-app.com"]'

# Deploy
railway up

# Run migrations
railway run alembic upgrade head
```

### Backend — Docker (Self-hosted)

```bash
# Build image
docker build -t consistency-backend .

# Run with environment file
docker run -d \
  --env-file .env.production \
  -p 8000:8000 \
  consistency-backend
```

### Backend — Heroku

```bash
heroku create your-app-name
heroku addons:create heroku-postgresql
heroku addons:create heroku-redis

heroku config:set JWT_SECRET="your-secret"
heroku config:set MONGODB_URI="mongodb+srv://..."

git push heroku main
heroku run alembic upgrade head
```

### Mobile — Expo EAS Build

```bash
cd mobile

# Configure EAS
eas build:configure

# Build for stores
eas build --platform android --profile production
eas build --platform ios --profile production

# Submit to stores
eas submit --platform android
eas submit --platform ios
```

### Pre-Deployment Checklist

#### Backend
- [ ] All endpoints tested
- [ ] `alembic upgrade head` run on production DB
- [ ] Redis caching verified
- [ ] Sentry DSN configured
- [ ] JWT_SECRET is strong (64+ chars)
- [ ] CORS_ORIGINS set to production domain only
- [ ] Database backups configured
- [ ] SSL certificate active

#### Mobile
- [ ] API_URL pointing to production backend
- [ ] App icons created (1024x1024)
- [ ] Splash screen created
- [ ] App store screenshots prepared
- [ ] Privacy policy URL set in app.json
- [ ] `google-services.json` and `GoogleService-Info.plist` included
- [ ] Production EAS build tested on device

---

## API & Logic Fixes (May 2026)

Full audit of every API endpoint and service. All issues found and fixed in one pass.

### Backend API Bugs Fixed

| File | Bug | Fix |
|------|-----|-----|
| `task_service.py` | `joinedload(Task.completions)` — `completions` relationship doesn't exist on `Task` model, would crash on any task list call | Removed the joinedload |
| `task_service.py` | `total_streak_days` (new field) never incremented on task completion | Added `+= 1` on every successful completion |
| `task_service.py` | `most_completions_week` personal record off-by-one — current completion not yet committed when counted | Added `+ 1` to the count |
| `ai_service.py` | `compute_consistency_index` used `stats.total_completions` as the streak score signal instead of actual `Streak.current_streak` | Fixed to query `Streak` table directly |
| `auth.py /me` | Returned raw `User` object but `UserProfile` schema expected `goal` field which was removed from `User` | Rewrote to join `UserProfile` and return full profile dict including `goals`, `reminder_hour`, `avatar_url`, `bio` |
| `stats.py search` | `joinedload(User.stats)` and `joinedload(User.streak)` — neither relationship exists on `User` model | Replaced with explicit per-user queries for `UserStats` and `Streak` |
| `ai.py focus_end` | Bonus XP added to `stats.xp` but `stats.level` not recalculated — level would stay stale | Added `stats.level = max(1, stats.xp // 100)` after XP update |
| `groups.py` | Imported `Group`, `GroupMember`, `GroupChallenge` from `app.models.social` (old deleted file) — would crash on any group endpoint | Fixed all imports to `app.models.models` |
| `habits.py` | No duplicate-log-today guard — user could log the same habit multiple times per day, inflating streaks | Added 409 check: queries for existing log since `today_start` before inserting |

### Onboarding Flow Fixes

| Change | Detail |
|--------|--------|
| Goals changed to multi-select | Was single select — now supports 1 or 2 goals |
| Goal min/max enforced | Min 1 required (Continue disabled until selected), max 2 (unselected cards dim at 40% opacity) |
| Task selection min enforced | Was skippable — now requires min 1 task selected |
| Task max stays at 3 | No change |
| Time picker changed from horizontal scroll to wrap grid | All 24 hours visible at once, tap to select with haptic feedback |
| `reminder_hour` now actually saved | Was collected but silently ignored — now stored in `user_profiles.reminder_hour` |
| `goals` now stored as JSON array | `user_profiles.goals = ["fitness", "learning"]` instead of a plain string on `users.goal` |

### Database Redesign Summary

See [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md#database-schema-mysql--38-tables) for the full table list and change log.

Key structural changes:
- `goal TEXT` removed from `users` table
- New `user_profiles` table added (1:1 with users)
- `UserProfile` row created automatically on every `register` call alongside `Streak` and `UserStats`
- `seed_users.py` updated to match new schema
- All tables recreated from SQLAlchemy models (clean slate)

---

## Troubleshooting

### Backend Won't Start

```bash
# Check Docker services
docker compose ps
docker compose logs mysql
docker compose logs redis

# Restart services
docker compose down
docker compose up -d

# Check Python environment
source venv/bin/activate
pip install -r requirements.txt
```

### Mobile Can't Connect to Backend

1. Ensure phone and computer are on the same Wi-Fi network
2. Check your machine's IP: `ipconfig` (Windows) or `ifconfig` (Mac)
3. Set correct IP:
   ```bash
   # PowerShell
   $env:REACT_NATIVE_PACKAGER_HOSTNAME="192.168.x.x"
   npx expo start --lan --port 8082
   ```
4. Test backend is reachable: `curl http://192.168.x.x:8000/health`

### Expo Metro Bundler Issues

```bash
cd mobile

# Clear cache and restart
npx expo start --clear

# Full reset
Remove-Item -Recurse -Force node_modules
Remove-Item -Recurse -Force .expo
Remove-Item package-lock.json
npm install
npx expo start --clear
```

### Database Migration Errors

```bash
cd backend

# Check current state
alembic current

# If heads diverge
alembic merge heads -m "merge"
alembic upgrade head
```

### Redis Connection Error

```bash
# Check Redis is running
docker compose ps redis

# Restart Redis
docker compose restart redis

# Test connection
redis-cli ping   # should return PONG
```
