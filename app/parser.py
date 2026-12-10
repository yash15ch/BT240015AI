"""Safe PDF and DOCX resume text extraction utilities."""

import io
import re
from pathlib import Path

from docx import Document
from pypdf import PdfReader

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
SUPPORTED_EXTENSIONS = {".pdf", ".docx"}


class ResumeParseError(ValueError):
    """Raised when an uploaded resume cannot be validated or parsed."""


def _normalize_text(raw_text: str) -> str:
    """Clean control characters while preserving logical line breaks for bullet parsing."""
    cleaned = raw_text.replace("\x00", " ").replace("\r\n", "\n").replace("\r", "\n")
    lines = []
    for line in cleaned.split("\n"):
        collapsed = re.sub(r"[ \t]+", " ", line).strip()
        if collapsed:
            lines.append(collapsed)
    return "\n".join(lines)


def extract_text_from_pdf(content: bytes) -> str:
    """Extract text safely across all pages of a PDF byte buffer."""
    try:
        reader = PdfReader(io.BytesIO(content))
    except Exception as exc:
        raise ResumeParseError(f"Unable to open PDF file: {exc}") from exc

    if getattr(reader, "is_encrypted", False):
        try:
            decrypt_status = reader.decrypt("")
            if decrypt_status == 0:
                raise ResumeParseError("PDF is password-protected and cannot be parsed.")
        except ResumeParseError:
            raise
        except Exception as exc:
            raise ResumeParseError("PDF is encrypted and could not be decrypted.") from exc

    page_chunks: list[str] = []
    for page_index, page in enumerate(reader.pages):
        try:
            page_text = page.extract_text() or ""
            if page_text.strip():
                page_chunks.append(page_text)
        except Exception:
            # Skip malformed page streams without crashing the whole multi-page document
            page_chunks.append(f"[Page {page_index + 1} unreadable]")

    normalized = _normalize_text("\n".join(page_chunks))
    if not normalized or len(normalized) < 20:
        raise ResumeParseError(
            "Could not extract readable text from PDF. If it is a scanned image PDF, export a text-based PDF or DOCX."
        )
    return normalized


def extract_text_from_docx(content: bytes) -> str:
    """Extract text from DOCX paragraphs and tables without losing multi-section content."""
    try:
        doc = Document(io.BytesIO(content))
    except Exception as exc:
        raise ResumeParseError(f"Unable to open DOCX file: {exc}") from exc

    chunks: list[str] = []
    for paragraph in doc.paragraphs:
        if paragraph.text and paragraph.text.strip():
            chunks.append(paragraph.text.strip())

    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text and cell.text.strip()]
            if row_cells:
                # Deduplicate merged cells repeating adjacent text
                deduped = list(dict.fromkeys(row_cells))
                chunks.append(" | ".join(deduped))

    normalized = _normalize_text("\n".join(chunks))
    if not normalized or len(normalized) < 20:
        raise ResumeParseError("The uploaded DOCX file appears to contain no readable resume text.")
    return normalized


def extract_resume_text(filename: str, content: bytes) -> str:
    """Validate extension/size and route extraction to PDF or DOCX parser."""
    if not filename:
        raise ResumeParseError("Filename is required.")
    if not content:
        raise ResumeParseError("Uploaded file is empty.")
    if len(content) > MAX_FILE_SIZE_BYTES:
        raise ResumeParseError("Uploaded file exceeds the 10 MB maximum size limit.")

    extension = Path(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        raise ResumeParseError("Unsupported file format. Please upload a .pdf or .docx resume.")

    if extension == ".pdf":
        return extract_text_from_pdf(content)
    return extract_text_from_docx(content)
