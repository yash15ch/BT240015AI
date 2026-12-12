"""AI Career Guidance, Skill Development System, and Context-Aware Career CoPilot routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.ai_service import (
    build_skill_seed_items,
    generate_career_guidance,
    generate_topic_study_guide,
    run_career_copilot_chat,
)
from app.database import get_db
from app.models import (
    AptitudeSubmission,
    CopilotMessage,
    MockInterviewSession,
    ResumeScan,
    SkillProgress,
    User,
)
from app.schemas import (
    CareerGuidanceRequest,
    CareerGuidanceResponse,
    CopilotChatRequest,
    CopilotChatResponse,
    CopilotMessageOut,
    SkillProgressOut,
    SkillStatusUpdateRequest,
    TopicGuideRequest,
    TopicGuideResponse,
)
from app.security import get_current_user

router = APIRouter(prefix="/api/copilot", tags=["AI Career Guidance & CoPilot"])


def _load_candidate_context(user_id: int, role: str, scan_id: int | None, db: Session) -> dict:
    """Gather latest resume scan, aptitude score, interview score, and skill progress."""
    scan: ResumeScan | None = None
    if scan_id is not None:
        scan = (
            db.query(ResumeScan)
            .filter(ResumeScan.id == scan_id, ResumeScan.user_id == user_id)
            .first()
        )
    if scan is None:
        scan = (
            db.query(ResumeScan)
            .filter(ResumeScan.user_id == user_id)
            .order_by(ResumeScan.created_at.desc(), ResumeScan.id.desc())
            .first()
        )

    latest_apt = (
        db.query(AptitudeSubmission)
        .filter(AptitudeSubmission.user_id == user_id)
        .order_by(AptitudeSubmission.created_at.desc(), AptitudeSubmission.id.desc())
        .first()
    )
    latest_int = (
        db.query(MockInterviewSession)
        .filter(MockInterviewSession.user_id == user_id)
        .order_by(MockInterviewSession.created_at.desc(), MockInterviewSession.id.desc())
        .first()
    )

    analysis = scan.analysis_payload if scan else {}
    skill_matrix = analysis.get("skill_matrix", {})
    matched_companies = [
        m.get("company")
        for m in analysis.get("company_matches", [])
        if isinstance(m, dict) and m.get("company")
    ]

    return {
        "scan": scan,
        "target_role": role or (scan.target_role if scan else "Python Backend Developer"),
        "resume_text": scan.extracted_text if scan else "",
        "ats_score": scan.ats_score if scan else None,
        "detected_skills": skill_matrix.get("detected_skills", []),
        "missing_gaps": skill_matrix.get("missing_gaps", []),
        "detected_projects": analysis.get("detected_projects", []),
        "matched_companies": matched_companies,
        "aptitude_score": latest_apt.score if latest_apt else None,
        "interview_score": latest_int.overall_score if latest_int else None,
    }


def _sync_skill_items(
    user_id: int,
    target_role: str,
    missing_gaps: list[str],
    detected_skills: list[str],
    db: Session,
) -> list[SkillProgress]:
    """Ensure the user has tracked skill development rows for their current target role."""
    existing = (
        db.query(SkillProgress)
        .filter(SkillProgress.user_id == user_id)
        .order_by(SkillProgress.id.asc())
        .all()
    )
    existing_names = {item.skill_name.lower() for item in existing}

    seeds = build_skill_seed_items(
        target_role=target_role,
        missing_gaps=missing_gaps,
        detected_skills=detected_skills,
    )
    added = False
    for seed in seeds:
        if seed["skill_name"].lower() not in existing_names:
            row = SkillProgress(
                user_id=user_id,
                skill_name=seed["skill_name"],
                target_role=seed["target_role"],
                priority=seed["priority"],
                target_companies=seed["target_companies"],
                practice_task=seed["practice_task"],
                resource_url=seed["resource_url"],
                status=seed["status"],
            )
            db.add(row)
            existing_names.add(seed["skill_name"].lower())
            added = True

    if added:
        db.commit()
        existing = (
            db.query(SkillProgress)
            .filter(SkillProgress.user_id == user_id)
            .order_by(SkillProgress.id.asc())
            .all()
        )
    return existing


@router.post("/guidance", response_model=CareerGuidanceResponse)
def get_career_guidance(
    payload: CareerGuidanceRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerGuidanceResponse:
    """Generate a domain + company-aligned placement plan and 'What to Add in Resume' checklist."""
    ctx = _load_candidate_context(
        user_id=current_user.id,
        role=payload.role.strip(),
        scan_id=payload.scan_id,
        db=db,
    )

    _sync_skill_items(
        user_id=current_user.id,
        target_role=ctx["target_role"],
        missing_gaps=ctx["missing_gaps"],
        detected_skills=ctx["detected_skills"],
        db=db,
    )

    guidance_dict, ai_mode = generate_career_guidance(
        target_role=ctx["target_role"],
        resume_text=ctx["resume_text"],
        ats_score=ctx["ats_score"],
        detected_skills=ctx["detected_skills"],
        missing_gaps=ctx["missing_gaps"],
        detected_projects=ctx["detected_projects"],
        aptitude_score=ctx["aptitude_score"],
        interview_score=ctx["interview_score"],
        matched_companies=ctx["matched_companies"],
    )

    return CareerGuidanceResponse(
        target_role=ctx["target_role"],
        source_scan_id=ctx["scan"].id if ctx["scan"] else None,
        ai_mode=ai_mode,
        **guidance_dict,
    )


@router.get("/skills", response_model=list[SkillProgressOut])
def list_skill_progress(
    role: str = "Python Backend Developer",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SkillProgressOut]:
    """List (and auto-initialize if empty) the user's Skill Development System items."""
    ctx = _load_candidate_context(
        user_id=current_user.id,
        role=role.strip(),
        scan_id=None,
        db=db,
    )
    items = _sync_skill_items(
        user_id=current_user.id,
        target_role=ctx["target_role"],
        missing_gaps=ctx["missing_gaps"],
        detected_skills=ctx["detected_skills"],
        db=db,
    )
    return [SkillProgressOut.model_validate(item) for item in items]


