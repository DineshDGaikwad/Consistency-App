from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Enum, BigInteger
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.db.session import Base

# Re-export group models from main models to avoid duplicate class registration
from app.models.models import Group, GroupMember, GroupChallenge  # noqa: F401


class ConnectionStatus(str, enum.Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    BLOCKED = "blocked"


class Connection(Base):
    __tablename__ = "connections"

    id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(BigInteger, ForeignKey("users.id"), nullable=False)
    connected_user_id = Column(BigInteger, ForeignKey("users.id"), nullable=False)
    status = Column(Enum(ConnectionStatus), default=ConnectionStatus.PENDING, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    accepted_at = Column(DateTime, nullable=True)

    user = relationship("User", foreign_keys=[user_id], backref="connections_sent")
    connected_user = relationship("User", foreign_keys=[connected_user_id], backref="connections_received")


class ChallengeParticipant(Base):
    __tablename__ = "challenge_participants"

    id = Column(BigInteger, primary_key=True, index=True)
    challenge_id = Column(BigInteger, ForeignKey("group_challenges.id"), nullable=False)
    user_id = Column(BigInteger, ForeignKey("users.id"), nullable=False)
    progress = Column(Integer, default=0, nullable=False)
    completed = Column(Boolean, default=False, nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", backref="challenge_participations")


class ActivityFeed(Base):
    __tablename__ = "activity_feed"

    id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(BigInteger, ForeignKey("users.id"), nullable=False)
    activity_type = Column(String(50), nullable=False)
    data = Column(Text, nullable=True)
    visibility = Column(String(20), default="connections", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", backref="activities")
