# Constituent

**Because every vote represents a voice.**

An interactive AI-powered assistant to help Indian citizens understand the election process, timelines, voter rights, and democratic participation.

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
- Supports English + Hindi + all major Indian languages (responds in the user's language)
- Server-side API proxy — key never exposed to client

### Text-to-Speech (Gemini 2.5 Flash TTS)
- Reads the last AI response aloud using `gemini-2.5-flash-preview-tts`
- Voice: Aoede (natural, conversational)
- Language-aware: follows active page translation (speaks in the translated language)
- PCM audio decoded in-browser via Web Audio API (no external audio library)
- Toggle button in the accessibility panel — starts and stops playback

### Page Translation (Google Translate Element)
- Translate entire page into 13 Indian languages: Hindi, Bengali, Telugu, Tamil, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Urdu, Assamese
- Powered by Google Translate Element API (free, no key required)
- Integrated into the accessibility dropdown in the navigation header

### Interactive Election Timeline
- Visual 10-step Lok Sabha election process
- Each stage explained with context: Dissolution → Government Formation
- Custom SVG icons, animated scroll reveal
- Key tags (MCC, VVPAT, spend limits, etc.)

### Polling Station Finder
- Search by name/voter ID — redirects to the official ECI electoral search portal
- No paid API required — links directly to `electoralsearch.eci.gov.in`
- Four official contact methods: SMS 1950, Call 1950, NVSP Portal, Voter Helpline App

### Knowledge Base
- ECI structure and powers (Article 324)
- Model Code of Conduct explained
- NOTA history and impact (2024 Indore record)
- Postal ballot eligibility and process
- EVM security and VVPAT verification
- 2024 Lok Sabha results and context

---

## Google Services Used

| Service | Model / API | How Used |
|---|---|---|
| **Gemini 3.1 Flash Lite** | `gemini-3.1-flash-lite-preview` | AI election assistant chat |
| **Gemini 2.5 Flash TTS** | `gemini-2.5-flash-preview-tts` | Text-to-speech for AI responses |
| **Google Translate Element API** | — | Full-page translation into 13 Indian languages |
| **Google Fonts (Inter)** | — | Typography across the entire UI |

---

## Architecture

```
Browser (Vanilla HTML / CSS / ES Module JS)
    │
    ├─ POST /api/chat  →  Express proxy  →  Gemini 3.1 Flash Lite
    │                     (streams back text chunks)
    │
    ├─ POST /api/tts   →  Express proxy  →  Gemini 2.5 Flash TTS
    │                     (returns base64 PCM audio)
    │
    ├─ GET  /api/health →  JSON status
    │
    └─ Static assets served by Express
```

The server acts as a secure proxy — `GEMINI_API_KEY` is loaded from `.env` at the directory level of `server.js` using `dotenv`, and is never sent to the client.

### AI System Design

**Chat — `gemini-3.1-flash-lite-preview`**

Receives a comprehensive system prompt containing:
- All election types and their processes
- ECI composition and powers (Article 324)
- Complete 10-step Lok Sabha timeline
- Voter eligibility criteria
- Registration methods (NVSP, Form 6, BLO, Voter Helpline App)
- Polling day documents (EPIC + 12 alternatives)
- EVM and VVPAT technical explanation
- NOTA history and statistics
- Postal ballot eligibility and Form 12D process
- 2024 Lok Sabha results

Model parameters: `temperature: 0.4`, `topP: 0.85`, `maxOutputTokens: 1024` — tuned for factual, concise civic information.

The model is instructed to be factually accurate, politically neutral, and to always reference official ECI channels (eci.gov.in, nvsp.in, 1950 helpline).

**TTS — `gemini-2.5-flash-preview-tts`**

- Voice: `Aoede` (prebuilt)
- Returns `audio/L16;rate=24000` PCM data as base64
- Client decodes: `Int16Array` → `Float32Array` (÷32768) → `AudioBuffer` → `AudioBufferSourceNode`
- Language hint prepended to the TTS prompt when a non-English translation is active

### Security Layers
- `helmet` — CSP, HSTS, X-Content-Type-Options, and 6 other security headers
- `express-rate-limit` — 20 chat requests/min, 10 TTS requests/min, 120 global requests/min per IP
- Input sanitization — strips control characters, hard cap at 1000 chars per message
- Body size limit — 8KB max request
- CSP allows only Google domains (Translate, Fonts, gstatic)

### UI Design Philosophy
- Dark glassmorphism — `backdrop-filter: blur()` over `rgba` surfaces on `#07090F` base
- Indian tricolor: Saffron `#FF9933` (primary accent), White (text), Green `#138808` (secondary)
- Dot-grid CSS texture + ambient radial glow (no images, keeps bundle tiny)
- 8px grid system with consistent CSS custom property tokens
- Custom SVGs for every icon (no emoji, no generic icon fonts)
- Scroll-reveal animations via `IntersectionObserver`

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
# Create .env and fill in your key
echo "GEMINI_API_KEY=your_key_here" > .env
npm start
# Open http://localhost:8080
```

### Run Tests
```bash
# With server running on port 8080:
npm test
```

### Deploy to Cloud Run
```bash
# Build and push
gcloud builds submit --tag gcr.io/YOUR_PROJECT/constituent

# Deploy
gcloud run deploy constituent \
  --image gcr.io/YOUR_PROJECT/constituent \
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
├── test.js             # Test suite (health, static, chat validation, TTS validation, security)
├── .gitignore
├── .env                # NOT committed — GEMINI_API_KEY goes here
├── public/
│   ├── index.html      # SPA — semantic HTML5, ARIA, skip link, main landmark
│   ├── style.css       # Full design system (CSS custom properties, glassmorphism)
│   └── app.js          # Chat engine, TTS, accessibility dropdown, markdown renderer
└── README.md
```

---

## Assumptions

1. **India-first**: Content is India-specific (ECI, EVMs, NVSP, 1950 helpline). Not designed for other countries' election systems.
2. **Gemini API key required**: App degrades gracefully (shows error in chat) if `GEMINI_API_KEY` is not set — all static content (timeline, polling booth redirect, knowledge base) still works.
3. **Polling station search**: Redirects to the official ECI portal (`electoralsearch.eci.gov.in`) — no paid Maps API required.
4. **2024 data**: Election statistics and results reflect the 18th Lok Sabha (2024). State election data varies.
5. **No user data stored**: Conversations are ephemeral (client-side memory only). No database, no logging of user queries.
6. **Translation accuracy**: Google Translate Element provides machine translation; technical election terms may vary in quality across languages.

---

## Evaluation Criteria Coverage

| Criterion | Implementation |
|---|---|
| **Code Quality** | ES modules, clean server/client separation, env-based config, no hardcoded secrets |
| **Security** | `helmet` headers, rate limiting, input sanitization, body size cap, API key server-side only |
| **Efficiency** | Streaming AI responses, `compression` middleware, singleton Gemini client, static file caching |
| **Testing** | `test.js` covering health (model name assertions), static assets, chat/TTS validation, security headers |
| **Accessibility** | Skip-to-content, `<main>` landmark, ARIA labels, focus management, TTS readout, page translation |
| **Google Services** | Gemini 3.1 Flash Lite (chat), Gemini 2.5 Flash TTS (voice), Google Translate (13 languages), Google Fonts |

---

*Built for Prompt Wars 2025 · Powered by Gemini AI · Data from Election Commission of India*
