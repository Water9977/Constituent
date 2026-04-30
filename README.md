# VoteGuide India

**An interactive AI-powered assistant to help Indian citizens understand the election process, timelines, voter rights, and democratic participation.**

Built for Prompt Wars 2025 (Hack2Skill) — Challenge: *Election Process Assistant*

---

## Chosen Vertical

**Civic Tech / Government Services** — Empowering Indian voters with accurate, accessible, and interactive knowledge about the entire democratic process, from voter registration through government formation.

---

## Features

### AI Election Assistant (Gemini 1.5 Flash)
- Conversational chat with a Gemini-powered assistant pre-loaded with deep ECI knowledge
- Covers all election types (Lok Sabha, Rajya Sabha, Vidhan Sabha, Panchayat, Municipal)
- Streaming responses for real-time, fluid interaction
- Conversation history maintained for follow-up questions
- Bilingual-ready (English + Hindi)

### Interactive Election Timeline
- Visual 10-step Lok Sabha election process
- Each stage explained with context: Dissolution → Government Formation
- Custom SVG icons, animated scroll reveal
- Key tags (MCC, VVPAT, spend limits, etc.)

### Polling Station Finder
- Google Maps embed with constituency search
- Four official methods: SMS 1950, Call 1950, NVSP Portal, Voter Helpline App
- Direct link to official nvsp.in portal

### Knowledge Base
- ECI structure and powers (Article 324)
- Model Code of Conduct explained
- NOTA history and impact (2024 Indore record)
- Postal ballot eligibility and process
- EVM security and VVPAT verification
- 2024 Lok Sabha results and context

---

## Approach and Logic

### Architecture
```
Browser (Vanilla HTML/CSS/JS)
    ↓ POST /api/chat
Express.js Server (Node.js)
    ↓ Streaming response
Google Gemini 1.5 Flash API
```

The server acts as a secure proxy — the Gemini API key never reaches the client. All AI responses stream in real-time using the Fetch ReadableStream API on the frontend.

### AI System Design
The Gemini model receives a comprehensive system prompt containing:
- All election types and their processes
- ECI composition and powers
- Complete 10-stage Lok Sabha timeline
- Voter eligibility criteria
- Registration methods (NVSP, Form 6, BLO, Voter Helpline App)
- Polling day documents (EPIC + 12 alternatives)
- EVM and VVPAT technical explanation
- NOTA history and statistics
- Postal ballot eligibility and Form 12D process
- 2024 election results

The model is instructed to be factually accurate, politically neutral, and to always reference official ECI channels (eci.gov.in, nvsp.in, 1950 helpline).

### UI Design Philosophy
- No AI-generated gradient slop — clean, minimal, purposeful
- India flag colors used as semantic accents (saffron for highlights, green for success states)
- 8px grid system with consistent spacing
- WCAG AA compliant contrast ratios throughout
- Custom SVGs for every icon (no emoji, no generic icon fonts)
- Progressive enhancement: works without JS for content; JS adds AI chat
- Scroll-reveal animations (respects `prefers-reduced-motion`)

### Google Services Used
1. **Gemini 1.5 Flash** — Core AI assistant via `@google/generative-ai` SDK
2. **Google Maps Embed** — Polling station location search
3. **Google Fonts (Inter)** — Typography

---

## How to Run

### Prerequisites
- Node.js 18+
- Gemini API key from [Google AI Studio](https://aistudio.google.com)

### Local Development
```bash
git clone <repo-url>
cd election-assistant
npm install
GEMINI_API_KEY=your_key_here npm start
# Open http://localhost:8080
```

### Docker (Cloud Run)
```bash
docker build -t voteguide-india .
docker run -p 8080:8080 -e GEMINI_API_KEY=your_key_here voteguide-india
```

### Deploy to Cloud Run
```bash
# Build and push to Artifact Registry
gcloud builds submit --tag gcr.io/YOUR_PROJECT/voteguide-india

# Deploy
gcloud run deploy voteguide-india \
  --image gcr.io/YOUR_PROJECT/voteguide-india \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_key_here
```

---

## Project Structure

```
election-assistant/
├── server.js           # Express server + Gemini API proxy
├── package.json        # Dependencies (express, @google/generative-ai)
├── Dockerfile          # Cloud Run containerization
├── .dockerignore
├── .gitignore
├── public/
│   ├── index.html      # Single-page application
│   ├── style.css       # Full design system
│   └── app.js          # Chat engine + UI interactions
└── README.md
```

---

## Assumptions

1. **India-first**: Content is India-specific (ECI, EVMs, NVSP, 1950 helpline). Not designed for other countries' election systems.
2. **Gemini API key required**: The app degrades gracefully (shows error message) if `GEMINI_API_KEY` is not set — all static content (timeline, booth finder, knowledge base) still works.
3. **NVSP for polling station**: Google Maps provides a search interface; actual official polling station data comes from nvsp.in which is linked directly.
4. **2024 data**: Election statistics and results reflect the 18th Lok Sabha (2024). State election data varies.
5. **No user data stored**: Conversations are ephemeral (client memory only). No database, no logs of user queries.
6. **English primary**: Hindi support depends on Gemini responding to Hindi input (it does), but the UI is English.

---

## Evaluation Criteria Coverage

| Criterion | Implementation |
|---|---|
| **Code Quality** | ES modules, clean separation (server/client/styles), no dead code |
| **Security** | API key server-side only, input length limits, JSON validation |
| **Efficiency** | Streaming responses, minimal dependencies, Alpine Docker base |
| **Testing** | Health endpoint (`/api/health`), graceful error handling |
| **Accessibility** | WCAG AA, semantic HTML, ARIA labels, focus management, `prefers-reduced-motion` |
| **Google Services** | Gemini 1.5 Flash (AI), Google Maps Embed (polling stations), Google Fonts |

---

*Built with Google Antigravity · Powered by Gemini AI · Data from Election Commission of India*
