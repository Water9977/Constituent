# VoteGuide India

**An interactive AI-powered assistant to help Indian citizens understand the election process, timelines, voter rights, and democratic participation.**

Built for **Prompt Wars 2025** (Hack2Skill) — Challenge: *Election Process Assistant*

---

## Chosen Vertical

**Civic Tech / Government Services** — Empowering Indian voters with accurate, accessible, and interactive knowledge about the entire democratic process, from voter registration through government formation.

---

## Features

### AI Election Assistant (Gemini 3.1 Flash Lite)
- Conversational chat powered by `gemini-3.1-flash-lite-preview` via `@google/generative-ai` SDK
- Covers all election types (Lok Sabha, Rajya Sabha, Vidhan Sabha, Panchayat, Municipal)
- Real-time streaming responses via Fetch `ReadableStream`
- Conversation history maintained for follow-up questions
- Bilingual support: English + Hindi (responds in the language the user writes in)
- Server-side API proxy — key never exposed to client

### Page Translation (Google Translate Element)
- Translate entire page into 13 Indian languages: Hindi, Bengali, Telugu, Tamil, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Urdu, Assamese
- Powered by Google Translate Element API (free, no key required)
- Dropdown integrated into the navigation header

### Interactive Election Timeline
- Visual 10-step Lok Sabha election process
- Each stage explained with context: Dissolution → Government Formation
- Custom SVG icons, animated scroll reveal
- Key tags (MCC, VVPAT, spend limits, etc.)

### Polling Station Finder
- Google Maps Embed with constituency search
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

## Google Services Used

| Service | How Used |
|---|---|
| **Gemini 3.1 Flash Lite** (`gemini-3.1-flash-lite-preview`) | Core AI chat assistant |
| **Google Translate Element API** | Full-page translation into 13 Indian languages |
| **Google Maps Embed API** | Polling station constituency search |
| **Google Fonts (Inter)** | Typography across the entire UI |

> **Available TTS model:** `gemini-2.5-flash-preview-tts` can be used to add voice readout of AI responses (future enhancement).

---

## Architecture

```
Browser (Vanilla HTML / CSS / ES Module JS)
    │
    ├─ POST /api/chat  →  Express proxy  →  Gemini 3.1 Flash Lite
    │                     (streams back chunks)
    │
    ├─ GET /api/health →  JSON status
    │
    └─ Static assets served by Express
```

The server acts as a secure proxy — `GEMINI_API_KEY` is loaded from `.env` at the directory level of `server.js` using `dotenv`, and is never sent to the client.

### AI System Design
`gemini-3.1-flash-lite-preview` receives a comprehensive system prompt containing:
- All election types and their processes
- ECI composition and powers (Article 324)
- Complete 10-step Lok Sabha timeline
- Voter eligibility criteria
- Registration methods (NVSP, Form 6, BLO, Voter Helpline App)
- Polling day documents (EPIC + 12 alternatives)
- EVM and VVPAT technical explanation
- NOTA history and statistics
- Postal ballot eligibility and Form 12D process
- 2024 election results

Model parameters: `temperature: 0.4`, `topP: 0.85`, `maxOutputTokens: 1024` — tuned for factual, concise civic information.

The model is instructed to be factually accurate, politically neutral, and to always reference official ECI channels (eci.gov.in, nvsp.in, 1950 helpline).

### Security Layers
- `helmet` — CSP, HSTS, X-Content-Type-Options, and 6 other security headers
- `express-rate-limit` — 20 AI requests/min per IP, 120 global requests/min
- Input sanitization — strips control characters, hard cap at 1000 chars per message
- Body size limit — 8KB max request
- CSP allows only Google domains (Translate, Fonts, Maps)

### UI Design Philosophy
- Dark glassmorphism — `backdrop-filter: blur()` over `rgba` surfaces on `#07090F` base
- India flag saffron (`#FF9933`) as the primary accent — semantic, not decorative
- Dot-grid CSS texture + ambient radial glow (no images, keeps bundle tiny)
- 8px grid system with consistent spacing tokens
- WCAG AA compliant contrast ratios throughout
- Custom SVGs for every icon (no emoji, no generic icon fonts)
- Scroll-reveal animations via `IntersectionObserver` (respects `prefers-reduced-motion`)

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
# Copy .env and fill in your key
cp .env.example .env   # or create .env manually
# Edit .env: GEMINI_API_KEY=your_key_here
npm start
# Open http://localhost:8080
```

### Run Tests
```bash
# With server running:
npm test
```

### Docker (Cloud Run)
```bash
docker build -t voteguide-india .
docker run -p 8080:8080 --env-file .env voteguide-india
```

### Deploy to Cloud Run
```bash
# Build and push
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
├── server.js           # Express server + Gemini proxy + security middleware
├── package.json        # Dependencies + scripts (start, dev, test)
├── test.js             # 12-test suite (health, static, validation, AI, security)
├── Dockerfile          # Cloud Run containerization (Node 20 Alpine, non-root)
├── .dockerignore
├── .gitignore
├── .env                # NOT committed — GEMINI_API_KEY goes here
├── public/
│   ├── index.html      # SPA — semantic HTML5, ARIA, skip link, main landmark
│   ├── style.css       # Full design system (CSS custom properties, glassmorphism)
│   └── app.js          # Chat engine, markdown renderer, scroll reveal, Maps
└── README.md
```

---

## Assumptions

1. **India-first**: Content is India-specific (ECI, EVMs, NVSP, 1950 helpline). Not designed for other countries' election systems.
2. **Gemini API key required**: App degrades gracefully (shows error in chat) if `GEMINI_API_KEY` is not set — all static content (timeline, booth finder, knowledge base) still works.
3. **Polling station search**: Google Maps provides a visual search; official booth-level data is at nvsp.in, linked directly.
4. **2024 data**: Election statistics and results reflect the 18th Lok Sabha (2024). State election data varies.
5. **No user data stored**: Conversations are ephemeral (client-side memory only). No database, no logging of user queries.
6. **Translation accuracy**: Google Translate Element provides machine translation; technical election terms may vary in quality across languages.

---

## Evaluation Criteria Coverage

| Criterion | Implementation |
|---|---|
| **Code Quality** | ES modules throughout, clean server/client separation, env-based config, no hardcoded secrets |
| **Security** | `helmet` headers, rate limiting, input sanitization, body size cap, API key server-side only |
| **Efficiency** | Streaming AI responses, `compression` middleware, singleton Gemini client, static file caching |
| **Testing** | `test.js` — 12 tests covering health, static assets, validation edge cases, live AI, security headers |
| **Accessibility** | Skip-to-content link, `<main>` landmark, ARIA labels, focus management, `prefers-reduced-motion` |
| **Google Services** | Gemini 3.1 Flash Lite (AI), Google Translate (13 languages), Google Maps Embed, Google Fonts |

---

*Built for Prompt Wars 2025 · Powered by Gemini AI · Data from Election Commission of India*
