"""Automated Pytest suite for health, authentication, file parsing, and resume analysis."""

import io
import os
from collections.abc import Generator

import pytest
from docx import Document
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

os.environ.setdefault("AI_PROVIDER", "deterministic")

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.parser import ResumeParseError, extract_resume_text  # noqa: E402


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient backed by an isolated in-memory SQLite DB."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def _create_sample_docx_bytes() -> bytes:
    """Generate a realistic multi-section DOCX resume in memory."""
    doc = Document()
    doc.add_heading("Aarav Sharma", level=1)
    doc.add_paragraph("Python Backend Developer | Bengaluru | github.com/aarav")
    doc.add_heading("Skills", level=2)
    doc.add_paragraph("Python, FastAPI, PostgreSQL, Redis, Docker, SQLAlchemy, REST APIs, Git, Pytest")
    doc.add_heading("Projects", level=2)
    doc.add_paragraph("Realtime Order Ledger API - Built backend services with FastAPI and Redis")
    doc.add_paragraph("Worked on database queries and reduced response latency by 35%")
    buffer = io.BytesIO()
    doc.save(buffer)
    return buffer.getvalue()


def _create_sample_pdf_bytes() -> bytes:
    """Build a minimal valid single-page PDF containing readable resume text."""
    text = (
        "Priya Nair - Full Stack Engineer | Skills: React TypeScript Node.js PostgreSQL Docker Git | "
        "Projects: SaaS Analytics Dashboard built with React and REST APIs"
    )
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream = f"BT /F1 11 Tf 50 740 Td ({escaped}) Tj ET".encode("latin-1")

    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        f"<< /Length {len(stream)} >>\nstream\n".encode("latin-1") + stream + b"\nendstream",
    ]
    parts = [b"%PDF-1.4\n"]
    offsets = [0]
    pos = len(parts[0])
    for idx, obj in enumerate(objects, start=1):
        entry = f"{idx} 0 obj\n".encode("latin-1") + obj + b"\nendobj\n"
        offsets.append(pos)
        parts.append(entry)
        pos += len(entry)
    xref_pos = pos
    xref = [f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("latin-1")]
    for off in offsets[1:]:
        xref.append(f"{off:010d} 00000 n \n".encode("latin-1"))
    trailer = f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("latin-1")
    return b"".join(parts + xref + [trailer])


def _register_and_get_headers(client: TestClient, email: str, name: str = "Test Candidate") -> dict[str, str]:
    resp = client.post(
        "/api/auth/register",
        json={"email": email, "full_name": name, "password": "strongpassword123"},
    )
    assert resp.status_code == 201
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_check(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert "ai_engine" in body


def test_auth_register_login_and_guard(client: TestClient) -> None:
    # Guarded route rejects unauthenticated access
    assert client.get("/api/resume/history").status_code == 401

    reg = client.post(
        "/api/auth/register",
        json={
            "email": "candidate@example.com",
            "full_name": "Candidate One",
            "password": "password123",
        },
    )
    assert reg.status_code == 201
    reg_body = reg.json()
    assert "access_token" in reg_body
    assert reg_body["user"]["email"] == "candidate@example.com"

    # Duplicate email returns 409
    dup = client.post(
        "/api/auth/register",
        json={
            "email": "candidate@example.com",
            "full_name": "Candidate One",
            "password": "password123",
        },
    )
    assert dup.status_code == 409

    # Wrong password fails
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "candidate@example.com", "password": "wrongpassword"},
    )
    assert bad_login.status_code == 401

    # Valid login returns JWT usable on /api/auth/me
    good_login = client.post(
        "/api/auth/login",
        json={"email": "candidate@example.com", "password": "password123"},
    )
    assert good_login.status_code == 200
    token = good_login.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["full_name"] == "Candidate One"


def test_docx_and_pdf_parsers() -> None:
    docx_text = extract_resume_text("resume.docx", _create_sample_docx_bytes())
    assert "FastAPI" in docx_text
    assert "PostgreSQL" in docx_text

    pdf_text = extract_resume_text("resume.pdf", _create_sample_pdf_bytes())
    assert "Full Stack Engineer" in pdf_text
    assert "TypeScript" in pdf_text

    with pytest.raises(ResumeParseError):
        extract_resume_text("resume.txt", b"Plain text is unsupported")

    with pytest.raises(ResumeParseError):
        extract_resume_text("empty.pdf", b"")


