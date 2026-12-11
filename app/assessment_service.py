"""20-question 4-section Round-1 Aptitude & Technical Assessment bank and grading engine."""

import logging
import os
import uuid
from typing import Any

from pydantic import BaseModel, Field

from app.ai_service import _gemini_model_candidates, _parse_json_safe
from app.schemas import (
    AptitudeAnswerItem,
    AptitudeQuestionOut,
    AptitudeQuestionSet,
    SectionBreakdownItem,
)

logger = logging.getLogger(__name__)

TEST_DURATION_SECONDS = 1200  # 20 minutes

QUANT_BANK: list[dict[str, Any]] = [
    {
        "id": "q-quant-1",
        "section": "Quantitative Aptitude",
        "difficulty": "Medium",
        "prompt": "A train 180 m long passes a standing pole in 9 seconds. How long will it take to cross a 220 m bridge at the same speed?",
        "options": ["18 seconds", "20 seconds", "22 seconds", "24 seconds"],
        "correct_index": 1,
    },
    {
        "id": "q-quant-2",
        "section": "Quantitative Aptitude",
        "difficulty": "Medium",
        "prompt": "API throughput increases by 25% after caching, then drops by 20% due to payload encryption. What is the net percentage change?",
        "options": ["+5%", "0% (No change)", "-5%", "+2.5%"],
        "correct_index": 1,
    },
    {
        "id": "q-quant-3",
        "section": "Quantitative Aptitude",
        "difficulty": "Hard",
        "prompt": "Two microservices A and B process a batch independently in 12 minutes and 18 minutes. Working concurrently without overhead, how long do they take together?",
        "options": ["7.2 minutes", "6.8 minutes", "8.0 minutes", "7.5 minutes"],
        "correct_index": 0,
    },
    {
        "id": "q-quant-4",
        "section": "Quantitative Aptitude",
        "difficulty": "Medium",
        "prompt": "A cloud server license bought at $400 is sold at a 15% profit. What is the selling price?",
        "options": ["$440", "$450", "$460", "$475"],
        "correct_index": 2,
    },
    {
        "id": "q-quant-5",
        "section": "Quantitative Aptitude",
        "difficulty": "Hard",
        "prompt": "In how many ways can 4 distinct backend tasks be assigned to 4 distinct worker threads (one task per thread)?",
        "options": ["16", "24", "12", "32"],
        "correct_index": 1,
    },
]

LOGIC_BANK: list[dict[str, Any]] = [
    {
        "id": "q-logic-1",
        "section": "Logical & Analytical Reasoning",
        "difficulty": "Medium",
        "prompt": "Find the next number in the latency sequence (in ms): 3, 7, 15, 31, 63, ?",
        "options": ["125", "127", "129", "131"],
        "correct_index": 1,
    },
    {
        "id": "q-logic-2",
        "section": "Logical & Analytical Reasoning",
        "difficulty": "Medium",
        "prompt": "Statements: (1) All REST endpoints are HTTP routes. (2) Some HTTP routes use WebSockets. Conclusions: I. Some REST endpoints use WebSockets. II. All HTTP routes are REST endpoints.",
        "options": [
            "Only Conclusion I follows",
            "Only Conclusion II follows",
            "Both I and II follow",
            "Neither I nor II follows",
        ],
        "correct_index": 3,
    },
    {
        "id": "q-logic-3",
        "section": "Logical & Analytical Reasoning",
        "difficulty": "Easy",
        "prompt": "If 'DOCKER' is encoded as 'EPDLFS', how is 'PYTHON' encoded using the same rule?",
        "options": ["QZUIPO", "QZUIOP", "QZUJPO", "PZUIPO"],
        "correct_index": 0,
    },
    {
        "id": "q-logic-4",
        "section": "Logical & Analytical Reasoning",
        "difficulty": "Hard",
        "prompt": "Five engineers P, Q, R, S, T sit in a row facing North. R is to the immediate right of P and second to the left of T. Q is not at either end. Who sits at the rightmost end?",
        "options": ["S", "T", "R", "P"],
        "correct_index": 1,
    },
    {
        "id": "q-logic-5",
        "section": "Logical & Analytical Reasoning",
        "difficulty": "Medium",
        "prompt": "Pointing to a deployment log, Ravi said, 'The author of this commit is the only son of my father's sister.' How is the author related to Ravi?",
        "options": ["Brother", "Cousin", "Uncle", "Nephew"],
        "correct_index": 1,
    },
]

