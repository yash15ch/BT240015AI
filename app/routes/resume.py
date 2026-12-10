"""Protected resume ingestion, AI analysis, scan history, and PDF export endpoints."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.ai_service import analyze_resume
from app.database import get_db
from app.models import ResumeScan, User
from app.parser import ResumeParseError, extract_resume_text
from app.pdf_export import build_placement_dossier_pdf
from app.schemas import AnalysisResult, DeleteScanResponse, ResumeScanDetail, ResumeScanSummary
from app.security import get_current_user

router = APIRouter(prefix="/api/resume", tags=["Resume Intelligence"])


def _to_scan_detail(scan: ResumeScan) -> ResumeScanDetail:
    """Serialize a ResumeScan ORM object into a full ResumeScanDetail schema."""
    preview = scan.extracted_text[:600] + ("..." if len(scan.extracted_text) > 600 else "")
    return ResumeScanDetail(
        id=scan.id,
        filename=scan.filename,
        target_role=scan.target_role,
        ats_score=scan.ats_score,
        ai_mode=scan.ai_mode,
        created_at=scan.created_at,
        extracted_text_preview=preview,
        analysis=AnalysisResult.model_validate(scan.analysis_payload),
    )


def _get_owned_scan(scan_id: int, user_id: int, db: Session) -> ResumeScan:
    """Fetch a scan owned by the authenticated user or raise 404."""
    scan = (
        db.query(ResumeScan)
        .filter(ResumeScan.id == scan_id, ResumeScan.user_id == user_id)
        .first()
    )
    if scan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume scan not found.",
        )
    return scan


@router.post("/analyze", response_model=ResumeScanDetail, status_code=status.HTTP_201_CREATED)
async def analyze_uploaded_resume(
    file: UploadFile = File(...),
    target_role: str = Form(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeScanDetail:
    """Parse an uploaded PDF/DOCX resume, run AI ATS scoring, and persist the scan."""
    clean_role = target_role.strip()
    if len(clean_role) < 2 or len(clean_role) > 120:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Target role must be between 2 and 120 characters.",
        )

    raw_bytes = await file.read()
    filename = file.filename or "resume.pdf"
    try:
        extracted_text = extract_resume_text(filename=filename, content=raw_bytes)
    except ResumeParseError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    analysis = analyze_resume(resume_text=extracted_text, target_role=clean_role)

    scan = ResumeScan(
        user_id=current_user.id,
        filename=filename,
        target_role=clean_role,
        extracted_text=extracted_text,
        ats_score=analysis.ats_score,
        ai_mode=analysis.ai_mode,
        analysis_payload=analysis.model_dump(),
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)

    return _to_scan_detail(scan)


@router.get("/history", response_model=list[ResumeScanSummary])
def list_scan_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ResumeScanSummary]:
    """Return all saved resume scans for the authenticated user, newest first."""
    scans = (
        db.query(ResumeScan)
        .filter(ResumeScan.user_id == current_user.id)
        .order_by(ResumeScan.created_at.desc(), ResumeScan.id.desc())
        .all()
    )
    return [ResumeScanSummary.model_validate(scan) for scan in scans]


@router.get("/history/{scan_id}", response_model=ResumeScanDetail)
def get_scan_detail(
    scan_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeScanDetail:
    """Retrieve a specific historical scan owned by the authenticated user."""
    scan = _get_owned_scan(scan_id=scan_id, user_id=current_user.id, db=db)
    return _to_scan_detail(scan)


@router.delete("/history/{scan_id}", response_model=DeleteScanResponse)
def delete_scan(
    scan_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DeleteScanResponse:
    """Delete a saved resume scan owned by the authenticated user."""
    scan = _get_owned_scan(scan_id=scan_id, user_id=current_user.id, db=db)
    db.delete(scan)
    db.commit()
    return DeleteScanResponse(deleted=True, scan_id=scan_id)


@router.get("/history/{scan_id}/export")
def export_scan_dossier_pdf(
    scan_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Export a formatted Placement Dossier PDF for a saved resume scan."""
    scan = _get_owned_scan(scan_id=scan_id, user_id=current_user.id, db=db)
    detail = _to_scan_detail(scan)
    pdf_bytes = build_placement_dossier_pdf(detail)
    safe_stem = "".join(c if c.isalnum() or c in "-_" else "_" for c in scan.target_role)
    download_name = f"CareerCoPilot_Dossier_{safe_stem}_{scan.id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{download_name}"'},
    )
