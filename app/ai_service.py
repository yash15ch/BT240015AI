"""AI ATS Resume Analysis Engine with OpenAI/Gemini integration and deterministic fallback."""

import json
import logging
import os
import re
from typing import Any
from urllib.parse import quote_plus

from dotenv import load_dotenv
from pydantic import BaseModel, Field

load_dotenv(override=False)

from app.schemas import (
    AnalysisResult,
    ColdOutreachEmail,
    CompanyMatch,
    CompanyRequirementPlan,
    InterviewQuestion,
    InterviewQuestionPrompt,
    PlacementRoadmap,
    ResumeAdditionItem,
    RoadmapTopic,
    SkillMatrix,
    WeeklyActionStep,
    XYZBullet,
)

logger = logging.getLogger(__name__)

# Canonical skill catalog with regex patterns for accurate extraction
SKILL_CATALOG: dict[str, str] = {
    "Python": r"\bpython\b",
    "FastAPI": r"\bfastapi\b",
    "Django": r"\bdjango\b",
    "Flask": r"\bflask\b",
    "JavaScript": r"\bjavascript\b|\bjs\b",
    "TypeScript": r"\btypescript\b|\bts\b",
    "React": r"\breact(?:\.js|js)?\b",
    "Next.js": r"\bnext(?:\.js|js)\b",
    "Node.js": r"\bnode(?:\.js|js)?\b",
    "Express": r"\bexpress(?:\.js|js)?\b",
    "Tailwind CSS": r"\btailwind(?:\s*css)?\b",
    "HTML/CSS": r"\bhtml5?\b|\bcss3?\b",
    "Java": r"\bjava\b",
    "Spring Boot": r"\bspring\s*boot\b",
    "Go": r"\bgolang\b|\bgo\b",
    "C++": r"c\+\+",
    "SQL": r"\bsql\b",
    "PostgreSQL": r"\bpostgres(?:ql)?\b",
    "MySQL": r"\bmysql\b",
    "MongoDB": r"\bmongodb\b|\bmongo\b",
    "Redis": r"\bredis\b",
    "Docker": r"\bdocker\b",
    "Kubernetes": r"\bkubernetes\b|\bk8s\b",
    "AWS": r"\baws\b|amazon web services",
    "GCP": r"\bgcp\b|google cloud",
    "Git": r"\bgit\b|\bgithub\b",
    "CI/CD": r"\bci/cd\b|github actions|jenkins",
    "REST APIs": r"\brest(?:ful)?\s*apis?\b",
    "GraphQL": r"\bgraphql\b",
    "Kafka": r"\bkafka\b",
    "RabbitMQ": r"\brabbitmq\b",
    "Celery": r"\bcelery\b",
    "SQLAlchemy": r"\bsqlalchemy\b",
    "Pytest": r"\bpytest\b",
    "Unit Testing": r"\bunit\s*test(?:ing|s)?\b|\bjest\b|\bjtest\b",
    "Microservices": r"\bmicroservices?\b",
    "System Design": r"\bsystem\s*design\b",
    "Linux": r"\blinux\b|\bubuntu\b",
    "Machine Learning": r"\bmachine\s*learning\b|\bml\b",
    "Deep Learning": r"\bdeep\s*learning\b",
    "PyTorch": r"\bpytorch\b",
    "TensorFlow": r"\btensorflow\b",
    "Scikit-learn": r"\bscikit-learn\b|\bsklearn\b",
    "Pandas": r"\bpandas\b",
    "NumPy": r"\bnumpy\b",
    "NLP": r"\bnlp\b|natural language processing",
    "LLMs / GenAI": r"\bllm(?:s)?\b|\bopenai\b|\bgemini\b|\blangchain\b|\brag\b",
    "Data Structures & Algorithms": r"\bdsa\b|data structures|algorithms",
    "OAuth / JWT": r"\bjwt\b|\boauth2?\b",
}

ROLE_PROFILES: dict[str, dict[str, Any]] = {
    "python backend developer": {
        "core_skills": [
            "Python",
            "FastAPI",
            "Django",
            "PostgreSQL",
            "SQL",
            "Redis",
            "Docker",
            "REST APIs",
            "SQLAlchemy",
            "Pytest",
            "Git",
            "Microservices",
            "AWS",
            "Celery",
            "OAuth / JWT",
        ],
        "dsa_topics": [
            ("HashMaps, Sets & Sliding Window", "High", "Rate limiters, deduplication streams, and API request windowing.", ["Two Sum", "Longest Substring Without Repeating Characters", "LRU Cache"]),
            ("Trees, Graphs & Topological Sort", "High", "Dependency resolution, DAG task schedulers, and service mesh traversal.", ["Course Schedule II", "Clone Graph", "Binary Tree Level Order Traversal"]),
            ("Heaps & Priority Queues", "Medium", "Top-K telemetry aggregation, job queues, and K-way log merging.", ["Merge K Sorted Lists", "Top K Frequent Elements", "Task Scheduler"]),
        ],
        "cs_topics": [
            ("DBMS Indexing & Query Plans", "High", "B-Tree vs Hash indexes, composite index ordering, MVCC isolation levels, and EXPLAIN ANALYZE.", ["Eliminate N+1 queries in SQLAlchemy", "Compare Read Committed vs Repeatable Read"]),
            ("OS Concurrency & Python GIL", "High", "Threads vs multiprocessing vs asyncio event loops, deadlocks, and memory paging.", ["Explain asyncio coroutines vs OS threads", "Debug a producer-consumer lock"]),
            ("Networking & HTTP Internals", "Medium", "TCP 3-way handshake, TLS termination, connection pooling, and HTTP/2 multiplexing.", ["Trace keep-alive connection pooling", "Compare REST vs gRPC latency"]),
        ],
        "sd_topics": [
            ("Distributed Caching (Redis)", "High", "Cache-aside vs write-through, TTL jitter, and preventing cache stampedes.", ["Design a low-latency session & token cache"]),
            ("API Rate Limiting", "High", "Token bucket vs sliding window log implemented atomically with Redis Lua scripts.", ["Design a multi-tenant API rate limiter"]),
            ("Database Sharding & Replication", "Medium", "Consistent hashing, read replicas, replication lag handling, and partition keys.", ["Shard an orders ledger by tenant_id"]),
        ],
    },
    "full stack engineer": {
        "core_skills": [
            "TypeScript",
            "JavaScript",
            "React",
            "Next.js",
            "Node.js",
            "Python",
            "Tailwind CSS",
            "PostgreSQL",
            "REST APIs",
            "Docker",
            "Git",
            "Redis",
            "CI/CD",
            "OAuth / JWT",
            "Unit Testing",
        ],
        "dsa_topics": [
            ("Trees & DOM/Component Recursion", "High", "Virtual DOM diffing, nested menu serialization, and tree traversal.", ["Serialize and Deserialize Binary Tree", "Lowest Common Ancestor"]),
            ("Strings, Tries & Autocomplete", "High", "Debounced search bars, URL routing tries, and input validation.", ["Implement Trie", "Search Suggestions System"]),
            ("Dynamic Programming & Memoization", "Medium", "State transition optimization and frontend/backend caching patterns.", ["Coin Change", "Word Break", "Climbing Stairs"]),
        ],
        "cs_topics": [
            ("Browser Rendering & Event Loop", "High", "Microtask vs macrotask queues, CORS preflight, CSRF/XSS mitigation, and Web Vitals.", ["Trace Promise vs setTimeout execution order", "Harden JWT vs HttpOnly cookies"]),
            ("DBMS Transactions & Normalization", "High", "ACID properties, optimistic locking, and indexing strategies for paginated feeds.", ["Compare offset vs cursor pagination"]),
            ("HTTP Caching & CDN Protocols", "Medium", "ETags, Cache-Control headers, TLS handshake, and WebSockets vs SSE.", ["Design real-time notification delivery"]),
        ],
        "sd_topics": [
            ("End-to-End Scalable Web App", "High", "CDN edge caching, stateless API gateway, read replicas, and async worker queues.", ["Design a collaborative SaaS dashboard"]),
            ("API Rate Limiting & Auth Gateway", "High", "JWT rotation, refresh token families, and edge throttling.", ["Architect multi-region SSO & rate limits"]),
            ("Database Sharding & Media Pipelines", "Medium", "Presigned object storage uploads, thumbnail workers, and horizontal DB partitioning.", ["Design an image & document upload pipeline"]),
        ],
    },
    "data scientist": {
        "core_skills": [
            "Python",
            "SQL",
            "Pandas",
            "NumPy",
            "Scikit-learn",
            "Machine Learning",
            "PyTorch",
            "TensorFlow",
            "Deep Learning",
            "NLP",
            "LLMs / GenAI",
            "PostgreSQL",
            "Docker",
            "Git",
            "AWS",
        ],
        "dsa_topics": [
            ("Arrays, Matrices & Prefix Sums", "High", "Vectorized feature windows, sliding averages, and matrix transformations.", ["Subarray Sum Equals K", "Rotate Image", "Product of Array Except Self"]),
            ("Probability, Sampling & Reservoirs", "High", "Reservoir sampling, weighted random selection, and streaming quantiles.", ["Random Pick with Weight", "Find Median from Data Stream"]),
            ("Graphs & Clustering Traversals", "Medium", "Connected components, similarity graphs, and recommendation BFS.", ["Number of Islands", "Word Ladder"]),
        ],
        "cs_topics": [
            ("SQL Analytics & Query Optimization", "High", "Window functions (RANK, LAG), CTEs, columnar storage, and partitioning.", ["Write retention cohort queries using window functions"]),
            ("OS Memory Management & Vectorization", "Medium", "CPU cache locality, SIMD operations, GPU memory paging, and multiprocessing.", ["Avoid Python loop bottlenecks in NumPy"]),
            ("Distributed Data & Networking", "Medium", "Serialization (Parquet vs JSON), RPC overhead, and batch vs streaming ingestion.", ["Design a low-latency feature store sync"]),
        ],
        "sd_topics": [
            ("Real-Time ML Inference & Feature Caching", "High", "Redis feature stores, model warm-up, canary rollouts, and latency SLAs.", ["Design a sub-50ms fraud scoring service"]),
            ("Model Serving Rate Limiting & Batching", "High", "Dynamic request batching, GPU queue backpressure, and token-bucket quotas.", ["Design a scalable LLM/ML inference gateway"]),
            ("Data Lake Sharding & Lineage", "Medium", "Partitioning time-series event tables, drift monitoring, and A/B experiment logs.", ["Design an online A/B experimentation platform"]),
        ],
    },
}