@router.put("/skills/{skill_id}", response_model=SkillProgressOut)
def update_skill_status(
    skill_id: int,
    payload: SkillStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillProgressOut:
    """Update mastery status ('not_started' | 'in_progress' | 'mastered') for a tracked skill."""
    item = (
        db.query(SkillProgress)
        .filter(SkillProgress.id == skill_id, SkillProgress.user_id == current_user.id)
        .first()
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Skill progress item not found.",
        )

    item.status = payload.status
    db.commit()
    db.refresh(item)
    return SkillProgressOut.model_validate(item)


@router.post("/chat", response_model=CopilotChatResponse)
def chat_with_career_copilot(
    payload: CopilotChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CopilotChatResponse:
    """Send a question to the live API-powered AI Career CoPilot grounded in user context."""
    ctx = _load_candidate_context(
        user_id=current_user.id,
        role=payload.role.strip(),
        scan_id=payload.scan_id,
        db=db,
    )

    skills = _sync_skill_items(
        user_id=current_user.id,
        target_role=ctx["target_role"],
        missing_gaps=ctx["missing_gaps"],
        detected_skills=ctx["detected_skills"],
        db=db,
    )
    skill_summary = [f"{s.skill_name}: {s.status}" for s in skills]

    prior_msgs = (
        db.query(CopilotMessage)
        .filter(CopilotMessage.user_id == current_user.id)
        .order_by(CopilotMessage.created_at.desc(), CopilotMessage.id.desc())
        .limit(6)
        .all()
    )
    recent_history = [
        {"sender_role": m.sender_role, "content": m.content}
        for m in reversed(prior_msgs)
    ]

    reply_text, ai_mode = run_career_copilot_chat(
        user_message=payload.message.strip(),
        target_role=ctx["target_role"],
        resume_text=ctx["resume_text"],
        ats_score=ctx["ats_score"],
        detected_skills=ctx["detected_skills"],
        missing_gaps=ctx["missing_gaps"],
        detected_projects=ctx["detected_projects"],
        aptitude_score=ctx["aptitude_score"],
        interview_score=ctx["interview_score"],
        skill_summary=skill_summary,
        recent_history=recent_history,
        matched_companies=ctx["matched_companies"],
    )

    user_msg = CopilotMessage(
        user_id=current_user.id,
        sender_role="user",
        target_role=ctx["target_role"],
        content=payload.message.strip(),
        ai_mode="user",
    )
    assistant_msg = CopilotMessage(
        user_id=current_user.id,
        sender_role="assistant",
        target_role=ctx["target_role"],
        content=reply_text,
        ai_mode=ai_mode,
    )
    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    context_used = [f"Role: {ctx['target_role']}"]
    if ctx["scan"] is not None:
        context_used.append(f"Resume: {ctx['scan'].filename} ({ctx['ats_score']}% ATS)")
    if ctx["aptitude_score"] is not None:
        context_used.append(f"Aptitude: {ctx['aptitude_score']}%")
    if ctx["interview_score"] is not None:
        context_used.append(f"Mock Interview: {ctx['interview_score']}%")
    context_used.append(f"Skills Tracked: {len(skills)}")

    return CopilotChatResponse(
        user_message=CopilotMessageOut.model_validate(user_msg),
        assistant_message=CopilotMessageOut.model_validate(assistant_msg),
        context_used=context_used,
    )


@router.get("/history", response_model=list[CopilotMessageOut])
def get_copilot_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CopilotMessageOut]:
    """Retrieve persisted AI Career CoPilot messages for the authenticated user."""
    messages = (
        db.query(CopilotMessage)
        .filter(CopilotMessage.user_id == current_user.id)
        .order_by(CopilotMessage.created_at.asc(), CopilotMessage.id.asc())
        .all()
    )
    return [CopilotMessageOut.model_validate(m) for m in messages]


@router.delete("/history")
def clear_copilot_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    """Clear the authenticated user's AI Career CoPilot chat history."""
    db.query(CopilotMessage).filter(CopilotMessage.user_id == current_user.id).delete()
    db.commit()
    return {"cleared": True}


@router.post("/learn-resource", response_model=TopicGuideResponse)
def generate_resource_output(
    payload: TopicGuideRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TopicGuideResponse:
    """Run any Career Plan, Skill Tracker, or Roadmap link through the AI API to return structured output."""
    ctx = _load_candidate_context(
        user_id=current_user.id,
        role=payload.role.strip(),
        scan_id=payload.scan_id,
        db=db,
    )
    guide, ai_mode = generate_topic_study_guide(
        topic=payload.topic.strip(),
        category=payload.category.strip(),
        target_role=ctx["target_role"],
        context=payload.context,
        detected_skills=ctx["detected_skills"],
        missing_gaps=ctx["missing_gaps"],
    )
    return TopicGuideResponse(
        topic=payload.topic.strip(),
        category=payload.category.strip(),
        target_role=ctx["target_role"],
        ai_mode=ai_mode,
        **guide,
    )