def test_resume_analyze_history_export_and_isolation(client: TestClient) -> None:
    user_a_headers = _register_and_get_headers(client, "usera@example.com", "User A")
    user_b_headers = _register_and_get_headers(client, "userb@example.com", "User B")

    docx_bytes = _create_sample_docx_bytes()
    analyze_resp = client.post(
        "/api/resume/analyze",
        headers=user_a_headers,
        data={"target_role": "Python Backend Developer"},
        files={
            "file": (
                "aarav_resume.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert analyze_resp.status_code == 201
    detail = analyze_resp.json()
    scan_id = detail["id"]

    assert 0 <= detail["ats_score"] <= 100
    assert "Python" in detail["analysis"]["skill_matrix"]["detected_skills"]
    assert len(detail["analysis"]["company_matches"]) >= 4
    official_urls = {m["company"]: m["direct_apply_url"] for m in detail["analysis"]["company_matches"]}
    assert official_urls["Razorpay"] == "https://razorpay.com/jobs/"
    assert official_urls["Swiggy"] == "https://careers.swiggy.com/"
    assert official_urls["Postman"] == "https://www.postman.com/company/careers/"
    assert official_urls["TCS Digital"] == "https://www.tcs.com/careers"
    assert len(detail["analysis"]["xyz_optimizations"]) >= 1
    assert len(detail["analysis"]["cold_outreach_emails"]) >= 1
    assert len(detail["analysis"]["mock_interviews"]) >= 1

    # History lists User A's scan
    hist_a = client.get("/api/resume/history", headers=user_a_headers)
    assert hist_a.status_code == 200
    assert len(hist_a.json()) == 1
    assert hist_a.json()[0]["id"] == scan_id

    # User B cannot see or delete User A's scan
    assert client.get(f"/api/resume/history/{scan_id}", headers=user_b_headers).status_code == 404
    assert client.delete(f"/api/resume/history/{scan_id}", headers=user_b_headers).status_code == 404

    # PDF dossier export returns valid PDF binary
    export_resp = client.get(f"/api/resume/history/{scan_id}/export", headers=user_a_headers)
    assert export_resp.status_code == 200
    assert export_resp.headers["content-type"] == "application/pdf"
    assert export_resp.content.startswith(b"%PDF-1.4")

    # User A can delete their scan
    del_resp = client.delete(f"/api/resume/history/{scan_id}", headers=user_a_headers)
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True
    assert client.get("/api/resume/history", headers=user_a_headers).json() == []


def test_proctored_assessment_and_interview_flow(client: TestClient) -> None:
    headers = _register_and_get_headers(client, "proctor@example.com", "Proctor Candidate")

    # Upload a resume first so interview generator tailors questions to real resume projects/skills
    docx_bytes = _create_sample_docx_bytes()
    scan_resp = client.post(
        "/api/resume/analyze",
        headers=headers,
        data={"target_role": "Python Backend Developer"},
        files={
            "file": (
                "aarav_resume.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert scan_resp.status_code == 201
    scan_id = scan_resp.json()["id"]

    # 1. Fetch 20-question 4-section Round-1 aptitude questions
    q_resp = client.get("/api/assessment/aptitude-questions", params={"role": "Python Backend Developer"}, headers=headers)
    assert q_resp.status_code == 200
    q_data = q_resp.json()
    assert q_data["exam_id"]
    assert q_data["duration_seconds"] == 1200
    assert len(q_data["questions"]) == 20
    sections = {q["section"] for q in q_data["questions"]}
    assert len(sections) == 4
    assert "correct_index" not in q_data["questions"][0]

    # 2. Submit answers with 1 tab-switch violation logged
    answers = [
        {"question_id": q["id"], "selected_index": 1}
        for q in q_data["questions"]
    ]
    sub_resp = client.post(
        "/api/assessment/aptitude-submit",
        headers=headers,
        json={
            "exam_id": q_data["exam_id"],
            "role": "Python Backend Developer",
            "answers": answers,
            "tab_violations": 1,
            "time_taken_seconds": 320,
            "proctoring_logs": [
                {
                    "event_type": "tab_switch",
                    "timestamp": "2026-12-05T14:30:00Z",
                    "details": "Visibility changed to hidden [1/3]",
                }
            ],
        },
    )
    assert sub_resp.status_code == 201
    sub_data = sub_resp.json()
    assert 0 <= sub_data["score"] <= 100
    assert sub_data["total_questions"] == 20
    assert sub_data["tab_violations"] == 1
    assert "Minor" in sub_data["proctoring_status"]
    assert len(sub_data["section_breakdown"]) == 4

    # History returns saved assessment
    hist_resp = client.get("/api/assessment/aptitude-history", headers=headers)
    assert hist_resp.status_code == 200
    assert len(hist_resp.json()) == 1

    # 3. Generate 10 deep resume-tailored interview questions
    iq_resp = client.post(
        "/api/assessment/interview-questions",
        headers=headers,
        json={"role": "Python Backend Developer", "scan_id": scan_id},
    )
    assert iq_resp.status_code == 200
    iq_data = iq_resp.json()
    questions = iq_data["questions"]
    assert len(questions) == 10
    assert questions[0]["phase"] == "Resume Projects Deep-Dive"
    assert "Order Ledger" in questions[0]["question"] or "FastAPI" in questions[0]["question"]

    # 4. Evaluate spoken transcripts into one MockInterviewSession
    eval1 = client.post(
        "/api/assessment/evaluate-answer",
        headers=headers,
        json={
            "role": "Python Backend Developer",
            "question_id": questions[0]["id"],
            "category": questions[0]["category"],
            "question": questions[0]["question"],
            "expected_keywords": questions[0]["expected_keywords"],
            "transcript": (
                "First, the hardest trade-off in our architecture was reducing latency by introducing "
                "a database index and Redis cache, validated via load benchmark tests."
            ),
        },
    )
    assert eval1.status_code == 200
    e1 = eval1.json()
    session_id = e1["session_id"]
    assert e1["technical_accuracy"] >= 50
    assert e1["keyword_match_pct"] >= 50

    eval2 = client.post(
        "/api/assessment/evaluate-answer",
        headers=headers,
        json={
            "role": "Python Backend Developer",
            "question_id": questions[2]["id"],
            "category": questions[2]["category"],
            "question": questions[2]["question"],
            "expected_keywords": questions[2]["expected_keywords"],
            "session_id": session_id,
            "transcript": "Asyncio uses an event loop and coroutines, whereas blocking I/O stalls the worker.",
        },
    )
    assert eval2.status_code == 200
    assert eval2.json()["session_id"] == session_id

    int_hist = client.get("/api/assessment/interview-history", headers=headers)
    assert int_hist.status_code == 200
    assert len(int_hist.json()) == 1
    assert len(int_hist.json()[0]["ai_feedback"]) == 2


def test_career_guidance_skills_and_copilot_flow(client: TestClient) -> None:
    headers = _register_and_get_headers(client, "copilot@example.com", "CoPilot Candidate")

    # Upload resume so guidance and copilot have full context
    scan_resp = client.post(
        "/api/resume/analyze",
        headers=headers,
        data={"target_role": "Python Backend Developer"},
        files={
            "file": (
                "candidate_resume.docx",
                _create_sample_docx_bytes(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert scan_resp.status_code == 201
    scan_id = scan_resp.json()["id"]

    # 1. Career Guidance & "What to Add in Resume" plan
    guide_resp = client.post(
        "/api/copilot/guidance",
        headers=headers,
        json={"role": "Python Backend Developer", "scan_id": scan_id},
    )
    assert guide_resp.status_code == 200
    guide = guide_resp.json()
    assert len(guide["company_plans"]) >= 4
    assert len(guide["resume_additions"]) >= 3
    assert len(guide["weekly_plan"]) == 4

    # 2. Skill Development System seeded & status updatable
    skills_resp = client.get(
        "/api/copilot/skills",
        params={"role": "Python Backend Developer"},
        headers=headers,
    )
    assert skills_resp.status_code == 200
    skills = skills_resp.json()
    assert len(skills) >= 3
    first_skill_id = skills[0]["id"]

    upd_resp = client.put(
        f"/api/copilot/skills/{first_skill_id}",
        headers=headers,
        json={"status": "mastered"},
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["status"] == "mastered"

    # 3. Context-aware Career CoPilot chat + persistence + clear
    chat_resp = client.post(
        "/api/copilot/chat",
        headers=headers,
        json={
            "role": "Python Backend Developer",
            "message": "What should I add to my resume for Razorpay?",
            "scan_id": scan_id,
        },
    )
    assert chat_resp.status_code == 200
    chat_data = chat_resp.json()
    assert chat_data["assistant_message"]["sender_role"] == "assistant"
    assert len(chat_data["context_used"]) >= 2

    hist_resp = client.get("/api/copilot/history", headers=headers)
    assert hist_resp.status_code == 200
    assert len(hist_resp.json()) == 2

    del_resp = client.delete("/api/copilot/history", headers=headers)
    assert del_resp.status_code == 200
    assert client.get("/api/copilot/history", headers=headers).json() == []

    # 4. API-powered study output for Career Plan / Skill Tracker / Roadmap links
    learn_resp = client.post(
        "/api/copilot/learn-resource",
        headers=headers,
        json={
            "topic": "Redis",
            "category": "skill",
            "role": "Python Backend Developer",
            "context": "Razorpay requirement",
            "scan_id": scan_id,
        },
    )
    assert learn_resp.status_code == 200
    learn_data = learn_resp.json()
    assert learn_data["topic"] == "Redis"
    assert len(learn_data["key_concepts"]) >= 3
    assert learn_data["code_or_example"]
    assert learn_data["sample_interview_qa"]["question"]
