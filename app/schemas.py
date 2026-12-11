"""Pydantic schemas for authentication, AI analysis payloads, and resume history."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Authentication Schemas ---


class UserCreate(BaseModel):
    """Payload for registering a new user account."""

    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    """Payload for user login via email and password."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserOut(BaseModel):
    """Public user representation without sensitive fields."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str
    created_at: datetime


class TokenResponse(BaseModel):
    """JWT bearer token response paired with user profile."""

    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- AI Analysis Schemas ---


class SkillMatrix(BaseModel):
    """Detected resume skills versus missing critical role requirements."""

    detected_skills: List[str]
    missing_gaps: List[str]


class CompanyMatch(BaseModel):
    """Hiring probability and gap intelligence for a target company archetype."""

    company: str
    archetype: str
    industry: str
    match_score: int = Field(..., ge=0, le=100)
    why_you_fit: List[str]
    critical_gaps: List[str]
    direct_apply_url: str
    linkedin_alumni_url: str


class RoadmapTopic(BaseModel):
    """Single preparation milestone inside the placement mastery roadmap."""

    topic: str
    priority: str
    details: str
    practice_targets: List[str]


class PlacementRoadmap(BaseModel):
    """Three-pillar preparation syllabus tailored to the target role."""

    dsa_must_dos: List[RoadmapTopic]
    core_cs_subjects: List[RoadmapTopic]
    system_design_essentials: List[RoadmapTopic]


class ColdOutreachEmail(BaseModel):
    """Targeted ~120-word referral pitch personalized to projects and company."""

    target_company: str
    subject: str
    body: str
    word_count: int


class XYZBullet(BaseModel):
    """Resume bullet optimization following the Google XYZ formula."""

    original_line: str
    weakness_reason: str
    rewritten_xyz: str
    impact_tags: List[str]


class InterviewQuestion(BaseModel):
    """Company-specific technical mock interview question with hint."""

    company: str
    category: str
    difficulty: str
    question: str
    conceptual_hint: str


class AnalysisResult(BaseModel):
    """Complete structured intelligence payload returned by the AI engine."""

    ats_score: int = Field(..., ge=0, le=100)
    score_summary: str
    candidate_summary: str
    detected_projects: List[str]
    skill_matrix: SkillMatrix
    company_matches: List[CompanyMatch]
    placement_roadmap: PlacementRoadmap
    cold_outreach_emails: List[ColdOutreachEmail]
    xyz_optimizations: List[XYZBullet]
    mock_interviews: List[InterviewQuestion]
    ai_mode: str


# --- Resume Scan Persistence Schemas ---


class ResumeScanSummary(BaseModel):
    """Lightweight scan metadata for sidebar/history list views."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    target_role: str
    ats_score: int
    ai_mode: str
    created_at: datetime


class ResumeScanDetail(ResumeScanSummary):
    """Full scan record including extracted text preview and full analysis."""

    extracted_text_preview: str
    analysis: AnalysisResult


class DeleteScanResponse(BaseModel):
    """Confirmation payload after deleting a scan."""

    deleted: bool
    scan_id: int
    detail: Optional[str] = "Scan deleted successfully"


# --- Proctored Assessment & Mock Interview Schemas ---


class ProctoringLog(BaseModel):
    """Browser proctoring event captured during an active assessment."""

    event_type: str
    timestamp: str
    details: str = ""


class AptitudeQuestionOut(BaseModel):
    """Single MCQ delivered to the assessment frontend (answer key omitted)."""

    id: str
    section: str
    difficulty: str
    prompt: str
    options: List[str]


class AptitudeQuestionSet(BaseModel):
    """Timed Round-1 online assessment payload."""

    exam_id: Optional[str] = None
    role: str
    duration_seconds: int
    company_style: str
    ai_mode: str = "deterministic-fallback"
    questions: List[AptitudeQuestionOut]


class AptitudeAnswerItem(BaseModel):
    """Candidate's selected option for one MCQ."""

    question_id: str
    selected_index: Optional[int] = None


class AptitudeSubmissionRequest(BaseModel):
    """Payload submitted when finishing or auto-submitting the 20-question aptitude test."""

    exam_id: Optional[str] = None
    role: str = Field(..., min_length=2, max_length=120)
    answers: List[AptitudeAnswerItem]
    tab_violations: int = Field(default=0, ge=0)
    time_taken_seconds: int = Field(default=0, ge=0)
    proctoring_logs: List[ProctoringLog] = Field(default_factory=list)


class SectionBreakdownItem(BaseModel):
    """Section-level accuracy metrics for an aptitude submission."""

    section: str
    correct: int
    total: int
    accuracy: int


class AptitudeTestResultOut(BaseModel):
    """Evaluated and persisted proctored aptitude test scorecard."""

    id: int
    target_role: str
    score: int
    correct_count: int
    total_questions: int
    tab_violations: int
    proctoring_status: str
    section_breakdown: List[SectionBreakdownItem]
    proctoring_logs: List[ProctoringLog] = Field(default_factory=list)
    created_at: datetime


class InterviewQuestionPrompt(BaseModel):
    """Deep resume-tailored mock interview prompt."""

    id: str
    phase: str
    company: str
    category: str
    question: str
    context_hint: str
    expected_keywords: List[str]