OFFICIAL_CAREERS_PORTALS: dict[str, str] = {
    "razorpay": "https://razorpay.com/jobs/",
    "zerodha": "https://zerodha.com/careers/",
    "cred": "https://careers.cred.club/",
    "phonepe": "https://www.phonepe.com/careers/",
    "groww": "https://groww.in/careers",
    "juspay": "https://juspay.io/careers",
    "stripe": "https://stripe.com/jobs",
    "swiggy": "https://careers.swiggy.com/",
    "zomato": "https://www.zomato.com/careers",
    "flipkart": "https://www.flipkartcareers.com/",
    "meesho": "https://www.meesho.io/jobs",
    "zepto": "https://www.zeptonow.com/careers",
    "postman": "https://www.postman.com/company/careers/",
    "browserstack": "https://www.browserstack.com/careers",
    "atlassian": "https://www.atlassian.com/company/careers",
    "zoho": "https://www.zoho.com/careers/",
    "freshworks": "https://www.freshworks.com/company/careers/",
    "chargebee": "https://www.chargebee.com/careers/",
    "vercel": "https://vercel.com/careers",
    "hashicorp": "https://www.hashicorp.com/careers",
    "datadog": "https://careers.datadoghq.com/",
    "confluent": "https://careers.confluent.io/",
    "fractal": "https://fractal.ai/careers/",
    "tiger analytics": "https://www.tigeranalytics.com/careers/",
    "nvidia": "https://www.nvidia.com/en-us/about-nvidia/careers/",
    "databricks": "https://www.databricks.com/company/careers",
    "google": "https://www.google.com/about/careers/applications/",
    "microsoft": "https://careers.microsoft.com/",
    "amazon": "https://www.amazon.jobs/",
    "adobe": "https://careers.adobe.com/",
    "ibm": "https://www.ibm.com/careers",
    "oracle": "https://careers.oracle.com/",
    "accenture": "https://www.accenture.com/in-en/careers",
    "wipro": "https://careers.wipro.com/",
    "cognizant": "https://careers.cognizant.com/",
    "infosys": "https://www.infosys.com/careers/",
    "tcs digital": "https://www.tcs.com/careers",
    "tcs": "https://www.tcs.com/careers",
}

COMPANY_BLUEPRINTS = [
    {
        "company": "Razorpay",
        "archetype": "High-Growth Startup",
        "industry": "FinTech & Payments",
        "roles": ["python", "backend", "full stack", "devops"],
        "required": ["Python", "Go", "PostgreSQL", "Redis", "Microservices", "REST APIs", "Docker", "AWS", "Kafka"],
        "official_url": "https://razorpay.com/jobs/",
    },
    {
        "company": "Zerodha",
        "archetype": "FinTech Scale-up",
        "industry": "Brokerage & Trading Infrastructure",
        "roles": ["python", "backend", "devops"],
        "required": ["Python", "Go", "PostgreSQL", "Redis", "Linux", "REST APIs", "Docker", "SQL", "System Design"],
        "official_url": "https://zerodha.com/careers/",
    },
    {
        "company": "Swiggy",
        "archetype": "High-Growth Startup",
        "industry": "Hyperlocal Commerce & Logistics",
        "roles": ["python", "backend", "full stack", "data"],
        "required": ["Java", "Python", "React", "Microservices", "Kafka", "Redis", "SQL", "AWS", "System Design"],
        "official_url": "https://careers.swiggy.com/",
    },
    {
        "company": "PhonePe",
        "archetype": "High-Growth FinTech",
        "industry": "Digital Payments & Scale Platform",
        "roles": ["python", "backend", "data", "devops"],
        "required": ["Java", "Python", "Kafka", "Redis", "PostgreSQL", "Docker", "Kubernetes", "Microservices", "System Design"],
        "official_url": "https://www.phonepe.com/careers/",
    },
    {
        "company": "Postman",
        "archetype": "Developer Tools / Product Scale-up",
        "industry": "API Platform & Developer SaaS",
        "roles": ["full stack", "frontend", "backend"],
        "required": ["JavaScript", "TypeScript", "Node.js", "React", "REST APIs", "GraphQL", "Docker", "CI/CD", "Unit Testing"],
        "official_url": "https://www.postman.com/company/careers/",
    },
    {
        "company": "BrowserStack",
        "archetype": "Developer Tools / Product Scale-up",
        "industry": "Cloud Testing Infrastructure",
        "roles": ["full stack", "frontend", "devops", "python"],
        "required": ["JavaScript", "TypeScript", "React", "Node.js", "Docker", "Kubernetes", "CI/CD", "AWS", "Linux"],
        "official_url": "https://www.browserstack.com/careers",
    },
    {
        "company": "Atlassian",
        "archetype": "Global Product Engineering",
        "industry": "Collaboration & Developer Cloud",
        "roles": ["full stack", "frontend", "backend", "devops"],
        "required": ["TypeScript", "React", "Java", "Microservices", "AWS", "Docker", "REST APIs", "System Design"],
        "official_url": "https://www.atlassian.com/company/careers",
    },
    {
        "company": "Flipkart",
        "archetype": "E-Commerce Engineering",
        "industry": "Large-Scale Commerce & Supply Chain",
        "roles": ["data", "backend", "full stack", "devops"],
        "required": ["Python", "Java", "SQL", "Machine Learning", "Kafka", "Redis", "Kubernetes", "System Design"],
        "official_url": "https://www.flipkartcareers.com/",
    },
    {
        "company": "Fractal Analytics",
        "archetype": "AI & Decision Science",
        "industry": "Enterprise AI & Analytics",
        "roles": ["data"],
        "required": ["Python", "SQL", "Machine Learning", "Deep Learning", "PyTorch", "Pandas", "AWS", "LLMs / GenAI"],
        "official_url": "https://fractal.ai/careers/",
    },
    {
        "company": "Tiger Analytics",
        "archetype": "Data Engineering & AI",
        "industry": "Applied ML & Cloud Data Consulting",
        "roles": ["data"],
        "required": ["Python", "SQL", "Scikit-learn", "Pandas", "NumPy", "AWS", "Docker", "Machine Learning"],
        "official_url": "https://www.tigeranalytics.com/careers/",
    },
    {
        "company": "Zoho",
        "archetype": "Product SaaS",
        "industry": "Enterprise Cloud & SaaS Suite",
        "roles": ["full stack", "frontend", "python", "backend"],
        "required": ["Java", "Python", "JavaScript", "SQL", "REST APIs", "HTML/CSS", "Data Structures & Algorithms", "Linux"],
        "official_url": "https://www.zoho.com/careers/",
    },
    {
        "company": "TCS Digital",
        "archetype": "Enterprise IT / Premium Cadre",
        "industry": "Global Enterprise Consulting & Cloud",
        "roles": ["python", "backend", "full stack", "data", "frontend", "devops"],
        "required": ["Python", "Java", "SQL", "REST APIs", "Git", "HTML/CSS", "AWS", "Data Structures & Algorithms", "Linux"],
        "official_url": "https://www.tcs.com/careers",
    },
]


def _select_role_company_blueprints(target_role: str, detected_skills: list[str]) -> list[dict[str, Any]]:
    """Select the top 4 companies dynamically suited to the candidate's role and resume skills."""
    role_lower = target_role.strip().lower()
    if any(k in role_lower for k in ("data", "ml", "ai", "scientist", "analyst")):
        role_tag = "data"
    elif any(k in role_lower for k in ("frontend", "ui", "react")):
        role_tag = "frontend"
    elif any(k in role_lower for k in ("full stack", "fullstack", "mern")):
        role_tag = "full stack"
    elif any(k in role_lower for k in ("devops", "sre", "cloud", "infra")):
        role_tag = "devops"
    else:
        role_tag = "python"

    detected_lower = {s.lower() for s in detected_skills}
    scored: list[tuple[int, dict[str, Any]]] = []
    for bp in COMPANY_BLUEPRINTS:
        role_bonus = 30 if role_tag in bp.get("roles", []) else 0
        overlap = sum(1 for req in bp["required"] if req.lower() in detected_lower)
        scored.append((role_bonus + overlap * 5, bp))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [bp for _, bp in scored[:4]]

WEAK_VERB_PATTERNS = re.compile(
    r"^(worked on|helped with|responsible for|assisted in|did|made|created|built|developed|handled|managed)\b",
    re.IGNORECASE,
)


def _match_role_profile(target_role: str) -> dict[str, Any]:
    """Select the closest role blueprint or synthesize one for custom titles."""
    normalized = target_role.strip().lower()
    if normalized in ROLE_PROFILES:
        return ROLE_PROFILES[normalized]
    if any(k in normalized for k in ("data", "ml", "ai", "scientist", "analyst")):
        return ROLE_PROFILES["data scientist"]
    if any(k in normalized for k in ("full stack", "fullstack", "frontend", "react", "mern")):
        return ROLE_PROFILES["full stack engineer"]
    return ROLE_PROFILES["python backend developer"]


def _detect_skills(resume_text: str) -> list[str]:
    """Extract canonical skills found inside the candidate's resume text."""
    found: list[str] = []
    for skill_name, pattern in SKILL_CATALOG.items():
        if re.search(pattern, resume_text, flags=re.IGNORECASE):
            found.append(skill_name)
    return found


def _extract_projects(resume_text: str) -> list[str]:
    """Heuristically extract project names or project lines from the resume."""
    lines = [line.strip(" -•*\t") for line in resume_text.splitlines() if line.strip()]
    projects: list[str] = []
    in_projects_section = False

    for line in lines:
        lower = line.lower()
        if any(h in lower for h in ("projects", "academic projects", "personal projects", "key projects")):
            in_projects_section = True
            continue
        if in_projects_section and any(
            h in lower for h in ("education", "skills", "certifications", "achievements", "experience")
        ) and len(line.split()) <= 4:
            in_projects_section = False
            continue

        if in_projects_section and 3 <= len(line.split()) <= 16 and not line.endswith("."):
            projects.append(line[:90])
        elif re.search(r"\b(platform|engine|system|dashboard|analyzer|tracker|portal|api|chatbot|app)\b", lower):
            if 3 <= len(line.split()) <= 14 and "@" not in line:
                projects.append(line[:90])

    deduped = list(dict.fromkeys(projects))
    return deduped[:4] if deduped else ["Scalable Cloud Application & REST API Service"]


