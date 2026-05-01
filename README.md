# Constituent
### *Because every vote represents a voice.*

> **Hack2Skill PromptWars 2025 — Challenge Vertical: Election Process Assistant**

Constituent is an interactive, AI-powered civic education platform that helps every Indian citizen — regardless of language or technical literacy — understand the democratic election process, know their voter rights, and take confident action at the ballot box.

**Live Demo:** `https://constituent-XXXXXXXX-el.a.run.app` *(replace with your Cloud Run URL after deployment)*

---

## The Problem We're Solving

Over **970 million** registered voters participate in India's general elections, yet voter awareness about the election process, voter registration, EVM technology, and voter rights remains critically low. First-time voters often don't know how to register. Senior citizens don't know they can vote by postal ballot. Millions can't access information in their native language.

**Constituent bridges this gap.**

---

## What It Does

Constituent is a full-stack web application that acts as a 24/7 civic guide for Indian voters. Here's what a user can do:

| Feature | What It Does |
|---|---|
| 🧠 **AI Election Assistant** | Ask any question about Indian elections in plain English (or Hindi, Tamil, Bengali...) and get an instant, factually grounded answer powered by Gemini AI |
| 📅 **Interactive Timeline** | Walk through the complete 10-step Lok Sabha election process with animated, scroll-revealed explanations |
| 📍 **Polling Booth Finder** | Locate your polling station using 4 official methods — SMS, call, web portal, or mobile app |
| 🔊 **Text-to-Speech** | Have the entire page read aloud in the user's active language using Gemini 2.5 Flash TTS |
| 🌐 **13-Language Support** | Translate the full application into Hindi, Bengali, Telugu, Tamil, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Urdu, and Assamese |
| 📚 **Knowledge Base** | Dedicated, ECI-verified explainers on EVM security, MCC, NOTA, Postal Ballots, and 2024 results |

---

## Google Services Used

| Service | Role in the Application |
|---|---|
| **Gemini 3.1 Flash Lite** (`gemini-3.1-flash-lite-preview`) | Core conversational AI — answers election queries with factual accuracy and political neutrality |
| **Gemini 2.5 Flash TTS** (`gemini-2.5-flash-preview-tts`) | Reads the entire page and AI responses aloud using the Aoede voice, supporting multilingual output |
| **Google Translate Element API** | Full-page translation into 13 Indian languages — no API key required |
| **Google Fonts (Inter)** | Clean, modern typography throughout the UI |

---

## Chosen Vertical

**Civic Tech / Government Services**

The application empowers Indian voters by making the full democratic participation lifecycle — from registration to result — understandable, accessible, and actionable for every citizen, including those with low digital literacy, physical disabilities, or language barriers.

---

## Approach & Solution Design

### AI Architecture

The Gemini 3.1 Flash Lite model is configured with a comprehensive, structured system prompt that functions as an internal knowledge base. This includes:
- All six election types (Lok Sabha, Rajya Sabha, Vidhan Sabha, Panchayat, Municipal)
- ECI composition and constitutional powers (Article 324)
- Complete 10-step Lok Sabha election timeline with legal triggers
- Voter eligibility and registration process (Form 6, NVSP, BLO)
- Polling day documentation requirements (EPIC + 12 alternatives)
- EVM and VVPAT technical architecture and security
- NOTA history and statistics including the 2024 Indore record
- Postal ballot eligibility and application process (Form 12D)
- Full 2024 Lok Sabha election results and political context

Model parameters are tuned for civic content: `temperature: 0.4` and `topP: 0.85` to keep responses factual and consistent, never opinionated.

### Smart TTS Pipeline

The TTS endpoint accepts a language code alongside the text. When a user has activated a translation via Google Translate, the server detects the active language from the browser cookie and prepends a natural-language instruction to the TTS prompt — so Gemini 2.5 Flash TTS speaks *in the translated language*, not in English. This creates a seamless multilingual voice experience without any additional APIs.

PCM audio (`audio/L16;rate=24000`) returned as base64 is decoded entirely in the browser using the Web Audio API — no external audio libraries, zero extra dependencies.

---

## Evaluation Focus Areas

### ✅ Code Quality
- Clean **ES Module** architecture with a hard separation between the Express server (`server.js`), HTML structure (`index.html`), design system (`style.css`), and application logic (`app.js`)
- All secrets are environment-variable driven via `dotenv` — no hardcoded values anywhere
- Single-responsibility functions, consistent naming conventions, and full inline documentation
- No unnecessary dependencies — the `package.json` has exactly the libraries the app needs

### ✅ Security
- **`helmet`** middleware enforces a strict Content Security Policy, HSTS, X-Frame-Options, X-Content-Type-Options, and 5 other security headers
- **`express-rate-limit`** enforces: 20 requests/min on `/api/chat`, 60 requests/min on `/api/tts`, 120 global requests/min per IP — protecting against API key abuse
- All user input is **sanitized** (strips control characters, hard cap at 1000 chars) before reaching Gemini
- **Request body size is capped at 8KB** to prevent payload flooding
- The `GEMINI_API_KEY` lives exclusively on the server — never shipped to the client's browser

### ✅ Efficiency
- **Streaming AI responses** via `ReadableStream` — the user sees the first token in under a second instead of waiting for the full response
- **`compression` middleware** gzip-compresses all HTTP responses
- **Static asset caching** (`max-age: 1d` in production)
- A **singleton Gemini client** (`getGenAI()`) avoids re-instantiating the SDK on every request
- **Zero JavaScript framework** on the frontend — the entire UI is 13KB of vanilla ES6, no runtime overhead