class InterviewQuestionsRequest(BaseModel):
    """Request payload to generate 10 resume-specific interview questions."""

    role: str = Field(default="Python Backend Developer", min_length=2, max_length=120)
    scan_id: Optional[int] = None
    resume_text: Optional[str] = None


class InterviewQuestionSet(BaseModel):
    """10-question deep resume-tailored interview sequence."""

    role: str
    source_scan_id: Optional[int] = None
    personalized_for: str
    ai_mode: str = "deterministic-fallback"
    questions: List[InterviewQuestionPrompt]


class InterviewEvaluateRequest(BaseModel):
    """Candidate spoken/typed transcript submitted for LLM/rubric evaluation."""

    role: str = Field(..., min_length=2, max_length=120)
    question_id: str
    category: str = "Technical Deep-Dive"
    question: str
    transcript: str = Field(..., min_length=1)
    expected_keywords: List[str] = Field(default_factory=list)
    session_id: Optional[int] = None


class InterviewAnswerEvaluation(BaseModel):
    """Structured AI evaluation for a single mock interview answer."""

    session_id: int
    question_id: str
    category: str
    question: str
    transcript: str
    technical_accuracy: int = Field(..., ge=0, le=100)
    communication_clarity: int = Field(..., ge=0, le=100)
    keyword_match_pct: int = Field(..., ge=0, le=100)
    overall_question_score: int = Field(..., ge=0, le=100)
    matched_keywords: List[str]
    missing_core_keywords: List[str]
    feedback_summary: str
    suggested_ideal_answer: str
    ai_mode: str


class MockInterviewSessionOut(BaseModel):
    """Persisted mock interview session summary and per-question evaluations."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    overall_score: int
    communication_score: int
    questions_asked: List[dict]
    candidate_transcripts: List[dict]
    ai_feedback: List[dict]
    created_at: datetime


# --- AI Career Guidance, Skill Development System & Career CoPilot Schemas ---


class CompanyRequirementPlan(BaseModel):
    """Domain-specific company hiring expectations and targeted preparation actions."""

    company: str
    archetype: str
    key_requirements: List[str]
    gap_actions: List[str]


class ResumeAdditionItem(BaseModel):
    """Concrete missing skill, project, or metric recommendation to add to the resume."""

    section: str
    priority: str
    recommendation: str
    example_addition: str


class WeeklyActionStep(BaseModel):
    """One week of the 4-week domain & company-aligned study roadmap."""

    week: str
    focus: str
    deliverables: List[str]


class CareerGuidanceRequest(BaseModel):
    """Request to generate a company-aligned career & resume upgrade plan."""

    role: str = Field(default="Python Backend Developer", min_length=2, max_length=120)
    scan_id: Optional[int] = None


class CareerGuidanceResponse(BaseModel):
    """Complete personalized AI Career Guidance & Resume Upgrade Plan."""

    target_role: str
    source_scan_id: Optional[int] = None
    ai_mode: str
    readiness_summary: str
    company_plans: List[CompanyRequirementPlan]
    resume_additions: List[ResumeAdditionItem]
    weekly_plan: List[WeeklyActionStep]


class SkillProgressOut(BaseModel):
    """Tracked skill-building item inside the Skill Development System."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    skill_name: str
    target_role: str
    priority: str
    target_companies: List[str]
    practice_task: str
    resource_url: str
    status: str
    updated_at: datetime


class SkillStatusUpdateRequest(BaseModel):
    """Update status for a tracked skill development item."""

    status: str = Field(..., pattern="^(not_started|in_progress|mastered)$")


class CopilotChatRequest(BaseModel):
    """User message sent to the context-aware AI Career CoPilot."""

    role: str = Field(default="Python Backend Developer", min_length=2, max_length=120)
    message: str = Field(..., min_length=2, max_length=2000)
    scan_id: Optional[int] = None


class CopilotMessageOut(BaseModel):
    """Single persisted CoPilot message turn."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    sender_role: str
    target_role: str
    content: str
    ai_mode: str
    created_at: datetime


class CopilotChatResponse(BaseModel):
    """Response pairing saved user message and AI Career CoPilot reply."""

    user_message: CopilotMessageOut
    assistant_message: CopilotMessageOut
    context_used: List[str]


class TopicGuideRequest(BaseModel):
    """Request for an interactive API-generated topic/skill study output."""

    topic: str = Field(..., min_length=1, max_length=300)
    category: str = Field(default="skill", max_length=60)
    role: str = Field(default="Python Backend Developer", min_length=2, max_length=120)
    context: Optional[str] = Field(default=None, max_length=600)
    scan_id: Optional[int] = None


class TopicGuideQA(BaseModel):
    """Sample interview question and concise model answer for a studied topic."""

    question: str
    answer: str


class TopicGuideResponse(BaseModel):
    """Complete API-generated learning output so users never hit broken external links."""

    topic: str
    category: str
    target_role: str
    ai_mode: str
    summary: str
    why_it_matters: str
    key_concepts: List[str]
    code_or_example: str
    practice_task: str
    sample_interview_qa: TopicGuideQA
    official_doc_url: Optional[str] = None