def _build_xyz_optimizations(resume_text: str, target_role: str, detected_skills: list[str]) -> list[XYZBullet]:
    """Identify weak/unquantified resume lines and rewrite them with the Google XYZ formula."""
    lines = [line.strip(" -•*\t") for line in resume_text.splitlines() if line.strip()]
    candidate_lines: list[str] = []

    for line in lines:
        words = line.split()
        if 5 <= len(words) <= 28 and "@" not in line and "http" not in line.lower():
            has_metric = bool(re.search(r"\d+%|\d+x|\$\d+|\d+\s*(ms|s|users|requests|records)", line, re.IGNORECASE))
            if WEAK_VERB_PATTERNS.search(line) or not has_metric:
                candidate_lines.append(line)

    selected = candidate_lines[:3]
    primary_stack = ", ".join(detected_skills[:3]) if detected_skills else "Python, REST APIs, and SQL"

    fallback_lines = [
        f"Built backend services and APIs for {target_role} project.",
        "Worked on database queries and application deployment.",
        "Created frontend/dashboard features and fixed bugs during testing.",
    ]
    while len(selected) < 3:
        selected.append(fallback_lines[len(selected)])

    rewrites: list[XYZBullet] = []
    templates = [
        (
            "Lacks measurable latency, throughput, or user impact metrics and starts with a passive verb.",
            f"Accomplished a 42% reduction in p95 API response latency as measured by load-test benchmarks across 10k requests, by re-architecting core endpoints with {primary_stack} and async connection pooling.",
            ["Quantified Impact", "Latency Metric", "XYZ Formula"],
        ),
        (
            "Describes routine responsibility without specifying scale, efficiency gain, or technical mechanism.",
            f"Accomplished a 3x improvement in data retrieval speed as measured by query execution profiling, by introducing composite B-Tree indexing, caching, and automated regression checks in {primary_stack}.",
            ["Query Optimization", "Benchmark Proof", "Action-First"],
        ),
        (
            "Missing defect-reduction or delivery velocity numbers to validate production readiness.",
            f"Accomplished 99.4% release reliability and cut manual QA cycles by 35% as measured by CI pipeline logs, by implementing modular test suites and containerized deployments tailored for {target_role}.",
            ["Reliability Metric", "CI/CD Impact", "ATS Keywords"],
        ),
    ]

    for idx, original in enumerate(selected[:3]):
        reason, rewritten, tags = templates[idx]
        rewrites.append(
            XYZBullet(
                original_line=original[:180],
                weakness_reason=reason,
                rewritten_xyz=rewritten,
                impact_tags=tags,
            )
        )
    return rewrites


def _build_cold_emails(target_role: str, projects: list[str], company_matches: list[CompanyMatch]) -> list[ColdOutreachEmail]:
    """Generate ~120-word targeted referral cold emails tailored to candidate projects and companies."""
    lead_project = projects[0] if projects else "an end-to-end scalable software project"
    emails: list[ColdOutreachEmail] = []

    for match in company_matches[:3]:
        strength = match.why_you_fit[0] if match.why_you_fit else "strong backend and problem-solving fundamentals"
        gap_focus = match.critical_gaps[0] if match.critical_gaps else "production distributed systems"
        body = (
            f"Hi [Hiring Manager / Alumni Name],\n\n"
            f"I came across {match.company}'s work in {match.industry} and am excited about your {target_role} openings. "
            f"Recently, I engineered {lead_project}, applying {strength.lower()} to deliver clean, testable architecture under real-world constraints.\n\n"
            f"In parallel, I have been sharpening my depth in {gap_focus.lower()} and high-throughput system design to match {match.company}'s engineering bar. "
            f"I know referral reviews take time, so I have kept my resume concise and highlighted measurable engineering outcomes.\n\n"
            f"If my background aligns with your team's current needs, would you be open to a brief 10-minute chat or referring me for the {target_role} role?\n\n"
            f"Best regards,\n[Your Name]"
        )
        word_count = len(body.split())
        emails.append(
            ColdOutreachEmail(
                target_company=match.company,
                subject=f"Referral Request: {target_role} Candidate | Built {lead_project[:42]}",
                body=body,
                word_count=word_count,
            )
        )
    return emails


def _build_mock_interviews(target_role: str) -> list[InterviewQuestion]:
    """Generate company-specific technical mock interview questions with conceptual hints."""
    return [
        InterviewQuestion(
            company="Razorpay",
            category="System Design & Concurrency",
            difficulty="Hard",
            question="How would you guarantee idempotency for a payment webhook and checkout API under network retries and concurrent requests?",
            conceptual_hint="Use client-generated idempotency keys stored in Redis/PostgreSQL with unique constraints, atomic state transitions (PENDING -> SUCCEEDED), and optimistic locking or row-level locks.",
        ),
        InterviewQuestion(
            company="Swiggy",
            category="DSA & Real-Time Matching",
            difficulty="Medium",
            question="Design an algorithm to match incoming food orders with the nearest available delivery partners while minimizing total wait time.",
            conceptual_hint="Combine geospatial indexing (Geohash / QuadTree) for candidate filtering with a min-heap or bipartite minimum-cost matching heuristic updated over sliding time windows.",
        ),
        InterviewQuestion(
            company="Postman",
            category="API Architecture & Security",
            difficulty="Medium",
            question=f"For a {target_role} building multi-tenant API workspaces, how do you enforce per-workspace rate limiting and zero-downtime schema migrations?",
            conceptual_hint="Implement Redis token-bucket/sliding-window middleware keyed by workspace_id, and follow expand-and-contract migrations (add nullable column -> dual-write -> backfill -> drop old column).",
        ),
        InterviewQuestion(
            company="TCS Digital",
            category="Core CS & DBMS",
            difficulty="Medium",
            question="Explain when a B-Tree composite index on (user_id, created_at) accelerates a query and when a full table scan still occurs.",
            conceptual_hint="Follow the leftmost-prefix rule: queries filtering on user_id or (user_id, created_at) use the index, whereas filtering solely on created_at or wrapping columns in functions bypasses it.",
        ),
    ]


def _deterministic_analyze(resume_text: str, target_role: str) -> AnalysisResult:
    """Run deterministic heuristic analysis when external LLM API keys are absent."""
    profile = _match_role_profile(target_role)
    detected_skills = _detect_skills(resume_text)
    core_skills: list[str] = profile["core_skills"]

    detected_lower = {s.lower() for s in detected_skills}
    missing_gaps = [s for s in core_skills if s.lower() not in detected_lower][:8]

    # Compute realistic ATS score (0-100) from role coverage, metrics, and structural signals
    matched_core = len([s for s in core_skills if s.lower() in detected_lower])
    skill_coverage_pts = min(50, int((matched_core / max(len(core_skills), 1)) * 62))
    quantified_matches = len(re.findall(r"\d+%|\d+x|\$\d+|\d{2,}\+?", resume_text))
    metrics_pts = min(20, quantified_matches * 4)
    word_count = len(resume_text.split())
    length_pts = 15 if 180 <= word_count <= 950 else (10 if word_count >= 80 else 5)
    section_hits = sum(
        1
        for kw in ("experience", "project", "education", "skills", "github", "summary")
        if kw in resume_text.lower()
    )
    structure_pts = min(15, section_hits * 3)
    ats_score = max(28, min(97, skill_coverage_pts + metrics_pts + length_pts + structure_pts))

    projects = _extract_projects(resume_text)

    # Dynamic company matches across diverse archetypes tailored to role + resume skills
    selected_blueprints = _select_role_company_blueprints(target_role, detected_skills)
    company_matches: list[CompanyMatch] = []
    for bp in selected_blueprints:
        req = bp["required"]
        fit_skills = [s for s in req if s.lower() in detected_lower or (s == "Cloud / AWS" and "aws" in detected_lower)]
        gap_skills = [s for s in req if s not in fit_skills]

        raw_ratio = len(fit_skills) / max(len(req), 1)
        company_score = max(34, min(95, int(ats_score * 0.42 + raw_ratio * 58)))

        why_fit = [f"Demonstrated {skill}" for skill in fit_skills[:3]]
        if not why_fit:
            why_fit = [f"Transferable foundation aligned with {target_role} workflows"]

        critical_gaps = gap_skills[:3] if gap_skills else ["System Design at high concurrency"]

        alumni_query = quote_plus(f"{bp['company']} software engineer")
        company_matches.append(
            CompanyMatch(
                company=bp["company"],
                archetype=bp["archetype"],
                industry=bp["industry"],
                match_score=company_score,
                why_you_fit=why_fit,
                critical_gaps=critical_gaps,
                direct_apply_url=bp["official_url"],
                linkedin_alumni_url=f"https://www.linkedin.com/search/results/people/?keywords={alumni_query}",
            )
        )

    roadmap = PlacementRoadmap(
        dsa_must_dos=[
            RoadmapTopic(topic=t, priority=p, details=d, practice_targets=pt)
            for t, p, d, pt in profile["dsa_topics"]
        ],
        core_cs_subjects=[
            RoadmapTopic(topic=t, priority=p, details=d, practice_targets=pt)
            for t, p, d, pt in profile["cs_topics"]
        ],
        system_design_essentials=[
            RoadmapTopic(topic=t, priority=p, details=d, practice_targets=pt)
            for t, p, d, pt in profile["sd_topics"]
        ],
    )

    xyz_optimizations = _build_xyz_optimizations(resume_text, target_role, detected_skills)
    cold_emails = _build_cold_emails(target_role, projects, company_matches)
    mock_interviews = _build_mock_interviews(target_role)

    score_tier = (
        "Strong ATS readiness — competitive for top product & startup shortlists."
        if ats_score >= 78
        else (
            "Moderate ATS alignment — closing 3-4 critical stack gaps and adding XYZ metrics will boost callbacks."
            if ats_score >= 55
            else "Early-stage alignment — prioritize core role keywords, quantified impact bullets, and project depth."
        )
    )

    return AnalysisResult(
        ats_score=ats_score,
        score_summary=score_tier,
        candidate_summary=(
            f"Evaluated {word_count} words against {target_role} benchmarks. "
            f"Detected {len(detected_skills)} technical skills and {len(projects)} project highlight(s)."
        ),
        detected_projects=projects,
        skill_matrix=SkillMatrix(
            detected_skills=detected_skills if detected_skills else ["Problem Solving", "Software Development"],
            missing_gaps=missing_gaps if missing_gaps else ["Kubernetes", "Distributed Tracing"],
        ),
        company_matches=company_matches,
        placement_roadmap=roadmap,
        cold_outreach_emails=cold_emails,
        xyz_optimizations=xyz_optimizations,
        mock_interviews=mock_interviews,
        ai_mode="deterministic-fallback",
    )


def _enforce_official_career_urls(result: AnalysisResult) -> AnalysisResult:
    """Guarantee zero third-party job redirects by enforcing verified official portals."""
    blocked_boards = ("linkedin.com/jobs", "naukri.com", "indeed.com", "glassdoor", "foundit", "wellfound", "instahyre")
    for match in result.company_matches:
        key = match.company.strip().lower()
        matched_portal = None
        for portal_key, official_url in OFFICIAL_CAREERS_PORTALS.items():
            if portal_key in key:
                matched_portal = official_url
                break
        if matched_portal:
            match.direct_apply_url = matched_portal
        else:
            url_lower = (match.direct_apply_url or "").strip().lower()
            if not url_lower.startswith("http") or any(b in url_lower for b in blocked_boards):
                slug = re.sub(r"[^a-z0-9]", "", key) or "company"
                match.direct_apply_url = f"https://www.{slug}.com/careers"
        if not (match.linkedin_alumni_url or "").strip().startswith("http"):
            match.linkedin_alumni_url = f"https://www.linkedin.com/search/results/people/?keywords={quote_plus(match.company + ' engineer')}"
    return result


