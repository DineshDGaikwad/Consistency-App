from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from app.models.models import Subscription


PLAN_DEFINITIONS: dict[str, dict[str, Any]] = {
    "free": {
        "display_name": "Free Daily",
        "duration_days": None,
        "coin_cost": 0,
        "streak_freezes": 0,
        "allowed_schedules": ["daily"],
        "task_creation_mode": "daily_only",
        "feature_flags": ["basic_tracking", "manual_and_sensor_tasks", "offline_sync"],
    },
    "pro": {
        "display_name": "Momentum",
        "duration_days": 30,
        "coin_cost": 240,
        "streak_freezes": 3,
        "allowed_schedules": ["daily", "weekly", "monthly"],
        "task_creation_mode": "extended_recurring",
        "feature_flags": [
            "basic_tracking",
            "manual_and_sensor_tasks",
            "offline_sync",
            "ai_suggestions",
            "streak_freeze",
            "monthly_plans",
            "group_challenges",
        ],
    },
    "elite": {
        "display_name": "Horizon",
        "duration_days": 365,
        "coin_cost": 720,
        "streak_freezes": 12,
        "allowed_schedules": ["daily", "weekly", "monthly", "yearly"],
        "task_creation_mode": "long_horizon",
        "feature_flags": [
            "basic_tracking",
            "manual_and_sensor_tasks",
            "offline_sync",
            "ai_suggestions",
            "streak_freeze",
            "monthly_plans",
            "yearly_plans",
            "group_challenges",
            "priority_insights",
            "professional_access",
        ],
    },
}

PAID_PLAN_KEYS = tuple(key for key in PLAN_DEFINITIONS if key != "free")
STREAK_DISCOUNT_THRESHOLD = 7
STREAK_DISCOUNT_MULTIPLIER = 0.8
PAID_ONLY_SCHEDULES = {"monthly", "yearly"}


def get_plan_definition(plan: str) -> dict[str, Any]:
    definition = PLAN_DEFINITIONS.get(plan)
    if not definition:
        raise ValueError(f"Unknown subscription plan: {plan}")
    return definition


def is_subscription_active(subscription: Subscription | None, now: datetime | None = None) -> bool:
    if subscription is None:
        return False
    if subscription.plan == "free":
        return True
    if subscription.status != "active":
        return False
    if subscription.expires_at is None:
        return False
    check_time = now or datetime.utcnow()
    return subscription.expires_at >= check_time


def resolve_effective_plan(subscription: Subscription | None, now: datetime | None = None) -> str:
    if subscription and subscription.plan in PLAN_DEFINITIONS and is_subscription_active(subscription, now):
        return subscription.plan
    return "free"


def get_allowed_schedules(subscription: Subscription | None, now: datetime | None = None) -> list[str]:
    plan = resolve_effective_plan(subscription, now)
    return list(get_plan_definition(plan)["allowed_schedules"])


def get_schedule_upgrade_message(schedule_type: str) -> str:
    if schedule_type == "monthly":
        return "Monthly plans require Momentum or Horizon."
    if schedule_type == "yearly":
        return "Yearly plans require Horizon."
    return "This recurrence is not available on your current plan."


def ensure_schedule_allowed(schedule_type: str, subscription: Subscription | None, now: datetime | None = None) -> None:
    if schedule_type not in get_allowed_schedules(subscription, now):
        raise ValueError(get_schedule_upgrade_message(schedule_type))


def get_plan_coin_cost(plan: str, streak_days: int = 0) -> int:
    definition = get_plan_definition(plan)
    cost = int(definition["coin_cost"])
    if streak_days >= STREAK_DISCOUNT_THRESHOLD and cost > 0:
        return int(cost * STREAK_DISCOUNT_MULTIPLIER)
    return cost


def build_subscription_payload(subscription: Subscription | None, now: datetime | None = None) -> dict[str, Any]:
    effective_plan = resolve_effective_plan(subscription, now)
    definition = get_plan_definition(effective_plan)
    active = is_subscription_active(subscription, now) if subscription else False
    if effective_plan == "free":
        active = True
    return {
        "plan": effective_plan,
        "plan_display_name": definition["display_name"],
        "status": subscription.status if subscription else "active",
        "expires_at": subscription.expires_at if active and subscription else None,
        "streak_freeze_count": subscription.streak_freeze_count if active and subscription else 0,
        "allowed_schedules": definition["allowed_schedules"],
        "feature_flags": definition["feature_flags"],
        "task_creation_mode": definition["task_creation_mode"],
        "is_paid": effective_plan != "free",
        "is_active": active,
    }


def apply_subscription_purchase(subscription: Subscription, plan: str, start_at: datetime | None = None) -> Subscription:
    definition = get_plan_definition(plan)
    now = start_at or datetime.utcnow()
    base_time = now
    if subscription.expires_at and subscription.expires_at > now:
        base_time = subscription.expires_at

    subscription.plan = plan
    subscription.status = "active"
    duration_days = definition["duration_days"]
    subscription.expires_at = base_time + timedelta(days=duration_days) if duration_days else None
    subscription.streak_freeze_count = int(definition["streak_freezes"])
    return subscription