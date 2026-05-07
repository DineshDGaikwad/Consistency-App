from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.db.session import get_db
from app.schemas.schemas import SubscriptionOut, SubscribeRequest
from app.models.models import Subscription, User, UserStats, Streak
from app.utils.deps import get_current_user
from app.services.subscription_service import (
    PAID_PLAN_KEYS,
    STREAK_DISCOUNT_THRESHOLD,
    apply_subscription_purchase,
    build_subscription_payload,
    get_plan_coin_cost,
)

router = APIRouter()


@router.get("/status", response_model=SubscriptionOut)
def subscription_status(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.user_id == user.id).first()
    if not sub:
        # Auto-create free tier
        sub = Subscription(user_id=user.id, plan="free", status="active")
        db.add(sub)
        db.commit()
        db.refresh(sub)
    return SubscriptionOut(**build_subscription_payload(sub))


@router.post("/subscribe", response_model=SubscriptionOut)
def subscribe(
    data: SubscribeRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if data.plan not in PAID_PLAN_KEYS:
        raise HTTPException(status_code=400, detail="Invalid plan")

    stats = db.query(UserStats).filter(UserStats.user_id == user.id).first()
    streak = db.query(Streak).filter(Streak.user_id == user.id).first()
    cur_streak = streak.current_streak if streak else 0

    cost = get_plan_coin_cost(data.plan, cur_streak)

    if not stats or (stats.coins or 0) < cost:
        raise HTTPException(status_code=402, detail=f"Insufficient coins. Need {cost} coins.")

    stats.coins -= cost

    sub = db.query(Subscription).filter(Subscription.user_id == user.id).first()
    if not sub:
        sub = Subscription(user_id=user.id)
        db.add(sub)

    apply_subscription_purchase(sub, data.plan)
    db.commit()
    db.refresh(sub)
    return SubscriptionOut(**build_subscription_payload(sub))


@router.post("/renew", response_model=SubscriptionOut)
def renew(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.user_id == user.id).first()
    if not sub or sub.plan == "free":
        raise HTTPException(status_code=400, detail="No active paid subscription to renew")

    stats = db.query(UserStats).filter(UserStats.user_id == user.id).first()
    streak = db.query(Streak).filter(Streak.user_id == user.id).first()
    cur_streak = streak.current_streak if streak else 0

    cost = get_plan_coin_cost(sub.plan, cur_streak)

    if not stats or (stats.coins or 0) < cost:
        raise HTTPException(status_code=402, detail=f"Insufficient coins. Need {cost} coins.")

    stats.coins -= cost
    apply_subscription_purchase(sub, sub.plan)
    db.commit()
    db.refresh(sub)
    return SubscriptionOut(**build_subscription_payload(sub))


@router.post("/freeze-streak")
def freeze_streak(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.user_id == user.id).first()
    if not sub or sub.plan == "free":
        raise HTTPException(status_code=403, detail="Streak freeze requires Momentum or Horizon")
    if sub.streak_freeze_count <= 0:
        raise HTTPException(status_code=400, detail="No streak freezes remaining")

    streak = db.query(Streak).filter(Streak.user_id == user.id).first()
    if streak:
        from datetime import date
        streak.last_completed_date = date.today()  # prevent streak reset tonight

    sub.streak_freeze_count -= 1
    db.commit()
    return {"status": "frozen", "freezes_remaining": sub.streak_freeze_count}