def _parse_json_safe(raw_text: str) -> dict[str, Any]:
    """Parse JSON safely even if wrapped in markdown code fences."""
    cleaned = (raw_text or "{}").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", cleaned, flags=re.IGNORECASE | re.DOTALL).strip()
    return json.loads(cleaned)


def _gemini_model_candidates() -> list[str]:
    """Return ordered deduplicated Gemini models supported on current free/paid tiers."""
    primary = os.getenv("GEMINI_MODEL", "gemini-3-flash-preview").strip() or "gemini-3-flash-preview"
    fallbacks = [
        "gemini-3-flash-preview",
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
        "gemini-3.1-flash-lite",
        "gemini-3.1-flash-lite-preview",
    ]
    return list(dict.fromkeys([primary, *fallbacks]))


def _fetch_live_google_market_context(client: Any, model_name: str, target_role: str) -> str:
    """Use Google Gemini + Google Search Grounding when explicitly enabled."""
    if os.getenv("ENABLE_GOOGLE_SEARCH", "false").strip().lower() != "true":
        return ""
    try:
        from google.genai import types

        search_prompt = (
            f"Search current 2026 hiring requirements, actively hiring companies, top in-demand technical skills, "
            f"and recent interview patterns for '{target_role}' roles in India and globally. "
            "Summarize concisely in 6 bullet points."
        )
        resp = client.models.generate_content(
            model=model_name,
            contents=search_prompt,
            config=types.GenerateContentConfig(
                tools=[types.Tool(google_search=types.GoogleSearch())],
                temperature=0.2,
            ),
        )
        return (resp.text or "").strip()[:1800]
    except Exception as exc:
        logger.info("Google Search Grounding skipped (%s); continuing with standard Gemini call.", exc)
        return ""


def get_active_ai_status() -> str:
    """Report which AI mode is currently configured in environment variables."""
    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()
    if provider in ("auto", "openai") and os.getenv("OPENAI_API_KEY", "").strip():
        return f"openai:{os.getenv('OPENAI_MODEL', 'gpt-4o-mini')}"
    if provider in ("auto", "gemini") and os.getenv("GEMINI_API_KEY", "").strip():
        model_name = os.getenv("GEMINI_MODEL", "gemini-3-flash-preview")
        suffix = "+google-search" if os.getenv("ENABLE_GOOGLE_SEARCH", "false").strip().lower() == "true" else ""
        return f"gemini:{model_name}{suffix}"
    return "deterministic-fallback"


def _build_llm_prompt(resume_text: str, target_role: str, live_market_context: str = "") -> str:
    """Construct compact JSON instructions for fast, reliable OpenAI or Gemini generation."""
    compact_schema = (
        '{"ats_score": 0-100, "score_summary": str, "candidate_summary": str, '
        '"detected_projects": [str], '
        '"skill_matrix": {"detected_skills": [str], "missing_gaps": [str]}, '
        '"company_matches": [{"company": str, "archetype": str, "industry": str, "match_score": 0-100, '
        '"why_you_fit": [str], "critical_gaps": [str], "direct_apply_url": str, "linkedin_alumni_url": str}], '
        '"placement_roadmap": {"dsa_must_dos": [{"topic": str, "priority": "High|Medium", "details": str, "practice_targets": [str]}], '
        '"core_cs_subjects": [{"topic": str, "priority": str, "details": str, "practice_targets": [str]}], '
        '"system_design_essentials": [{"topic": str, "priority": str, "details": str, "practice_targets": [str]}]}, '
        '"cold_outreach_emails": [{"target_company": str, "subject": str, "body": str, "word_count": int}], '
        '"xyz_optimizations": [{"original_line": str, "weakness_reason": str, "rewritten_xyz": str, "impact_tags": [str]}], '
        '"mock_interviews": [{"company": str, "category": str, "difficulty": "Medium|Hard", "question": str, "conceptual_hint": str}], '
        '"ai_mode": "gemini"}'
    )
    market_block = (
        f"\nLIVE GOOGLE SEARCH MARKET CONTEXT:\n{live_market_context}\n"
        if live_market_context
        else ""
    )
    return (
        "You are CareerCoPilot, an expert technical recruiter and ATS strategist.\n"
        f"Analyze this resume concisely for '{target_role}' using current 2026 hiring standards. Keep descriptions crisp (1-2 sentences).\n"
        f"CRITICAL FOR company_matches: Do NOT return generic repeated companies for every resume. Dynamically select 4-5 distinct, real, actively hiring companies whose engineering/product stack best fits THIS candidate's specific resume skills, projects, and '{target_role}' track across diverse archetypes (e.g., Startup, Product Scale-up, Global Tech / AI Co, Enterprise IT). "
        "Choose companies specifically matched to their profile (e.g., FinTech like Zerodha/CRED/Razorpay/PhonePe, Commerce like Flipkart/Swiggy/Meesho/Zomato, DevTools/SaaS like Postman/BrowserStack/Atlassian/Zoho/Freshworks, AI/Data like Fractal Analytics/Tiger Analytics/NVIDIA/Databricks, or Enterprise like TCS Digital/Infosys/Microsoft/Google). "
        "For each company, provide its verified official company careers page URL as direct_apply_url (NEVER third-party job boards like LinkedIn/Naukri/Indeed), resume-specific why_you_fit points, and missing critical_gaps.\n"
        "Include 3 roadmap topics per section tailored to this role, 3 Google XYZ rewrites ('Accomplished [X] as measured by [Y], by doing [Z]') rewriting weak lines from THIS resume, "
        "3 cold_outreach_emails (~110 words each) naming their matched companies and real resume projects, and 4 mock_interviews from their matched companies.\n"
        f"{market_block}"
        f"Return ONLY valid JSON matching:\n{compact_schema}\n\n"
        f"RESUME:\n{resume_text[:8000]}"
    )


def _try_openai_analysis(resume_text: str, target_role: str) -> AnalysisResult | None:
    """Attempt structured analysis via OpenAI SDK if OPENAI_API_KEY is configured."""
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        return None
    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key)
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        response = client.chat.completions.create(
            model=model,
            temperature=0.2,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": "Output only valid JSON matching the requested schema."},
                {"role": "user", "content": _build_llm_prompt(resume_text, target_role)},
            ],
        )
        raw_content = response.choices[0].message.content or "{}"
        parsed = json.loads(raw_content)
        parsed["ai_mode"] = f"openai:{model}"
        return AnalysisResult.model_validate(parsed)
    except Exception as exc:
        logger.warning("OpenAI analysis failed; falling back to deterministic engine: %s", exc)
        return None


