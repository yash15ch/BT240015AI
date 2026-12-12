"""Proctored 20-Q aptitude assessment and 10-Q resume-tailored mock interview routes."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.ai_service import (
    evaluate_interview_answer_ai,
    generate_resume_tailored_interview_questions,
)
from app.assessment_service import get_aptitude_question_set, grade_aptitude_submission
from app.database import get_db
from app.models import AptitudeExamSession, AptitudeSubmission, MockInterviewSession, ResumeScan, User
from app.schemas import (
    AptitudeQuestionSet,
    AptitudeSubmissionRequest,
    AptitudeTestResultOut,
    InterviewAnswerEvaluation,
    InterviewEvaluateRequest,
    InterviewQuestionSet,
    InterviewQuestionsRequest,
    MockInterviewSessionOut,
    ProctoringLog,
    SectionBreakdownItem,
)
from app.security import get_current_user

router = APIRouter(prefix="/api/assessment", tags=["Proctored Assessment & Mock Interview"])


@router.get("/aptitude-questions", response_model=AptitudeQuestionSet)
def fetch_aptitude_questions(
    role: str = Query(default="Python Backend Developer", min_length=2, max_length=120),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AptitudeQuestionSet:
    """Return 20 section-wise MCQs (AI-generated when configured) and persist answer key server-side."""
    clean_role = role.strip()
    question_set, answer_key = get_aptitude_question_set(clean_role)
    exam_record = AptitudeExamSession(
        id=question_set.exam_id,
        user_id=current_user.id,
        role=clean_role,
        ai_mode=question_set.ai_mode,
        answer_key=answer_key,
    )
    db.add(exam_record)
    db.commit()
    return question_set


@router.post("/aptitude-submit", response_model=AptitudeTestResultOut, status_code=status.HTTP_201_CREATED)
def submit_aptitude_assessment(
    payload: AptitudeSubmissionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AptitudeTestResultOut:
    """Grade the 20-MCQ test against stored exam key, record tab violations, and persist scorecard."""
    dynamic_key = None
    if payload.exam_id:
        exam_session = (
            db.query(AptitudeExamSession)
            .filter(
                AptitudeExamSession.id == payload.exam_id,
                AptitudeExamSession.user_id == current_user.id,
            )
            .first()
        )
        if exam_session is not None:
            dynamic_key = exam_session.answer_key

    score, correct_count, total_questions, proctoring_status, breakdown = grade_aptitude_submission(
        role=payload.role.strip(),
        answers=payload.answers,
        tab_violations=payload.tab_violations,
        dynamic_answer_key=dynamic_key,
    )

    stored_payload = {
        "sections": [item.model_dump() for item in breakdown],
        "proctoring_logs": [log.model_dump() for log in payload.proctoring_logs],
        "time_taken_seconds": payload.time_taken_seconds,
    }

    record = AptitudeSubmission(
        user_id=current_user.id,
        target_role=payload.role.strip(),
        score=score,
        correct_count=correct_count,
        total_questions=total_questions,
        tab_violations=payload.tab_violations,
        proctoring_status=proctoring_status,
        section_breakdown=stored_payload,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return AptitudeTestResultOut(
        id=record.id,
        target_role=record.target_role,
        score=record.score,
        correct_count=record.correct_count,
        total_questions=record.total_questions,
        tab_violations=record.tab_violations,
        proctoring_status=record.proctoring_status,
        section_breakdown=breakdown,
        proctoring_logs=payload.proctoring_logs,
        created_at=record.created_at,
    )


@router.get("/aptitude-history", response_model=list[AptitudeTestResultOut])
def list_aptitude_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AptitudeTestResultOut]:
    """Return past proctored aptitude submissions for the authenticated user."""
    records = (
        db.query(AptitudeSubmission)
        .filter(AptitudeSubmission.user_id == current_user.id)
        .order_by(AptitudeSubmission.created_at.desc(), AptitudeSubmission.id.desc())
        .all()
    )
    results: list[AptitudeTestResultOut] = []
    for rec in records:
        raw_sections = rec.section_breakdown.get("sections", [])
        raw_logs = rec.section_breakdown.get("proctoring_logs", [])
        results.append(
            AptitudeTestResultOut(
                id=rec.id,
                target_role=rec.target_role,
                score=rec.score,
                correct_count=rec.correct_count,
                total_questions=rec.total_questions,
                tab_violations=rec.tab_violations,
                proctoring_status=rec.proctoring_status,
                section_breakdown=[SectionBreakdownItem.model_validate(s) for s in raw_sections],
                proctoring_logs=[ProctoringLog.model_validate(l) for l in raw_logs],
                created_at=rec.created_at,
            )
        )
    return results


@router.post("/interview-questions", response_model=InterviewQuestionSet)
def generate_interview_questions(
    payload: InterviewQuestionsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewQuestionSet:
    """Generate 10 deep resume-specific mock interview questions tailored to user's scan."""
    scan: ResumeScan | None = None
    if payload.scan_id is not None:
        scan = (
            db.query(ResumeScan)
            .filter(ResumeScan.id == payload.scan_id, ResumeScan.user_id == current_user.id)
            .first()
        )
    if scan is None:
        scan = (
            db.query(ResumeScan)
            .filter(ResumeScan.user_id == current_user.id)
            .order_by(ResumeScan.created_at.desc(), ResumeScan.id.desc())
            .first()
        )

    resume_text = payload.resume_text or (scan.extracted_text if scan else "")
    detected_skills = (
        scan.analysis_payload.get("skill_matrix", {}).get("detected_skills") if scan else None
    )
    missing_gaps = (
        scan.analysis_payload.get("skill_matrix", {}).get("missing_gaps") if scan else None
    )
    detected_projects = scan.analysis_payload.get("detected_projects") if scan else None
    matched_companies = (
        [
            m.get("company")
            for m in scan.analysis_payload.get("company_matches", [])
            if isinstance(m, dict) and m.get("company")
        ]
        if scan
        else None
    )

    questions, ai_mode = generate_resume_tailored_interview_questions(
        resume_text=resume_text,
        target_role=payload.role.strip(),
        detected_skills=detected_skills,
        missing_gaps=missing_gaps,
        detected_projects=detected_projects,
        matched_companies=matched_companies,
    )

    personalized_label = scan.filename if scan else f"{payload.role.strip()} Profile"
    return InterviewQuestionSet(
        role=payload.role.strip(),
        source_scan_id=scan.id if scan else None,
        personalized_for=personalized_label,
        ai_mode=ai_mode,
        questions=questions,
    )