VERBAL_BANK: list[dict[str, Any]] = [
    {
        "id": "q-verbal-1",
        "section": "Verbal Ability & Technical Comprehension",
        "difficulty": "Easy",
        "prompt": "Choose the grammatically correct sentence for an incident postmortem report:",
        "options": [
            "Neither the cache nodes nor the primary database were responding.",
            "Neither the cache nodes nor the primary database was responding.",
            "Neither the cache nodes or the primary database was responding.",
            "Neither the cache node nor the primary databases was responding.",
        ],
        "correct_index": 1,
    },
    {
        "id": "q-verbal-2",
        "section": "Verbal Ability & Technical Comprehension",
        "difficulty": "Medium",
        "prompt": "In distributed systems documentation, what is the closest synonym for 'idempotent'?",
        "options": [
            "Latency-free execution",
            "Repeatable with the same final outcome",
            "Encrypted end-to-end",
            "Asynchronously queued",
        ],
        "correct_index": 1,
    },
    {
        "id": "q-verbal-3",
        "section": "Verbal Ability & Technical Comprehension",
        "difficulty": "Medium",
        "prompt": "Technical Passage: 'While horizontal sharding improves write throughput, cross-shard joins become expensive because coordinators must scatter-gather across partitions.' Which inference is strictly supported?",
        "options": [
            "Sharding eliminates the need for database indexes.",
            "Cross-shard joins incur additional network coordination cost.",
            "Vertical scaling always outperforms horizontal sharding.",
            "Scatter-gather queries reduce read latency to zero.",
        ],
        "correct_index": 1,
    },
    {
        "id": "q-verbal-4",
        "section": "Verbal Ability & Technical Comprehension",
        "difficulty": "Medium",
        "prompt": "Select the best replacement for the underlined phrase: 'The API gateway mitigated the traffic spike WITH A VIEW TO PREVENT cascading timeouts.'",
        "options": [
            "with a view to preventing",
            "with a view for prevent",
            "for a view to prevent",
            "No correction required",
        ],
        "correct_index": 0,
    },
    {
        "id": "q-verbal-5",
        "section": "Verbal Ability & Technical Comprehension",
        "difficulty": "Medium",
        "prompt": "Technical Passage: 'Canary releases route 5% of live traffic to a new build before full rollout, isolating regressions early.' What is the primary goal of a canary release?",
        "options": [
            "To double total server capacity during peak hours",
            "To limit blast radius by validating new code on a small traffic slice",
            "To bypass automated unit testing",
            "To permanently split databases into two regions",
        ],
        "correct_index": 1,
    },
]