### ✅ Testing
A dedicated `test.js` suite (run with `npm test`) validates the full application surface:
- ✓ Health endpoint returns correct service metadata and model names
- ✓ Static assets (`/`, `/style.css`, `/app.js`) return HTTP 200
- ✓ Chat endpoint validates missing, empty, non-string, and oversized payloads
- ✓ TTS endpoint validates missing and empty text inputs
- ✓ Security headers (`X-Content-Type-Options`, `Content-Security-Policy`) are present on every response
- ✓ Live Gemini AI test (if `GEMINI_API_KEY` is set) — verifies that a real query returns a non-empty streamed response

### ✅ Accessibility
- **Skip-to-content link** — the first interactive element on the page for keyboard users
- Full **`<main>` landmark** and ARIA roles (`role="banner"`, `role="navigation"`, `role="log"`, `aria-live="polite"`)
- Every button and interactive control has an explicit `aria-label`
- **Text-to-Speech** in the Accessibility dropdown reads the entire page aloud, with visual highlights following the audio
- **Keyboard-first navigation** — the dropdown closes on `Escape`, focus is managed after panel close
- **Google Translate** integration ensures the app is usable by speakers of 13 Indian languages who cannot read English

### ✅ Google Services Integration
Four distinct Google services are meaningfully integrated into the core user experience — not as add-ons, but as foundational pillars:
1. The chat feature **cannot exist** without Gemini 3.1 Flash Lite
2. The TTS feature **cannot exist** without Gemini 2.5 Flash TTS
3. The language support **cannot exist** without Google Translate
4. The premium typography **relies on** Google Fonts (Inter)

---

## Project Structure

```
election-assistant/
├── server.js           # Express server — Gemini proxy, rate limiting, security
├── package.json        # Dependencies and scripts
├── test.js             # Full test suite (run with: npm test)
├── Dockerfile          # Production container for Google Cloud Run
├── .gitignore
├── .env                # NOT committed — GEMINI_API_KEY goes here
└── public/
    ├── index.html      # Semantic HTML5 SPA — ARIA, skip link, landmarks
    ├── style.css       # Dark glassmorphism design system (CSS custom properties)
    └── app.js          # Chat engine, TTS pipeline, accessibility, scroll-reveal
```

---

## How to Run Locally

### Prerequisites
- Node.js 18+
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Setup
```bash
# 1. Clone the repository
git clone <your-repo-url>
cd election-assistant

# 2. Install dependencies
npm install

# 3. Create your environment file
echo "GEMINI_API_KEY=your_key_here" > .env

# 4. Start the development server
npm run dev

# 5. Open in browser
# http://localhost:8080
```

### Run Tests
```bash
# With the server running in a separate terminal:
npm test
```

---

## Deploy to Google Cloud Run

This application ships with a production-ready `Dockerfile` and is designed for zero-config deployment on Google Cloud Run.

### Prerequisites
- A Google Cloud project with billing enabled
- [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install) installed and authenticated
- Cloud Run API and Cloud Build API enabled in your project

### Step-by-Step Deployment

**Step 1 — Authenticate and set your project**
```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

**Step 2 — Enable the required APIs**
```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com
```

**Step 3 — Build and push the Docker image using Cloud Build**
```bash
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/constituent .
```
> This uses Google Cloud Build to build your Docker image remotely and push it to Container Registry — no local Docker required.

**Step 4 — Deploy to Cloud Run**
```bash
gcloud run deploy constituent \
  --image gcr.io/YOUR_PROJECT_ID/constituent \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_api_key_here \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 3
```
> - `--region asia-south1` = Mumbai region (lowest latency for Indian users)
> - `--allow-unauthenticated` = makes the app publicly accessible
> - `--min-instances 0` = scales to zero when idle (free tier friendly)

**Step 5 — Get your live URL**
```bash
gcloud run services describe constituent \
  --region asia-south1 \
  --format "value(status.url)"
```

Your application is now live at a URL like `https://constituent-XXXXXXXX-el.a.run.app`.

### Optional: Redeploy on Code Changes
```bash
# Rebuild and redeploy in one command
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/constituent . && \
gcloud run deploy constituent \
  --image gcr.io/YOUR_PROJECT_ID/constituent \
  --region asia-south1
```

---

## Assumptions

1. **India-first**: All content is India-specific (ECI, EVMs, NVSP, 1950 helpline). Not designed for other countries' election systems.
2. **Gemini API key required for AI features**: The static content (timeline, knowledge base, polling booth links) works without a key. Only the chat and TTS endpoints require `GEMINI_API_KEY`.
3. **Polling station search**: Redirects to the official ECI portal (`electoralsearch.eci.gov.in`) — no paid Maps API required, ensuring 100% accurate official data.
4. **2024 data**: Election statistics and results reflect the 18th Lok Sabha (2024).
5. **No user data stored**: All conversations are ephemeral (client-side memory only). No database, no user tracking, no logging of queries.
6. **Translation quality**: Google Translate provides high-quality machine translation; highly technical election terms may vary slightly in quality across languages.

---

## Tech Stack Summary

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Server | Express.js |
| AI / LLM | Google Gemini (`@google/generative-ai`) |
| Security | Helmet, express-rate-limit |
| Performance | compression, streaming responses |
| Frontend | Vanilla HTML5 / CSS3 / ES6 JS |
| Typography | Google Fonts — Inter |
| Translation | Google Translate Element API |
| Deployment | Docker + Google Cloud Run |
| Testing | Node.js built-in `assert` module |

---

*Built for Prompt Wars 2025 · Powered by Gemini AI · Data sourced from the Election Commission of India*
