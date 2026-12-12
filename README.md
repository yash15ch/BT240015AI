# CareerCoPilot Frontend

Enterprise React + Vite + Tailwind CSS client for **CareerCoPilot: AI ATS Resume Analyzer, Proctored Aptitude & Video Mock Placement Platform**.

## Key Features
- **ATS Resume Intelligence (`/`):** Drag-and-drop `.pdf` / `.docx` upload, circular ATS score gauge, Matched vs Missing Skill matrix, and PDF Placement Dossier export.
- **Privacy-First Official Company Fit:** Links directly to verified company careers portals (Razorpay, Swiggy, Postman, TCS Digital) with zero third-party redirects.
- **Proctored Aptitude Simulator (`/assessment`):** 20-question, 4-section timed Round-1 exam with floating WebRTC webcam proctoring, fullscreen enforcement, `document.visibilityState` tab-switch violation tracking, and section accuracy analytics.
- **Resume-Tailored AI Video Mock Interview (`/mock-interview`):** 10-question deep interview sequence probing candidate projects, stack, skill gaps, outages, and STAR answers with `window.speechSynthesis` TTS, `webkitSpeechRecognition` STT, and live audio waveform.
- **Placement Toolkit & Unified History:** Google XYZ bullet optimizer, ~120-word referral email generator, 360° Report Card modal, and full scan/assessment/interview history.

## Local Development
```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` if pointing to a deployed backend URL (`VITE_API_URL`).