@router.post("/evaluate-answer", response_model=InterviewAnswerEvaluation)
def evaluate_interview_answer(
    payload: InterviewEvaluateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewAnswerEvaluation:
    """Evaluate a candidate's spoken/typed transcript and persist to MockInterviewSession."""
    eval_dict, ai_mode = evaluate_interview_answer_ai(
        role=payload.role.strip(),
        question=payload.question.strip(),
        transcript=payload.transcript.strip(),
        expected_keywords=payload.expected_keywords,
    )

    overall_q_score = int(
        round((eval_dict["technical_accuracy"] * 0.65) + (eval_dict["communication_clarity"] * 0.35))
    )

    session: MockInterviewSession | None = None
    if payload.session_id is not None:
        session = (
            db.query(MockInterviewSession)
            .filter(
                MockInterviewSession.id == payload.session_id,
                MockInterviewSession.user_id == current_user.id,
            )
            .first()
        )
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Mock interview session not found.",
            )

    q_entry = {
        "question_id": payload.question_id,
        "category": payload.category,
        "question": payload.question,
    }
    t_entry = {
        "question_id": payload.question_id,
        "transcript": payload.transcript.strip(),
    }
    fb_entry = {
        "question_id": payload.question_id,
        "category": payload.category,
        "question": payload.question,
        "transcript": payload.transcript.strip(),
        "technical_accuracy": eval_dict["technical_accuracy"],
        "communication_clarity": eval_dict["communication_clarity"],
        "keyword_match_pct": eval_dict["keyword_match_pct"],
        "overall_question_score": overall_q_score,
        "matched_keywords": eval_dict["matched_keywords"],
        "missing_core_keywords": eval_dict["missing_core_keywords"],
        "feedback_summary": eval_dict["feedback_summary"],
        "suggested_ideal_answer": eval_dict["suggested_ideal_answer"],
        "ai_mode": ai_mode,
    }

    if session is None:
        session = MockInterviewSession(
            user_id=current_user.id,
            role=payload.role.strip(),
            questions_asked=[q_entry],
            candidate_transcripts=[t_entry],
            ai_feedback=[fb_entry],
            overall_score=overall_q_score,
            communication_score=eval_dict["communication_clarity"],
        )
        db.add(session)
    else:
        q_list = [q for q in (session.questions_asked or []) if q.get("question_id") != payload.question_id]
        t_list = [t for t in (session.candidate_transcripts or []) if t.get("question_id") != payload.question_id]
        fb_list = [f for f in (session.ai_feedback or []) if f.get("question_id") != payload.question_id]

        q_list.append(q_entry)
        t_list.append(t_entry)
        fb_list.append(fb_entry)

        session.questions_asked = q_list
        session.candidate_transcripts = t_list
        session.ai_feedback = fb_list
        session.overall_score = int(
            round(sum(item["overall_question_score"] for item in fb_list) / len(fb_list))
        )
        session.communication_score = int(
            round(sum(item["communication_clarity"] for item in fb_list) / len(fb_list))
        )

    db.commit()
    db.refresh(session)

    return InterviewAnswerEvaluation(
        session_id=session.id,
        question_id=payload.question_id,
        category=payload.category,
        question=payload.question,
        transcript=payload.transcript.strip(),
        technical_accuracy=eval_dict["technical_accuracy"],
        communication_clarity=eval_dict["communication_clarity"],
        keyword_match_pct=eval_dict["keyword_match_pct"],
        overall_question_score=overall_q_score,
        matched_keywords=eval_dict["matched_keywords"],
        missing_core_keywords=eval_dict["missing_core_keywords"],
        feedback_summary=eval_dict["feedback_summary"],
        suggested_ideal_answer=eval_dict["suggested_ideal_answer"],
        ai_mode=ai_mode,
    )


@router.get("/interview-history", response_model=list[MockInterviewSessionOut])
def list_interview_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MockInterviewSessionOut]:
    """Return past mock interview sessions for the authenticated user."""
    sessions = (
        db.query(MockInterviewSession)
        .filter(MockInterviewSession.user_id == current_user.id)
        .order_by(MockInterviewSession.created_at.desc(), MockInterviewSession.id.desc())
        .all()
    )
    return [MockInterviewSessionOut.model_validate(s) for s in sessions]
