"""SQLAlchemy ORM models for users and persisted resume analyses."""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    """Return a timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class User(Base):
    """Registered platform user account."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    scans: Mapped[list["ResumeScan"]] = relationship(
        "ResumeScan",
        back_populates="owner",
        cascade="all, delete-orphan",
        order_by="desc(ResumeScan.created_at)",
    )
    aptitude_submissions: Mapped[list["AptitudeSubmission"]] = relationship(
        "AptitudeSubmission",
        back_populates="owner",
        cascade="all, delete-orphan",
        order_by="desc(AptitudeSubmission.created_at)",
    )
    interview_sessions: Mapped[list["MockInterviewSession"]] = relationship(
        "MockInterviewSession",
        back_populates="owner",
        cascade="all, delete-orphan",
        order_by="desc(MockInterviewSession.created_at)",
    )
    skill_items: Mapped[list["SkillProgress"]] = relationship(
        "SkillProgress",
        back_populates="owner",
        cascade="all, delete-orphan",
        order_by="desc(SkillProgress.created_at)",
    )
    copilot_messages: Mapped[list["CopilotMessage"]] = relationship(
        "CopilotMessage",
        back_populates="owner",
        cascade="all, delete-orphan",
        order_by="asc(CopilotMessage.created_at)",
    )


class ResumeScan(Base):
    """Persisted ATS resume analysis linked to an owning user."""

    __tablename__ = "resume_scans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    target_role: Mapped[str] = mapped_column(String(120), nullable=False)
    extracted_text: Mapped[str] = mapped_column(Text, nullable=False)
    ats_score: Mapped[int] = mapped_column(Integer, nullable=False)
    ai_mode: Mapped[str] = mapped_column(String(64), default="deterministic-fallback", nullable=False)
    analysis_payload: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    owner: Mapped["User"] = relationship("User", back_populates="scans")


class AptitudeSubmission(Base):
    """Persisted proctored Round-1 20-question aptitude & technical assessment submission."""

    __tablename__ = "aptitude_submissions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    target_role: Mapped[str] = mapped_column(String(120), nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    correct_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    tab_violations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    proctoring_status: Mapped[str] = mapped_column(String(64), default="Verified Clean", nullable=False)
    section_breakdown: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    owner: Mapped["User"] = relationship("User", back_populates="aptitude_submissions")


class AptitudeExamSession(Base):
    """Server-side answer key store for dynamically generated 20-Q aptitude exams."""

    __tablename__ = "aptitude_exam_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    role: Mapped[str] = mapped_column(String(120), nullable=False)
    ai_mode: Mapped[str] = mapped_column(String(64), default="deterministic-fallback", nullable=False)
    answer_key: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class SkillProgress(Base):
    """Tracked skill-building milestone for closing resume and company gaps."""

    __tablename__ = "skill_progress"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    skill_name: Mapped[str] = mapped_column(String(120), nullable=False)
    target_role: Mapped[str] = mapped_column(String(120), nullable=False)
    priority: Mapped[str] = mapped_column(String(32), default="High", nullable=False)
    target_companies: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    practice_task: Mapped[str] = mapped_column(Text, default="", nullable=False)
    resource_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="not_started", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    owner: Mapped["User"] = relationship("User", back_populates="skill_items")


class CopilotMessage(Base):
    """Persisted conversation turn with the context-aware AI Career CoPilot."""

    __tablename__ = "copilot_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    sender_role: Mapped[str] = mapped_column(String(24), nullable=False)  # 'user' | 'assistant'
    target_role: Mapped[str] = mapped_column(String(120), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    ai_mode: Mapped[str] = mapped_column(String(64), default="deterministic-fallback", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    owner: Mapped["User"] = relationship("User", back_populates="copilot_messages")


class MockInterviewSession(Base):
    """Persisted AI video mock interview session with questions, transcripts, and AI feedback."""

    __tablename__ = "mock_interview_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    role: Mapped[str] = mapped_column(String(120), nullable=False)
    questions_asked: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    candidate_transcripts: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    ai_feedback: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    overall_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    communication_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    owner: Mapped["User"] = relationship("User", back_populates="interview_sessions")
