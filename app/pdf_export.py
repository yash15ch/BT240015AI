"""Zero-dependency pure-Python PDF dossier generator for CareerCoPilot exports."""

import textwrap
from typing import Iterable

from app.schemas import ResumeScanDetail


def _sanitize_ascii(text: str) -> str:
    """Normalize Unicode punctuation into Latin-1/ASCII safe text for Helvetica PDF streams."""
    replacements = {
        "\u2014": "-",
        "\u2013": "-",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2022": "*",
        "\u2192": "->",
        "\u00a0": " ",
    }
    for src, dst in replacements.items():
        text = text.replace(src, dst)
    return text.encode("latin-1", "replace").decode("latin-1")


def _escape_pdf_str(text: str) -> str:
    """Escape characters special to PDF literal strings."""
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _wrap_lines(lines: Iterable[tuple[str, bool]], width: int = 86) -> list[tuple[str, bool]]:
    """Wrap (text, is_heading) tuples to fit standard Letter/A4 margins."""
    wrapped: list[tuple[str, bool]] = []
    for raw_text, is_heading in lines:
        clean = _sanitize_ascii(raw_text).strip()
        if not clean:
            wrapped.append(("", False))
            continue
        wrap_width = 74 if is_heading else width
        for part in textwrap.wrap(clean, width=wrap_width, break_long_words=True):
            wrapped.append((part, is_heading))
    return wrapped


def build_placement_dossier_pdf(scan: ResumeScanDetail) -> bytes:
    """Render a multi-page placement dossier PDF from a ResumeScanDetail payload."""
    analysis = scan.analysis
    lines: list[tuple[str, bool]] = [
        ("CAREERCOPILOT - PLACEMENT INTELLIGENCE DOSSIER", True),
        (f"Candidate File: {scan.filename} | Target Role: {scan.target_role}", False),
        (f"ATS Score: {analysis.ats_score}% | Engine: {analysis.ai_mode}", False),
        (f"Generated: {scan.created_at.strftime('%Y-%m-%d %H:%M UTC')}", False),
        ("", False),
        ("1. EXECUTIVE SUMMARY", True),
        (analysis.score_summary, False),
        (analysis.candidate_summary, False),
        ("", False),
        ("2. SKILL MATRIX", True),
        (f"Detected Skills: {', '.join(analysis.skill_matrix.detected_skills) or 'None detected'}", False),
        (f"Critical Missing Gaps: {', '.join(analysis.skill_matrix.missing_gaps) or 'None'}", False),
        ("", False),
        ("3. COMPANY FIT & HIRING PROBABILITY", True),
    ]

    for company in analysis.company_matches:
        lines.append((f"{company.company} ({company.archetype} - {company.industry}) : {company.match_score}% Match", True))
        lines.append((f"  Why You Fit: {'; '.join(company.why_you_fit)}", False))
        lines.append((f"  Critical Gaps: {'; '.join(company.critical_gaps)}", False))

    lines.append(("", False))
    lines.append(("4. PLACEMENT MASTERY ROADMAP", True))
    lines.append(("DSA Must-Dos:", True))
    for item in analysis.placement_roadmap.dsa_must_dos:
        lines.append((f"  * [{item.priority}] {item.topic}: {item.details}", False))
    lines.append(("Core CS Subjects:", True))
    for item in analysis.placement_roadmap.core_cs_subjects:
        lines.append((f"  * [{item.priority}] {item.topic}: {item.details}", False))
    lines.append(("System Design Essentials:", True))
    for item in analysis.placement_roadmap.system_design_essentials:
        lines.append((f"  * [{item.priority}] {item.topic}: {item.details}", False))

    lines.append(("", False))
    lines.append(("5. ATS KEYWORD OPTIMIZER (GOOGLE XYZ FORMULA)", True))
    for idx, bullet in enumerate(analysis.xyz_optimizations, start=1):
        lines.append((f"  {idx}. Original: {bullet.original_line}", False))
        lines.append((f"     XYZ Rewrite: {bullet.rewritten_xyz}", False))

    lines.append(("", False))
    lines.append(("6. COLD OUTREACH & REFERRAL EMAILS", True))
    for email in analysis.cold_outreach_emails:
        lines.append((f"Target: {email.target_company} | Subject: {email.subject}", True))
        for paragraph in email.body.split("\n"):
            lines.append((paragraph, False))
        lines.append(("", False))

    lines.append(("7. TECHNICAL MOCK INTERVIEW HUB", True))
    for idx, q in enumerate(analysis.mock_interviews, start=1):
        lines.append((f"  Q{idx} [{q.company} - {q.category} | {q.difficulty}]: {q.question}", False))
        lines.append((f"     Hint: {q.conceptual_hint}", False))

    wrapped = _wrap_lines(lines)

    # Paginate lines across Letter pages (612 x 792 pt)
    lines_per_page = 46
    pages: list[list[tuple[str, bool]]] = [
        wrapped[i : i + lines_per_page] for i in range(0, len(wrapped), lines_per_page)
    ] or [[("CareerCoPilot Placement Dossier", True)]]

    # Build PDF objects: 1=Catalog, 2=Pages, 3=Helvetica, 4=Helvetica-Bold, then pairs of (Page, Content)
    objects: list[bytes] = []
    page_obj_ids: list[int] = []

    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    objects.append(b"")  # Placeholder for Pages object
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

    next_id = 5
    for page_lines in pages:
        page_id = next_id
        content_id = next_id + 1
        next_id += 2
        page_obj_ids.append(page_id)

        stream_cmds = ["BT", "/F1 10 Tf", "50 750 Td"]
        for line_text, is_heading in page_lines:
            if is_heading:
                stream_cmds.append("/F2 11 Tf")
            else:
                stream_cmds.append("/F1 9.5 Tf")
            escaped = _escape_pdf_str(line_text)
            stream_cmds.append(f"({escaped}) Tj")
            stream_cmds.append("0 -15 Td")
        stream_cmds.append("ET")
        stream_bytes = "\n".join(stream_cmds).encode("latin-1")

        page_dict = (
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {content_id} 0 R >>"
        ).encode("latin-1")
        content_dict = (
            f"<< /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
            + stream_bytes
            + b"\nendstream"
        )
        objects.append(page_dict)
        objects.append(content_dict)

    kids = " ".join(f"{pid} 0 R" for pid in page_obj_ids)
    objects[1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_obj_ids)} >>".encode("latin-1")

    pdf_parts = [b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"]
    offsets = [0]
    current_offset = len(pdf_parts[0])

    for index, obj in enumerate(objects, start=1):
        entry = f"{index} 0 obj\n".encode("latin-1") + obj + b"\nendobj\n"
        offsets.append(current_offset)
        pdf_parts.append(entry)
        current_offset += len(entry)

    xref_offset = current_offset
    xref_lines = [f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("latin-1")]
    for off in offsets[1:]:
        xref_lines.append(f"{off:010d} 00000 n \n".encode("latin-1"))

    trailer = (
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref_offset}\n%%EOF\n"
    ).encode("latin-1")

    return b"".join(pdf_parts + xref_lines + [trailer])