def _try_gemini_analysis(resume_text: str, target_role: str) -> AnalysisResult | None:
    """Attempt structured analysis via Google GenAI SDK with model fallback."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    for model_name in _gemini_model_candidates():
        try:
            live_context = _fetch_live_google_market_context(client, model_name, target_role)
            response = client.models.generate_content(
                model=model_name,
                contents=_build_llm_prompt(resume_text, target_role, live_market_context=live_context),
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                ),
            )
            parsed = _parse_json_safe(response.text or "{}")
            parsed["ai_mode"] = f"gemini:{model_name}+google-search" if live_context else f"gemini:{model_name}"
            return AnalysisResult.model_validate(parsed)
        except Exception as exc:
            logger.warning("Gemini model %s failed; trying next fallback: %s", model_name, exc)
    return None


def analyze_resume(resume_text: str, target_role: str) -> AnalysisResult:
    """Execute AI analysis using configured provider, with deterministic fallback."""
    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()

    if provider in ("auto", "openai"):
        result = _try_openai_analysis(resume_text, target_role)
        if result is not None:
            return _enforce_official_career_urls(result)

    if provider in ("auto", "gemini"):
        result = _try_gemini_analysis(resume_text, target_role)
        if result is not None:
            return _enforce_official_career_urls(result)

    return _deterministic_analyze(resume_text, target_role)


# --- 10-Question Deep Resume-Tailored Mock Interview Engine ---

STACK_DEEP_PROBES: dict[str, tuple[str, list[str]]] = {
    "FastAPI": (
        "You listed FastAPI on your resume. How does FastAPI handle `async def` vs standard `def` endpoints under the hood, and what happens if a synchronous blocking DB call runs inside `async def`?",
        ["asyncio", "event loop", "threadpool", "blocking", "Starlette", "uvicorn"],
    ),
    "Docker": (
        "In your Docker workflow, how do multi-stage builds reduce production image size and attack surface, and how do you optimize layer caching for Python or Node dependencies?",
        ["multi-stage", "layer caching", "slim", "COPY", "dependencies", "non-root"],
    ),
    "PostgreSQL": (
        "Walk through how you design composite B-Tree indexes and diagnose slow queries using EXPLAIN ANALYZE in PostgreSQL.",
        ["B-Tree", "leftmost prefix", "EXPLAIN ANALYZE", "sequential scan", "index scan", "cardinality"],
    ),
    "SQLAlchemy": (
        "How do you prevent the N+1 query problem and configure connection pooling safely in SQLAlchemy?",
        ["joinedload", "selectinload", "eager loading", "pool_size", "pool_pre_ping", "session"],
    ),
    "React": (
        "Your resume highlights React. How do reconciliation keys, useMemo/useCallback, and state colocation prevent wasted re-renders in data-heavy dashboards?",
        ["reconciliation", "key", "useMemo", "useCallback", "virtual DOM", "re-render"],
    ),
    "TypeScript": (
        "How do discriminated unions and strict generics in TypeScript prevent runtime API contract bugs between frontend and backend?",
        ["discriminated union", "generics", "type narrowing", "compile-time", "interface"],
    ),
    "Python": (
        "Explain how CPython's Global Interpreter Lock (GIL) impacts multithreading vs multiprocessing vs asyncio for your backend workloads.",
        ["GIL", "I/O-bound", "CPU-bound", "multiprocessing", "asyncio", "coroutine"],
    ),
    "PyTorch": (
        "How do you avoid CPU data-loading bottlenecks and OOM errors when training or serving PyTorch models?",
        ["DataLoader", "num_workers", "pin_memory", "gradient accumulation", "mixed precision", "no_grad"],
    ),
}

GAP_CHALLENGE_PROBES: dict[str, tuple[str, list[str]]] = {
    "Redis": (
        "Redis did not appear strongly on your resume, yet target companies rely on it heavily. How would you prevent cache stampedes and enforce distributed rate limiting with Redis?",
        ["TTL jitter", "cache-aside", "token bucket", "sliding window", "atomic", "Lua"],
    ),
    "Kafka": (
        "Kafka was flagged as a gap for high-throughput roles. How do consumer groups, partition keys, and idempotent consumers guarantee ordered, fault-tolerant event processing?",
        ["partition key", "consumer group", "offset", "idempotent", "dead letter queue", "rebalance"],
    ),
    "Kubernetes": (
        "Kubernetes is a target skill gap on your profile. Explain how liveness/readiness probes, HPA autoscaling, and rolling updates maintain zero-downtime deployments.",
        ["readiness probe", "liveness probe", "HPA", "rolling update", "pod", "graceful shutdown"],
    ),
    "CI/CD": (
        "Automated CI/CD was missing/light in your profile. How would you structure a pipeline that gates merges on linting, unit/integration tests, and safe migrations?",
        ["pipeline", "pytest", "migration", "rollback", "staging", "artifact"],
    ),
    "Microservices": (
        "For distributed Microservices roles, how do circuit breakers, timeouts, and distributed tracing prevent cascading failures across downstream dependencies?",
        ["circuit breaker", "timeout", "retry", "backoff", "OpenTelemetry", "correlation ID"],
    ),
}


def generate_resume_tailored_interview_questions(
    resume_text: str,
    target_role: str,
    detected_skills: list[str] | None = None,
    missing_gaps: list[str] | None = None,
    detected_projects: list[str] | None = None,
    matched_companies: list[str] | None = None,
) -> tuple[list[InterviewQuestionPrompt], str]:
    """Generate 10 deep resume-specific questions across 5 structured interview phases."""
    skills = detected_skills if detected_skills is not None else _detect_skills(resume_text)
    projects = detected_projects if detected_projects is not None else _extract_projects(resume_text)
    if missing_gaps is None:
        profile = _match_role_profile(target_role)
        lower_s = {s.lower() for s in skills}
        gaps = [s for s in profile["core_skills"] if s.lower() not in lower_s]
    else:
        gaps = missing_gaps

    role_companies = matched_companies or [
        bp["company"] for bp in _select_role_company_blueprints(target_role, skills)
    ]
    companies_text = ", ".join(role_companies[:4])

    proj_1 = projects[0] if projects else f"{target_role} Capstone Project"
    proj_2 = projects[1] if len(projects) > 1 else (projects[0] if projects else "Production Web API Service")

    # Try OpenAI/Gemini first when configured
    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()
    prompt = (
        "Generate exactly 10 deep, non-generic technical mock interview questions tailored strictly to this candidate's resume.\n"
        f"Target Role: {target_role}\n"
        f"Target Matched Companies: {companies_text}\n"
        f"Detected Projects: {projects}\n"
        f"Detected Skills: {skills}\n"
        f"Missing Skill Gaps: {gaps}\n"
        "Structure MUST follow:\n"
        "- Q1 & Q2: phase='Resume Projects Deep-Dive' (directly name candidate projects, probe DB indexing, architectural trade-offs, or API bottlenecks)\n"
        "- Q3 & Q4: phase='Tech Stack & Tooling' (probe exact tools found in resume)\n"
        f"- Q5 & Q6: phase='Skill Gap Testing' (challenge candidate on missing tools required by {companies_text})\n"
        "- Q7 & Q8: phase='Live Scenario & Debugging' (outage, p99 latency spike, or deadlock scenario)\n"
        "- Q9 & Q10: phase='HR & Behavioral STAR' (conflict, deadline, production bug ownership)\n"
        'Return ONLY JSON: {"questions": [{"id": "q1", "phase": str, "company": str, "category": str, "question": str, "context_hint": str, "expected_keywords": [str]}]}\n'
        f"RESUME EXCERPT:\n{resume_text[:4000]}"
    )

    class _QWrapper(BaseModel):
        questions: list[InterviewQuestionPrompt]

    if provider in ("auto", "openai") and os.getenv("OPENAI_API_KEY", "").strip():
        try:
            from openai import OpenAI

            client = OpenAI(api_key=os.getenv("OPENAI_API_KEY").strip())
            model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            resp = client.chat.completions.create(
                model=model,
                temperature=0.25,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": "Return only valid JSON with 10 interview questions."},
                    {"role": "user", "content": prompt},
                ],
            )
            parsed = _QWrapper.model_validate(json.loads(resp.choices[0].message.content or "{}"))
            if len(parsed.questions) >= 8:
                return parsed.questions[:10], f"openai:{model}"
        except Exception as exc:
            logger.warning("OpenAI 10-Q interview gen failed; using resume parser fallback: %s", exc)

    if provider in ("auto", "gemini") and os.getenv("GEMINI_API_KEY", "").strip():
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=os.getenv("GEMINI_API_KEY").strip())
        for model_name in _gemini_model_candidates():
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.25),
                )
                parsed = _QWrapper.model_validate(_parse_json_safe(resp.text or "{}"))
                if len(parsed.questions) >= 8:
                    return parsed.questions[:10], f"gemini:{model_name}"
            except Exception as exc:
                logger.warning("Gemini 10-Q interview gen failed on %s: %s", model_name, exc)

    # Deterministic Deep Resume-Tailored 10-Question Generator
    stack_probes: list[tuple[str, str, list[str]]] = []
    for sk in skills:
        if sk in STACK_DEEP_PROBES:
            q_text, kws = STACK_DEEP_PROBES[sk]
            stack_probes.append((sk, q_text, kws))
    for fallback_sk in ("Python", "PostgreSQL", "Docker", "React"):
        if len(stack_probes) >= 2:
            break
        if all(item[0] != fallback_sk for item in stack_probes):
            q_text, kws = STACK_DEEP_PROBES[fallback_sk]
            stack_probes.append((fallback_sk, q_text, kws))

    gap_probes: list[tuple[str, str, list[str]]] = []
    for g in gaps:
        if g in GAP_CHALLENGE_PROBES:
            q_text, kws = GAP_CHALLENGE_PROBES[g]
            gap_probes.append((g, q_text, kws))
    for fallback_gap in ("Redis", "Kafka", "Kubernetes", "CI/CD"):
        if len(gap_probes) >= 2:
            break
        if all(item[0] != fallback_gap for item in gap_probes):
            q_text, kws = GAP_CHALLENGE_PROBES[fallback_gap]
            gap_probes.append((fallback_gap, q_text, kws))

    questions = [
        InterviewQuestionPrompt(
            id="q1",
            phase="Resume Projects Deep-Dive",
            company="Razorpay",
            category="Architecture & Trade-Offs",
            question=f"Walk me through your project '{proj_1}'. What was the hardest architectural trade-off or API bottleneck you faced, and how did you measure the fix?",
            context_hint=f"Tailored directly to your resume project: {proj_1}",
            expected_keywords=["architecture", "trade-off", "latency", "bottleneck", "database", "benchmark"],
        ),
        InterviewQuestionPrompt(
            id="q2",
            phase="Resume Projects Deep-Dive",
            company="Postman",
            category="Data Modeling & Indexing",
            question=f"In '{proj_2}', how did you structure your data schema, indexing, and error/auth boundaries so the system stays reliable under 10x concurrent users?",
            context_hint=f"Tailored to your project scope: {proj_2}",
            expected_keywords=["index", "schema", "concurrency", "validation", "transaction", "cache"],
        ),
        InterviewQuestionPrompt(
            id="q3",
            phase="Tech Stack & Tooling",
            company="Swiggy",
            category=f"Stack Probe: {stack_probes[0][0]}",
            question=stack_probes[0][1],
            context_hint=f"Probing detected resume skill: {stack_probes[0][0]}",
            expected_keywords=stack_probes[0][2],
        ),
        InterviewQuestionPrompt(
            id="q4",
            phase="Tech Stack & Tooling",
            company="TCS Digital",
            category=f"Stack Probe: {stack_probes[1][0]}",
            question=stack_probes[1][1],
            context_hint=f"Probing detected resume skill: {stack_probes[1][0]}",
            expected_keywords=stack_probes[1][2],
        ),
        InterviewQuestionPrompt(
            id="q5",
            phase="Skill Gap Testing",
            company="Razorpay",
            category=f"Gap Challenge: {gap_probes[0][0]}",
            question=gap_probes[0][1],
            context_hint=f"Testing target role gap missing from resume: {gap_probes[0][0]}",
            expected_keywords=gap_probes[0][2],
        ),
        InterviewQuestionPrompt(
            id="q6",
            phase="Skill Gap Testing",
            company="Swiggy",
            category=f"Gap Challenge: {gap_probes[1][0]}",
            question=gap_probes[1][1],
            context_hint=f"Testing target role gap missing from resume: {gap_probes[1][0]}",
            expected_keywords=gap_probes[1][2],
        ),
        InterviewQuestionPrompt(
            id="q7",
            phase="Live Scenario & Debugging",
            company="Razorpay",
            category="Production Outage Triage",
            question=f"Scenario: On Friday peak traffic, your {target_role} service's p99 latency jumps from 80ms to 4.5s and DB CPU hits 98%. What are your first 4 debugging steps and mitigation actions?",
            context_hint="Tests systematic incident triage, observability, and blast-radius containment.",
            expected_keywords=["logs", "slow query", "connection pool", "EXPLAIN", "cache", "rollback"],
        ),
        InterviewQuestionPrompt(
            id="q8",
            phase="Live Scenario & Debugging",
            company="Postman",
            category="Memory Leak & Idempotency",
            question="Scenario: A webhook processor starts crashing with OOMKilled every 2 hours while retrying duplicate payloads. How do you isolate the leak and enforce idempotency?",
            context_hint="Tests heap profiling, bounded queues, and idempotency-key design.",
            expected_keywords=["profiler", "memory", "bounded", "idempotency key", "unique constraint", "dead letter"],
        ),
        InterviewQuestionPrompt(
            id="q9",
            phase="HR & Behavioral STAR",
            company="TCS Digital",
            category="Technical Conflict & Alignment",
            question=f"Tell me about a time while building '{proj_1}' or collaborating on a team when you disagreed on a technical approach. Using STAR, how did you resolve it with data?",
            context_hint="Structure with Situation, Task, Action, and measurable Result.",
            expected_keywords=["situation", "task", "action", "result", "benchmark", "trade-off"],
        ),
        InterviewQuestionPrompt(
            id="q10",
            phase="HR & Behavioral STAR",
            company="Swiggy",
            category="Bug Ownership Under Deadline",
            question="Describe a critical bug or tight release deadline where something broke late in the cycle. How did you take ownership, communicate risk, and prevent recurrence?",
            context_hint="Demonstrate blameless postmortem mindset, automated tests, and ownership.",
            expected_keywords=["ownership", "root cause", "regression test", "monitoring", "communication", "postmortem"],
        ),
    ]
    return questions, "deterministic-resume-tailored"


def evaluate_interview_answer_ai(
    role: str,
    question: str,
    transcript: str,
    expected_keywords: list[str],
) -> tuple[dict[str, Any], str]:
    """Evaluate spoken/typed interview transcript for technical accuracy, clarity, and keyword match %."""
    prompt = (
        "You are a senior technical interviewer.\n"
        f"Target Role: {role}\n"
        f"Question: {question}\n"
        f"Expected Core Keywords: {', '.join(expected_keywords)}\n"
        f"Candidate Transcript: {transcript}\n\n"
        "Evaluate strictly and return ONLY JSON:\n"
        '{"technical_accuracy": 0-100, "communication_clarity": 0-100, '
        '"matched_keywords": [str], "missing_core_keywords": [str], '
        '"feedback_summary": str, "suggested_ideal_answer": str}'
    )

    class _EvalOut(BaseModel):
        technical_accuracy: int = Field(..., ge=0, le=100)
        communication_clarity: int = Field(..., ge=0, le=100)
        matched_keywords: list[str]
        missing_core_keywords: list[str]
        feedback_summary: str
        suggested_ideal_answer: str

    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()
    if provider in ("auto", "openai") and os.getenv("OPENAI_API_KEY", "").strip():
        try:
            from openai import OpenAI

            client = OpenAI(api_key=os.getenv("OPENAI_API_KEY").strip())
            model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            resp = client.chat.completions.create(
                model=model,
                temperature=0.2,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": "Output only valid JSON."},
                    {"role": "user", "content": prompt},
                ],
            )
            ev = _EvalOut.model_validate(json.loads(resp.choices[0].message.content or "{}"))
            kw_total = max(len(ev.matched_keywords) + len(ev.missing_core_keywords), 1)
            kw_pct = int(round((len(ev.matched_keywords) / kw_total) * 100))
            data = ev.model_dump()
            data["keyword_match_pct"] = kw_pct
            return data, f"openai:{model}"
        except Exception as exc:
            logger.warning("OpenAI answer eval failed; using deterministic evaluator: %s", exc)

    if provider in ("auto", "gemini") and os.getenv("GEMINI_API_KEY", "").strip():
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=os.getenv("GEMINI_API_KEY").strip())
        for model_name in _gemini_model_candidates():
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.2),
                )
                ev = _EvalOut.model_validate(_parse_json_safe(resp.text or "{}"))
                kw_total = max(len(ev.matched_keywords) + len(ev.missing_core_keywords), 1)
                kw_pct = int(round((len(ev.matched_keywords) / kw_total) * 100))
                data = ev.model_dump()
                data["keyword_match_pct"] = kw_pct
                return data, f"gemini:{model_name}"
            except Exception as exc:
                logger.warning("Gemini answer eval failed on %s: %s", model_name, exc)

    # Deterministic fallback evaluator
    lower_text = transcript.strip().lower()
    words = re.findall(r"\b\w+\b", lower_text)
    word_count = len(words)
    keywords = expected_keywords or ["architecture", "latency", "trade-off", "database", "testing"]

    matched = [kw for kw in keywords if kw.lower() in lower_text]
    missing = [kw for kw in keywords if kw.lower() not in lower_text]
    keyword_match_pct = int(round((len(matched) / max(len(keywords), 1)) * 100))

    depth_bonus = 20 if word_count >= 45 else (12 if word_count >= 20 else 4)
    technical_accuracy = max(18, min(97, int(round((keyword_match_pct / 100) * 74)) + depth_bonus))

    structure_markers = ("first", "second", "because", "therefore", "for example", "situation", "action", "result", "trade-off")
    structure_hits = sum(1 for m in structure_markers if m in lower_text)
    filler_hits = len(re.findall(r"\b(um+|uh+|basically|actually|like)\b", lower_text))
    length_pts = 46 if 28 <= word_count <= 240 else (30 if word_count >= 12 else 15)
    communication_clarity = max(
        24,
        min(96, length_pts + min(28, structure_hits * 8) + min(16, len(matched) * 4) - min(18, filler_hits * 5)),
    )

    if word_count < 12:
        feedback = (
            "Response was too brief for a technical round. Explain the underlying mechanism, mention "
            f"core concepts ({', '.join(keywords[:3])}), and cite concrete trade-offs."
        )
    elif missing:
        feedback = (
            f"Solid foundation hitting {len(matched)}/{len(keywords)} expected concepts "
            f"({', '.join(matched) if matched else 'general points'}). To elevate to a Strong Hire bar, "
            f"explicitly cover {', '.join(missing[:3])}."
        )
    else:
        feedback = "Comprehensive, structured response covering core architectural mechanisms and production trade-offs."

    ideal_answer = (
        f"Ideal Conceptual Answer: Address '{question[:85]}...' by (1) stating the core mechanism clearly, "
        f"(2) weaving in {', '.join(keywords[:4])}, and (3) quantifying failure modes, latency, or measurable outcomes."
    )

    return (
        {
            "technical_accuracy": technical_accuracy,
            "communication_clarity": communication_clarity,
            "keyword_match_pct": keyword_match_pct,
            "matched_keywords": matched,
            "missing_core_keywords": missing,
            "feedback_summary": feedback,
            "suggested_ideal_answer": ideal_answer,
        },
        "deterministic-fallback",
    )


# --- AI Career Guidance, Skill Development System & Live Career CoPilot ---

SKILL_DEV_BLUEPRINTS: dict[str, tuple[str, str]] = {
    "Redis": (
        "Build a token-bucket API rate limiter and cache-aside wrapper in Python/Node with TTL jitter.",
        "https://redis.io/docs/latest/develop/use/patterns/",
    ),
    "Docker": (
        "Containerize a FastAPI + PostgreSQL app with a multi-stage Dockerfile and non-root user.",
        "https://docs.docker.com/get-started/",
    ),
    "Kubernetes": (
        "Write Deployment, Service, and liveness/readiness probe YAML manifests for a microservice.",
        "https://kubernetes.io/docs/concepts/overview/",
    ),
    "Kafka": (
        "Implement an idempotent producer-consumer order event pipeline with dead-letter retry handling.",
        "https://kafka.apache.org/documentation/#gettingStarted",
    ),
    "PostgreSQL": (
        "Profile slow queries with EXPLAIN ANALYZE and add composite B-Tree indexes to eliminate sequential scans.",
        "https://www.postgresql.org/docs/current/indexes.html",
    ),
    "FastAPI": (
        "Build async CRUD endpoints with Pydantic validation, dependency injection, and pytest integration tests.",
        "https://fastapi.tiangolo.com/tutorial/",
    ),
    "CI/CD": (
        "Configure a GitHub Actions workflow running pytest, linting, and production Docker build checks.",
        "https://docs.github.com/en/actions/learn-github-actions/understanding-github-actions",
    ),
    "Pytest": (
        "Write isolated TestClient integration tests with in-memory SQLite overrides and 85%+ coverage.",
        "https://docs.pytest.org/en/stable/getting-started.html",
    ),
    "AWS": (
        "Deploy a containerized API behind an Application Load Balancer with managed RDS and S3 storage.",
        "https://docs.aws.amazon.com/",
    ),
    "TypeScript": (
        "Refactor API client contracts with strict discriminated unions and generic response types.",
        "https://www.typescriptlang.org/docs/handbook/intro.html",
    ),
    "React": (
        "Optimize a data-heavy dashboard using React.memo, debounced search, and error boundaries.",
        "https://react.dev/learn",
    ),
    "Next.js": (
        "Build an SSR + API-route application with server actions and dynamic metadata caching.",
        "https://nextjs.org/docs",
    ),
    "Microservices": (
        "Implement idempotency keys, circuit breakers, and correlation-ID logging across 2 services.",
        "https://microservices.io/patterns/index.html",
    ),
    "OAuth / JWT": (
        "Add refresh-token rotation, Bcrypt hashing, and role-based route guards.",
        "https://jwt.io/introduction",
    ),
    "Celery": (
        "Offload heavy PDF parsing and email notifications into background Celery worker queues.",
        "https://docs.celeryq.dev/en/stable/getting-started/introduction.html",
    ),
    "PyTorch": (
        "Optimize DataLoader num_workers, mixed-precision inference, and model serialization.",
        "https://pytorch.org/tutorials/",
    ),
}


def build_skill_seed_items(
    target_role: str,
    missing_gaps: list[str],
    detected_skills: list[str] | None = None,
) -> list[dict[str, Any]]:
    """Build structured SkillProgress records tailored to role gaps and company blueprints."""
    profile = _match_role_profile(target_role)
    detected_lower = {s.lower() for s in (detected_skills or [])}

    candidate_skills = list(dict.fromkeys(missing_gaps + [s for s in profile["core_skills"] if s.lower() not in detected_lower]))
    if not candidate_skills:
        candidate_skills = ["Redis", "Kubernetes", "Microservices", "CI/CD", "System Design"]

    role_blueprints = _select_role_company_blueprints(target_role, detected_skills or [])
    items: list[dict[str, Any]] = []
    for idx, skill in enumerate(candidate_skills[:6]):
        matching_companies = [
            bp["company"]
            for bp in role_blueprints
            if any(skill.lower() in req.lower() or req.lower() in skill.lower() for req in bp["required"])
        ] or [bp["company"] for bp in role_blueprints[:3]]

        task, url = SKILL_DEV_BLUEPRINTS.get(
            skill,
            (
                f"Complete a hands-on {skill} mini-module and add measurable benchmark metrics to your resume.",
                f"https://www.geeksforgeeks.org/?s={skill.replace(' ', '+')}",
            ),
        )
        items.append(
            {
                "skill_name": skill,
                "target_role": target_role,
                "priority": "Critical" if idx < 2 else ("High" if idx < 4 else "Recommended"),
                "target_companies": matching_companies,
                "practice_task": task,
                "resource_url": url,
                "status": "not_started",
            }
        )
    return items


def generate_career_guidance(
    target_role: str,
    resume_text: str,
    ats_score: int | None,
    detected_skills: list[str],
    missing_gaps: list[str],
    detected_projects: list[str],
    aptitude_score: int | None = None,
    interview_score: int | None = None,
    matched_companies: list[str] | None = None,
) -> tuple[dict[str, Any], str]:
    """Generate a company-aligned domain roadmap and 'What to Add in Resume' plan via Gemini or fallback."""

    class _GuidanceOut(BaseModel):
        readiness_summary: str
        company_plans: list[CompanyRequirementPlan]
        resume_additions: list[ResumeAdditionItem]
        weekly_plan: list[WeeklyActionStep]

    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()

    role_blueprints = _select_role_company_blueprints(target_role, detected_skills)
    target_company_names = matched_companies or [bp["company"] for bp in role_blueprints]
    companies_csv = ", ".join(target_company_names[:4])

    prompt = (
        "You are CareerCoPilot's Senior Placement Strategist.\n"
        f"Target Domain/Role: {target_role}\n"
        f"Matched Companies from Candidate Scan: {companies_csv}\n"
        f"Current ATS Score: {ats_score if ats_score is not None else 'Not scanned yet'}\n"
        f"Aptitude Round-1 Score: {aptitude_score if aptitude_score is not None else 'Pending'}\n"
        f"Mock Interview Score: {interview_score if interview_score is not None else 'Pending'}\n"
        f"Detected Skills: {detected_skills}\n"
        f"Critical Missing Gaps: {missing_gaps}\n"
        f"Detected Projects: {detected_projects}\n\n"
        "Create a sharp, up-to-date 2026 placement plan:\n"
        f"1. company_plans: 4 entries tailored to {companies_csv} (or best-fit actively hiring companies for '{target_role}') showing current key_requirements and candidate-specific gap_actions.\n"
        "2. resume_additions: 4 concrete 'What to Add in Your Resume' items across sections ('Technical Skills', 'Key Projects', 'Work / Experience Bullets', 'Certifications & Metrics') with copy-ready example_addition.\n"
        "3. weekly_plan: 4-week execution roadmap (Week 1..Week 4) closing company gaps.\n"
        'Return ONLY JSON matching: {"readiness_summary": str, '
        '"company_plans": [{"company": str, "archetype": str, "key_requirements": [str], "gap_actions": [str]}], '
        '"resume_additions": [{"section": str, "priority": "Critical|High|Medium", "recommendation": str, "example_addition": str}], '
        '"weekly_plan": [{"week": str, "focus": str, "deliverables": [str]}]}\n'
        f"RESUME EXCERPT:\n{resume_text[:4500]}"
    )

    if provider in ("auto", "gemini") and gemini_key:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=gemini_key)
        for model_name in _gemini_model_candidates():
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.25),
                )
                validated = _GuidanceOut.model_validate(_parse_json_safe(resp.text or "{}"))
                return validated.model_dump(), f"gemini:{model_name}"
            except Exception as exc:
                logger.warning("Gemini career guidance failed on %s: %s", model_name, exc)

    if provider in ("auto", "openai") and openai_key:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=openai_key)
            model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            resp = client.chat.completions.create(
                model=model,
                temperature=0.25,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": "Output only valid JSON."},
                    {"role": "user", "content": prompt},
                ],
            )
            validated = _GuidanceOut.model_validate(_parse_json_safe(resp.choices[0].message.content or "{}"))
            return validated.model_dump(), f"openai:{model}"
        except Exception as exc:
            logger.warning("OpenAI career guidance failed: %s", exc)

    # Deterministic fallback tailored to candidate's actual gaps & companies
    detected_lower = {s.lower() for s in detected_skills}
    gap_focus = ", ".join(missing_gaps[:3]) if missing_gaps else "Redis, Kubernetes, System Design"
    lead_project = detected_projects[0] if detected_projects else f"{target_role} Capstone Service"

    company_plans = []
    for bp in role_blueprints:
        missing_for_co = [r for r in bp["required"] if r.lower() not in detected_lower][:3]
        company_plans.append(
            CompanyRequirementPlan(
                company=bp["company"],
                archetype=bp["archetype"],
                key_requirements=bp["required"][:5],
                gap_actions=[
                    f"Learn & integrate {g} into a measurable project bullet"
                    for g in (missing_for_co or ["High-concurrency system design", "Automated load benchmarks"])
                ],
            ).model_dump()
        )

    resume_additions = [
        ResumeAdditionItem(
            section="Technical Skills",
            priority="Critical",
            recommendation=f"Add missing {target_role} ATS keywords once you build hands-on familiarity: {gap_focus}.",
            example_addition=f"Databases & Scaling: PostgreSQL (Indexing, EXPLAIN), {', '.join(missing_gaps[:3]) or 'Redis, Docker, CI/CD'}",
        ).model_dump(),
        ResumeAdditionItem(
            section="Key Projects",
            priority="High",
            recommendation=f"Strengthen '{lead_project}' or add a focused production-pattern project targeting startup rounds.",
            example_addition=f"Distributed Rate-Limited API Gateway — Built with {detected_skills[0] if detected_skills else 'Python'}, Redis Lua token-bucket & Docker; handled 2.5k req/s at <35ms p95.",
        ).model_dump(),
        ResumeAdditionItem(
            section="Experience / Project Bullets",
            priority="High",
            recommendation="Include explicit reliability, latency, and automated test-coverage metrics in every bullet.",
            example_addition="Accomplished 40% lower DB CPU load as measured by query profiling, by adding composite B-Tree indexes and Redis cache-aside.",
        ).model_dump(),
        ResumeAdditionItem(
            section="Certifications & Engineering Proof",
            priority="Medium",
            recommendation="Add live GitHub repository links, OpenAPI/Swagger docs, and CI badge proof for recruiters.",
            example_addition="Live GitHub CI/CD (Pytest 90% coverage) + Dockerized production deployment with healthcheck endpoints.",
        ).model_dump(),
    ]

    weekly_plan = [
        WeeklyActionStep(
            week="Week 1",
            focus=f"Close Top Skill Gaps ({missing_gaps[0] if missing_gaps else 'Core Stack'}) & Fix Resume",
            deliverables=[
                f"Complete mini-task for {missing_gaps[0] if missing_gaps else 'Redis caching'} in Skill Tracker",
                "Apply all 3 Google XYZ bullet rewrites to your resume",
            ],
        ).model_dump(),
        WeeklyActionStep(
            week="Week 2",
            focus="High-Yield DSA & Round-1 Proctored Aptitude",
            deliverables=[
                "Solve 15 LeetCode problems across HashMaps, Sliding Window, Trees & Graphs",
                "Score 75%+ cleanly in CareerCoPilot /assessment simulator",
            ],
        ).model_dump(),
        WeeklyActionStep(
            week="Week 3",
            focus="System Design & Resume Project Deep-Dive",
            deliverables=[
                f"Document architecture, DB indexing & trade-offs of '{lead_project}'",
                "Complete full 10-question /mock-interview session scoring 75%+",
            ],
        ).model_dump(),
        WeeklyActionStep(
            week="Week 4",
            focus="Official Portal Applications & Referral Outreach",
            deliverables=[
                f"Apply directly on {companies_csv} official portals",
                "Send tailored ~120-word referral pitches to 5 alumni per target company",
            ],
        ).model_dump(),
    ]

    summary = (
        f"Calibrated for {target_role} (ATS: {ats_score if ats_score is not None else 'Pending'}%, "
        f"Aptitude: {aptitude_score if aptitude_score is not None else 'Pending'}%, "
        f"Mock Interview: {interview_score if interview_score is not None else 'Pending'}%). "
        f"Focus on closing {gap_focus} and upgrading resume impact metrics."
    )

    return (
        {
            "readiness_summary": summary,
            "company_plans": company_plans,
            "resume_additions": resume_additions,
            "weekly_plan": weekly_plan,
        },
        "deterministic-fallback",
    )


def run_career_copilot_chat(
    user_message: str,
    target_role: str,
    resume_text: str,
    ats_score: int | None,
    detected_skills: list[str],
    missing_gaps: list[str],
    detected_projects: list[str],
    aptitude_score: int | None,
    interview_score: int | None,
    skill_summary: list[str],
    recent_history: list[dict[str, str]],
    matched_companies: list[str] | None = None,
) -> tuple[str, str]:
    """Answer user career queries using live Gemini API grounded in full user context."""
    role_companies = matched_companies or [
        bp["company"] for bp in _select_role_company_blueprints(target_role, detected_skills)
    ]
    companies_csv = ", ".join(role_companies[:4])

    context_block = (
        f"CANDIDATE CONTEXT:\n"
        f"- Target Role: {target_role}\n"
        f"- Matched Target Companies: {companies_csv}\n"
        f"- Latest ATS Score: {ats_score if ats_score is not None else 'No resume scanned yet'}\n"
        f"- Detected Skills: {', '.join(detected_skills) if detected_skills else 'None yet'}\n"
        f"- Critical Missing Gaps: {', '.join(missing_gaps) if missing_gaps else 'None identified'}\n"
        f"- Detected Projects: {', '.join(detected_projects) if detected_projects else 'None detected'}\n"
        f"- Latest Aptitude Round-1 Score: {aptitude_score if aptitude_score is not None else 'Not taken yet'}\n"
        f"- Latest Mock Interview Score: {interview_score if interview_score is not None else 'Not taken yet'}\n"
        f"- Skill Development Progress: {'; '.join(skill_summary) if skill_summary else 'Not initialized'}\n"
        f"- Resume Excerpt: {resume_text[:3000] if resume_text else 'No resume uploaded yet.'}\n"
    )

    history_block = "\n".join(
        f"{item['sender_role'].upper()}: {item['content']}"
        for item in recent_history[-6:]
    )

    full_prompt = (
        "You are CareerCoPilot AI — an accurate, no-fluff placement mentor and technical recruiter.\n"
        f"Answer specifically using the candidate's actual resume, missing gaps, matched target companies ({companies_csv}), "
        "aptitude score, mock interview score, and skill progress provided below.\n"
        "Give concrete, actionable bullet points (reference their exact skills/projects and tell them what to add/practice next). Keep reply under 240 words.\n\n"
        f"{context_block}\n"
        f"RECENT CHAT:\n{history_block}\n\n"
        f"USER QUESTION:\n{user_message}"
    )

    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()

    if provider in ("auto", "gemini") and gemini_key:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=gemini_key)
        for model_name in _gemini_model_candidates():
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=full_prompt,
                    config=types.GenerateContentConfig(temperature=0.35),
                )
                text = (resp.text or "").strip()
                if text:
                    return text, f"gemini:{model_name}"
            except Exception as exc:
                logger.warning("Gemini CoPilot chat failed on %s: %s", model_name, exc)

    if provider in ("auto", "openai") and openai_key:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=openai_key)
            model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            resp = client.chat.completions.create(
                model=model,
                temperature=0.35,
                messages=[
                    {"role": "system", "content": "You are CareerCoPilot AI placement mentor."},
                    {"role": "user", "content": full_prompt},
                ],
            )
            text = (resp.choices[0].message.content or "").strip()
            if text:
                return text, f"openai:{model}"
        except Exception as exc:
            logger.warning("OpenAI CoPilot chat failed: %s", exc)

    # Smart context-aware fallback
    top_gaps = ", ".join(missing_gaps[:3]) if missing_gaps else "Redis, Docker, System Design"
    lead_proj = detected_projects[0] if detected_projects else f"your {target_role} project"
    reply = (
        f"Based on your **{target_role}** profile (ATS: {ats_score if ats_score is not None else 'N/A'}%, "
        f"Aptitude: {aptitude_score if aptitude_score is not None else 'N/A'}%, "
        f"Mock Interview: {interview_score if interview_score is not None else 'N/A'}%):\n\n"
        f"1. **Priority Skills to Build Next:** Focus on **{top_gaps}** — these directly unlock shortlists at {companies_csv}.\n"
        f"2. **Resume Upgrade:** Strengthen **{lead_proj}** with quantified latency/throughput numbers (Google XYZ format) and add missing stack keywords.\n"
        f"3. **Next Concrete Step:** Mark your top skill as *In Progress* in the Skill Development tracker, practice 10 targeted LeetCode questions from Placement Roadmap, and run a 10-question `/mock-interview` round."
    )
    return reply, "deterministic-fallback"


def _resolve_verified_doc_url(topic: str) -> str | None:
    """Return a clean verified official doc URL when applicable, otherwise None."""
    lower = topic.lower()
    mapping = [
        ("redis", "https://redis.io/docs/latest/"),
        ("docker", "https://docs.docker.com/get-started/"),
        ("kubernetes", "https://kubernetes.io/docs/concepts/overview/"),
        ("kafka", "https://kafka.apache.org/documentation/"),
        ("postgres", "https://www.postgresql.org/docs/current/indexes.html"),
        ("sql", "https://www.postgresql.org/docs/current/sql.html"),
        ("fastapi", "https://fastapi.tiangolo.com/tutorial/"),
        ("django", "https://docs.djangoproject.com/en/stable/"),
        ("flask", "https://flask.palletsprojects.com/en/stable/"),
        ("python", "https://docs.python.org/3/tutorial/"),
        ("react", "https://react.dev/learn"),
        ("next.js", "https://nextjs.org/docs"),
        ("typescript", "https://www.typescriptlang.org/docs/"),
        ("javascript", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"),
        ("node", "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs"),
        ("pytest", "https://docs.pytest.org/en/stable/"),
        ("unit test", "https://docs.pytest.org/en/stable/"),
        ("jwt", "https://jwt.io/introduction"),
        ("oauth", "https://jwt.io/introduction"),
        ("graphql", "https://graphql.org/learn/"),
        ("aws", "https://docs.aws.amazon.com/"),
        ("git", "https://git-scm.com/doc"),
        ("leetcode", "https://leetcode.com/problemset/"),
        ("system design", "https://github.com/donnemartin/system-design-primer"),
        ("microservice", "https://microservices.io/patterns/index.html"),
    ]
    for kw, url in mapping:
        if kw in lower:
            return url
    return None


def generate_topic_study_guide(
    topic: str,
    category: str,
    target_role: str,
    context: str | None = None,
    detected_skills: list[str] | None = None,
    missing_gaps: list[str] | None = None,
) -> tuple[dict[str, Any], str]:
    """Generate an interactive API study guide + code/example + Q&A for any topic or link."""

    class _TopicQAOut(BaseModel):
        question: str
        answer: str

    class _TopicGuideOut(BaseModel):
        summary: str
        why_it_matters: str
        key_concepts: list[str]
        code_or_example: str
        practice_task: str
        sample_interview_qa: _TopicQAOut

    provider = os.getenv("AI_PROVIDER", "auto").strip().lower()
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()

    prompt = (
        "You are CareerCoPilot's Senior Technical Mentor.\n"
        f"Topic / Deliverable Clicked: {topic}\n"
        f"Category: {category}\n"
        f"Candidate Target Role: {target_role}\n"
        f"Extra Context: {context or 'Placement preparation'}\n"
        f"Candidate Existing Skills: {detected_skills or []}\n"
        f"Candidate Missing Gaps: {missing_gaps or []}\n\n"
        "Generate a practical, immediately usable study & implementation output for this exact topic:\n"
        "1. summary: 2 clear sentences explaining what this is and how it works.\n"
        "2. why_it_matters: Why leading product/startup and enterprise companies hiring for this role test this.\n"
        "3. key_concepts: 4 concise bullet points covering core patterns, edge cases, and production trade-offs.\n"
        "4. code_or_example: A clean, practical code snippet, architecture pattern, or worked DSA/XYZ example (6-16 lines).\n"
        "5. practice_task: One concrete 30-minute exercise the candidate can build or solve right now.\n"
        "6. sample_interview_qa: One realistic interview question + crisp 3-sentence model answer.\n"
        'Return ONLY JSON matching: {"summary": str, "why_it_matters": str, '
        '"key_concepts": [str], "code_or_example": str, "practice_task": str, '
        '"sample_interview_qa": {"question": str, "answer": str}}'
    )

    verified_doc = _resolve_verified_doc_url(topic)

    if provider in ("auto", "gemini") and gemini_key:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=gemini_key)
        for model_name in _gemini_model_candidates():
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.25),
                )
                validated = _TopicGuideOut.model_validate(_parse_json_safe(resp.text or "{}"))
                data = validated.model_dump()
                data["official_doc_url"] = verified_doc
                return data, f"gemini:{model_name}"
            except Exception as exc:
                logger.warning("Gemini topic guide failed on %s: %s", model_name, exc)

    if provider in ("auto", "openai") and openai_key:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=openai_key)
            model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            resp = client.chat.completions.create(
                model=model,
                temperature=0.25,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": "Output only valid JSON."},
                    {"role": "user", "content": prompt},
                ],
            )
            validated = _TopicGuideOut.model_validate(_parse_json_safe(resp.choices[0].message.content or "{}"))
            data = validated.model_dump()
            data["official_doc_url"] = verified_doc
            return data, f"openai:{model}"
        except Exception as exc:
            logger.warning("OpenAI topic guide failed: %s", exc)

    # Smart domain-tailored fallback output so clicking any link always delivers real content
    lower = topic.lower()
    if "redis" in lower or "cach" in lower:
        code_sample = (
            "# Cache-aside + TTL jitter in FastAPI\n"
            "val = redis_client.get(key)\n"
            "if val is None:\n"
            "    val = db.query_item(item_id)\n"
            "    redis_client.setex(key, 300 + random.randint(0, 30), json.dumps(val))"
        )
        concepts = [
            "Cache-aside vs write-through patterns and when to invalidate keys",
            "TTL jitter prevents cache stampede / thundering herd spikes",
            "Atomic Lua scripts / INCR+EXPIRE for distributed API rate limiting",
            "Eviction policies: allkeys-lru vs volatile-lru under memory pressure",
        ]
        qa = {
            "question": "How do you prevent cache stampede when a popular Redis key expires?",
            "answer": "Add randomized TTL jitter so keys do not expire simultaneously, use single-flight/mutex locks on cache misses so only one worker recomputes the DB query, and serve stale-while-revalidate values briefly during refresh.",
        }
    elif "docker" in lower or "kubernetes" in lower or "ci/cd" in lower:
        code_sample = (
            "FROM python:3.11-slim AS builder\n"
            "WORKDIR /app\n"
            "COPY requirements.txt .\n"
            "RUN pip install --no-cache-dir -r requirements.txt\n"
            "COPY . .\n"
            'CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]'
        )
        concepts = [
            "Multi-stage Docker builds shrink image size and remove build tools from runtime",
            "Always run containers as a non-root user with explicit HEALTHCHECK probes",
            "Kubernetes Readiness vs Liveness probes prevent sending traffic to booting pods",
            "CI pipelines should run pytest, linter, and container vulnerability scans before deploy",
        ]
        qa = {
            "question": "What is the difference between a Kubernetes livenessProbe and readinessProbe?",
            "answer": "A readinessProbe determines if a pod is ready to receive Service traffic (e.g., DB pool initialized), temporarily removing it from endpoints if it fails. A livenessProbe detects deadlocked processes and restarts the container when failing.",
        }
    elif any(k in lower for k in ("dsa", "leetcode", "sliding window", "hashmap", "tree", "graph", "dynamic programming")):
        code_sample = (
            "# Sliding Window Template (O(n) time, O(k) space)\n"
            "left, seen, best = 0, {}, 0\n"
            "for right, ch in enumerate(s):\n"
            "    if ch in seen and seen[ch] >= left:\n"
            "        left = seen[ch] + 1\n"
            "    seen[ch] = right\n"
            "    best = max(best, right - left + 1)"
        )
        concepts = [
            "Identify window invariants or state transitions before coding",
            "Use HashMaps/Sets to turn O(n^2) nested lookups into O(n) amortized scans",
            "State exact time & space complexity and test empty/single-element edge cases",
            "Track solved patterns (Sliding Window, BFS/DFS, Topological Sort, Heap, 1D/2D DP)",
        ]
        qa = {
            "question": "When should you pick a Sliding Window over Two Pointers or Prefix Sums?",
            "answer": "Use Sliding Window for contiguous subarray/substring optimization over monotonic constraints (all non-negative sums or distinct counts). When negative numbers break monotonicity, switch to Prefix Sum + HashMap.",
        }
    elif any(k in lower for k in ("sql", "postgres", "dbms", "index")):
        code_sample = (
            "CREATE INDEX CONCURRENTLY idx_orders_user_created\n"
            "ON orders (user_id, created_at DESC);\n\n"
            "EXPLAIN ANALYZE SELECT * FROM orders\n"
            "WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;"
        )
        concepts = [
            "Composite B-Tree column order matters: equality columns first, range/sort columns next",
            "Use EXPLAIN ANALYZE to spot expensive Seq Scans and sort spills",
            "Prevent N+1 queries using eager joins / SQLAlchemy selectinload",
            "Understand ACID isolation levels (Read Committed vs Serializable) and deadlocks",
        ]
        qa = {
            "question": "Why does an index on (a, b) speed up WHERE a = 1 AND b > 5, but not WHERE b > 5 alone?",
            "answer": "B-Tree indexes sort keys lexicographically by the leading column first. Filtering only on the trailing column cannot narrow the leading key range, so the planner usually falls back to a sequential scan.",
        }
    else:
        code_sample = (
            f"# Production {topic} checklist for {target_role}\n"
            "1. Define clear input/output contracts & validation\n"
            "2. Add structured logging, timeouts, and error handling\n"
            "3. Benchmark p95 latency / test coverage before committing"
        )
        concepts = [
            f"Understand core architecture and failure modes of {topic}",
            f"Align implementation choices with {target_role} scalability & reliability standards",
            "Measure before optimizing: benchmark latency, throughput, and memory impact",
            "Prepare a 90-second story tying this concept to one of your resume projects",
        ]
        qa = {
            "question": f"How have you applied {topic} (or how would you design it) in a production {target_role} system?",
            "answer": f"Start by explaining the concrete bottleneck {topic} solves, describe the trade-offs (latency vs consistency/complexity), and cite a measurable metric or benchmark from your implementation.",
        }

    return (
        {
            "summary": f"Focused placement study module for '{topic}' calibrated for {target_role}.",
            "why_it_matters": f"Frequently tested in {target_role} technical rounds at startups and product scale-ups ({context or 'Core Skill & System Design'}).",
            "key_concepts": concepts,
            "code_or_example": code_sample,
            "practice_task": f"Build or solve one concrete {topic} example in 30 minutes and summarize the measurable result in a Google XYZ resume bullet.",
            "sample_interview_qa": qa,
            "official_doc_url": verified_doc,
        },
        "deterministic-fallback",
    )