DOMAIN_BANKS: dict[str, list[dict[str, Any]]] = {
    "python": [
        {
            "id": "q-cs-py-1",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "In Python (CPython), why does CPU-bound multithreading fail to scale across multiple CPU cores?",
            "options": [
                "Python threads cannot access heap memory",
                "The Global Interpreter Lock (GIL) allows only one thread to execute Python bytecode at a time",
                "CPython disables OS thread scheduling on Linux and Windows",
                "Threads always share the same call stack frame",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-py-2",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "Which PostgreSQL index structure is used by default for equality and range queries (`=`, `<`, `>`, `BETWEEN`)?",
            "options": ["GIN Index", "BRIN Index", "B-Tree Index", "Hash Index"],
            "correct_index": 2,
        },
        {
            "id": "q-cs-py-3",
            "section": "Core Domain Fundamentals",
            "difficulty": "Hard",
            "prompt": "In FastAPI, what happens if an `async def` route calls a blocking synchronous `time.sleep(5)` or blocking DB driver?",
            "options": [
                "FastAPI automatically moves it to a multiprocessing worker",
                "It blocks the single asyncio event loop, stalling concurrent requests on that worker",
                "Uvicorn spawns a new OS thread per awaited coroutine",
                "Python raises a RuntimeWarning and skips the sleep",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-py-4",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "Which OS condition is NOT one of the four Coffman conditions required for a deadlock?",
            "options": ["Mutual Exclusion", "Hold and Wait", "Preemption Allowed", "Circular Wait"],
            "correct_index": 2,
        },
        {
            "id": "q-cs-py-5",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "Which HTTP status code best indicates a valid client payload that violates a business uniqueness constraint (e.g., duplicate email)?",
            "options": ["400 Bad Request", "401 Unauthorized", "409 Conflict", "502 Bad Gateway"],
            "correct_index": 2,
        },
    ],
    "fullstack": [
        {
            "id": "q-cs-fs-1",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "In JavaScript's browser event loop, which queue executes immediately after the current call stack clears and BEFORE `setTimeout(..., 0)`?",
            "options": [
                "Macrotask queue",
                "Microtask queue (Promise callbacks / queueMicrotask)",
                "requestAnimationFrame queue",
                "WebWorker message queue",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-fs-2",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "Why does a browser send an HTTP `OPTIONS` preflight request before a cross-origin `POST` with an `Authorization` header?",
            "options": [
                "To compress the JSON payload using gzip",
                "To verify CORS permissions (`Access-Control-Allow-Methods` / `Headers`) before sending the actual request",
                "To renew an expired TLS certificate",
                "To bypass browser localStorage quotas",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-fs-3",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "In React, why should list items use a stable unique ID as `key` rather than the array index when items can be reordered?",
            "options": [
                "Array indexes throw a TypeScript compile error",
                "Unstable keys cause React's reconciliation to reuse wrong component state and DOM nodes",
                "Keys encrypt component props in the Virtual DOM",
                "Using IDs disables re-rendering of child components",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-fs-4",
            "section": "Core Domain Fundamentals",
            "difficulty": "Hard",
            "prompt": "Which SQL pagination strategy avoids scanning and discarding N rows on deep pages (`page=5000`)?",
            "options": [
                "OFFSET / LIMIT pagination",
                "Keyset / Cursor-based pagination using an indexed `(created_at, id)` comparison",
                "SELECT * with client-side slicing",
                "CROSS JOIN pagination",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-fs-5",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "At which OSI layer does TCP operate to provide reliable, ordered byte streams?",
            "options": ["Network Layer (Layer 3)", "Transport Layer (Layer 4)", "Session Layer (Layer 5)", "Application Layer (Layer 7)"],
            "correct_index": 1,
        },
    ],
    "datascience": [
        {
            "id": "q-cs-ds-1",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "When evaluating a fraud detection model where only 0.5% of transactions are fraudulent, which metric is most informative over raw Accuracy?",
            "options": [
                "Mean Squared Error (MSE)",
                "Precision-Recall AUC (PR-AUC) and F1 Score",
                "R-squared",
                "Silhouette Score",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-ds-2",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "Why must `StandardScaler` be fit ONLY on the training split before transforming validation/test splits?",
            "options": [
                "Fitting on test data crashes Scikit-learn",
                "Fitting on all data causes data leakage by leaking test mean/variance into training",
                "StandardScaler only supports float16 on test sets",
                "Test splits must remain unnormalized for gradient descent",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-ds-3",
            "section": "Core Domain Fundamentals",
            "difficulty": "Hard",
            "prompt": "In SQL analytics, which clause computes a rolling 7-day average per user without collapsing rows?",
            "options": [
                "GROUP BY user_id HAVING",
                "Window function `AVG(...) OVER (PARTITION BY user_id ORDER BY day ...)`",
                "DISTINCT ON (user_id)",
                "INNER JOIN LATERAL",
            ],
            "correct_index": 1,
        },
        {
            "id": "q-cs-ds-4",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "What is the primary effect of L1 (Lasso) regularization compared to L2 (Ridge) regularization?",
            "options": [
                "L1 drives unimportant feature weights to exact zero, performing sparse feature selection",
                "L1 increases model depth in neural networks",
                "L2 eliminates the need for cross-validation",
                "L1 converts classification tasks into clustering",
            ],
            "correct_index": 0,
        },
        {
            "id": "q-cs-ds-5",
            "section": "Core Domain Fundamentals",
            "difficulty": "Medium",
            "prompt": "Which ACID property guarantees that once a database transaction commits, its changes survive a power failure?",
            "options": ["Atomicity", "Consistency", "Isolation", "Durability"],
            "correct_index": 3,
        },
    ],
}


def _resolve_domain_key(role: str) -> str:
    lower = role.strip().lower()
    if any(k in lower for k in ("data", "ml", "ai", "scientist", "analyst")):
        return "datascience"
    if any(k in lower for k in ("full stack", "fullstack", "frontend", "react", "mern")):
        return "fullstack"
    return "python"


def _all_questions_by_id() -> dict[str, dict[str, Any]]:
    combined = QUANT_BANK + LOGIC_BANK + VERBAL_BANK
    for bank in DOMAIN_BANKS.values():
        combined.extend(bank)
    return {q["id"]: q for q in combined}


class _GeneratedMCQ(BaseModel):
    id: str
    section: str
    difficulty: str
    prompt: str
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)


class _GeneratedExam(BaseModel):
    questions: list[_GeneratedMCQ]


def _try_gemini_aptitude_bank(role: str) -> tuple[list[dict[str, Any]], str] | None:
    """Dynamically generate 20 fresh 4-section placement MCQs via Gemini API."""
    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if provider == "deterministic" or not api_key:
        return None

    prompt = (
        "Generate exactly 20 fresh campus placement Round-1 MCQs (mimicking TCS NQT, Infosys SP, and Tech Startups) "
        f"tailored to the target role '{role}'.\n"
        "Use EXACTLY 5 questions for each of these 4 section names:\n"
        "1. 'Quantitative Aptitude' (time/work, speed/distance, profit/loss, permutations, probability)\n"
        "2. 'Logical & Analytical Reasoning' (sequences, syllogisms, coding-decoding, seating, blood relations)\n"
        "3. 'Verbal Ability & Technical Comprehension' (grammar, technical vocabulary, short passage inference)\n"
        f"4. 'Core Domain Fundamentals' (DBMS, OS, Computer Networks, and {role} technical fundamentals)\n"
        "Each question must have a unique id ('q1'..'q20'), difficulty ('Easy'|'Medium'|'Hard'), exactly 4 options, and correct_index (0..3).\n"
        'Return ONLY JSON: {"questions": [{"id": str, "section": str, "difficulty": str, "prompt": str, "options": [str, str, str, str], "correct_index": int}]}'
    )

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    for model_name in _gemini_model_candidates():
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.35),
            )
            parsed = _GeneratedExam.model_validate(_parse_json_safe(resp.text or "{}"))
            if len(parsed.questions) == 20:
                return [q.model_dump() for q in parsed.questions], f"gemini:{model_name}"
        except Exception as exc:
            logger.warning("Gemini aptitude generation failed on %s: %s", model_name, exc)
    return None


def get_aptitude_question_set(role: str) -> tuple[AptitudeQuestionSet, dict[str, dict[str, Any]]]:
    """Assemble a 20-question timed Round-1 assessment (AI-generated when available) + server answer key."""
    exam_id = str(uuid.uuid4())
    generated = _try_gemini_aptitude_bank(role)
    if generated is not None:
        raw_questions, ai_mode = generated
    else:
        domain_key = _resolve_domain_key(role)
        raw_questions = QUANT_BANK + LOGIC_BANK + VERBAL_BANK + DOMAIN_BANKS[domain_key]
        ai_mode = "deterministic-fallback"

    answer_key = {
        q["id"]: {"section": q["section"], "correct_index": q["correct_index"]}
        for q in raw_questions
    }

    sanitized = [
        AptitudeQuestionOut(
            id=q["id"],
            section=q["section"],
            difficulty=q["difficulty"],
            prompt=q["prompt"],
            options=q["options"],
        )
        for q in raw_questions
    ]
    return (
        AptitudeQuestionSet(
            exam_id=exam_id,
            role=role,
            duration_seconds=TEST_DURATION_SECONDS,
            company_style="TCS NQT / Infosys SP / Product Round-1 Simulator (20 MCQs)",
            ai_mode=ai_mode,
            questions=sanitized,
        ),
        answer_key,
    )


def grade_aptitude_submission(
    role: str,
    answers: list[AptitudeAnswerItem],
    tab_violations: int,
    dynamic_answer_key: dict[str, dict[str, Any]] | None = None,
) -> tuple[int, int, int, str, list[SectionBreakdownItem]]:
    """Grade 20 MCQ answers server-side and compute section accuracy + proctoring verdict."""
    if dynamic_answer_key:
        expected_items = [
            {"id": qid, "section": meta["section"], "correct_index": meta["correct_index"]}
            for qid, meta in dynamic_answer_key.items()
        ]
    else:
        domain_key = _resolve_domain_key(role)
        expected_items = QUANT_BANK + LOGIC_BANK + VERBAL_BANK + DOMAIN_BANKS[domain_key]

    answer_map = {a.question_id: a.selected_index for a in answers}

    section_stats: dict[str, dict[str, int]] = {}
    total_correct = 0

    for q in expected_items:
        sec = q["section"]
        if sec not in section_stats:
            section_stats[sec] = {"correct": 0, "total": 0}
        section_stats[sec]["total"] += 1

        chosen = answer_map.get(q["id"])
        if chosen is not None and chosen == q["correct_index"]:
            total_correct += 1
            section_stats[sec]["correct"] += 1

    total_questions = len(expected_items)
    overall_score = int(round((total_correct / max(total_questions, 1)) * 100))

    breakdown = [
        SectionBreakdownItem(
            section=sec,
            correct=stats["correct"],
            total=stats["total"],
            accuracy=int(round((stats["correct"] / max(stats["total"], 1)) * 100)),
        )
        for sec, stats in section_stats.items()
    ]

    if tab_violations >= 3:
        proctoring_status = "Flagged: High Violation (3+ Tab Switches)"
    elif tab_violations > 0:
        proctoring_status = f"Flagged: Minor ({tab_violations} Tab Switch{'es' if tab_violations > 1 else ''})"
    else:
        proctoring_status = "Verified Clean"

    return overall_score, total_correct, total_questions, proctoring_status, breakdown
