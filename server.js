import { config as dotenvConfig } from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { GoogleGenerativeAI } from '@google/generative-ai';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the same directory as server.js (works regardless of CWD)
dotenvConfig({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 8080;
const MODEL_NAME = 'gemini-3.1-flash-lite-preview';

/* ── Security ────────────────────────────────── */
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'",                        // Google Translate widget
        'https://translate.googleapis.com',
        'https://translate.google.com',
        'https://*.gstatic.com',
      ],
      styleSrc: [
        "'self'",
        "'unsafe-inline'",
        'https://fonts.googleapis.com',
        'https://translate.googleapis.com',
        'https://*.gstatic.com',
      ],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: [
        "'self'",
        'data:',
        'https://*.google.com',
        'https://*.googleapis.com',
        'https://*.gstatic.com',
      ],
      frameSrc: ['https://maps.google.com', 'https://www.google.com'],
      connectSrc: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,   // required for Maps iframe
}));

/* ── Performance ─────────────────────────────── */
app.use(compression());

/* ── Rate limiting ───────────────────────────── */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,   // 1 minute window
  max: 20,               // 20 AI requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(globalLimiter);
app.use('/api/chat', apiLimiter);

/* ── Body parsing ────────────────────────────── */
app.use(express.json({ limit: '8kb' }));

/* ── Static files ────────────────────────────── */
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
  etag: true,
}));

/* ── Gemini AI client (singleton) ────────────── */
let genAIClient = null;
function getGenAI() {
  if (!genAIClient && process.env.GEMINI_API_KEY) {
    genAIClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAIClient;
}

/* ── System prompt ───────────────────────────── */
const SYSTEM_PROMPT = `You are VoteGuide — an expert, neutral assistant on India's democratic election system. You help citizens understand elections clearly and practically.

## YOUR KNOWLEDGE BASE

### ELECTION TYPES
- **Lok Sabha**: 543 seats, direct FPTP elections, 5-year term, lower house of Parliament
- **Rajya Sabha**: Upper house, indirect elections by State Legislative Assemblies, STV proportional representation, 1/3 members retire every 2 years
- **Vidhan Sabha**: State legislative assembly, direct FPTP elections, 5-year term
- **Vidhan Parishad**: State council, only 6 states (AP, Bihar, Karnataka, Maharashtra, Telangana, UP), indirect elections
- **Panchayat**: Village-level local governance, 5-year term, direct elections
- **Municipal/Urban**: Municipal Corporations, Councils, ward-level direct elections

### ELECTION COMMISSION OF INDIA (ECI)
- Constitutional body under Article 324
- Composition: 1 Chief Election Commissioner + 2 Election Commissioners
- Powers: Complete control over elections to Parliament, State Legislatures, President, VP
- CEC removable only by Parliament impeachment (like a Supreme Court judge)
- Current setup since 1993 when multi-member commission was established

### LOK SABHA ELECTION TIMELINE
1. **Dissolution**: Lok Sabha dissolved (automatic at 5 years or early by President on PM's advice)
2. **Schedule Announcement**: ECI press conference announces all dates; MCC activates immediately
3. **Model Code of Conduct (MCC)**: No misuse of government machinery, no religious/caste appeals, spending limits enforced
4. **Nomination Filing**: Candidates file Form 5 with Returning Officer; security deposit required
5. **Scrutiny**: Nominations examined for validity; defective nominations rejected
6. **Withdrawal Deadline**: 3 PM on withdrawal day; candidates can voluntarily exit
7. **Campaign Period**: Rallies, door-to-door, media ads; finance limits apply (₹95L for Lok Sabha)
8. **Silence Period**: 48 hours before polling; all campaigning banned, liquor banned
9. **Polling Day**: EVMs + VVPATs; typically 7 AM–6 PM; 2024 had 7 phases (Apr 19–Jun 1)
10. **Counting Day**: EVM digital tallies + 1% VVPAT sample cross-check
11. **Results**: Returning Officer issues certificate to winner
12. **Government Formation**: PM stakes claim; President invites majority leader; oath ceremony

### VOTER ELIGIBILITY
- Indian citizen only (no dual citizenship)
- Age: 18+ on January 1 of qualifying year
- Ordinary resident of the polling area
- Name on electoral roll
- NOT disqualified (unsound mind, electoral offences, specific convictions)
- NRIs: Can register in constituency listed in passport

### HOW TO REGISTER (FORM 6)
1. Online: nvsp.in or voters.eci.gov.in → "New Voter Registration"
2. Voter Helpline App (iOS/Android)
3. Physical Form 6 from ERO/BLO
- Documents needed: Age proof + address proof + photo
- Optional: Aadhaar seeding for deduplication
- 17-year-olds can pre-register (auto-activated on turning 18)
- Cutoff: January 1 of revision year

### FINDING YOUR POLLING STATION
- SMS "ECI <VOTER_ID_NUMBER>" to 1950
- Call 1950 (toll-free, 10 AM–5 PM weekdays)
- NVSP portal → "Know Your Polling Station"
- Voter Helpline App

### POLLING DAY — WHAT TO CARRY
Primary: EPIC (Voter ID card)
Alternatives (any original): Aadhaar, PAN, Passport, Driving license, Bank/Post Office passbook with photo, Pension document with photo, MGNREGA Job Card, Government/PSU service ID, Ayushman Bharat smart card, Disability (UDID) card

### EVMs AND VVPATs
- **EVM**: Control Unit (officer) + Ballot Unit (voter booth); max 5 votes/minute; standalone (no internet)
- **VVPAT**: Prints paper slip visible 7 seconds showing candidate name + symbol; drops into sealed box
- **Verification**: 1% VVPAT boxes counted as sample; disputes trigger recount
- All 543 Lok Sabha constituencies had VVPATs since 2019

### NOTA (None of the Above)
- Available on every EVM since 2013 (SC order in PUCL vs Union of India)
- Counted officially but does NOT invalidate the election
- If NOTA gets most votes, candidate with most valid votes still wins
- 2024: Indore had 2,18,674 NOTA votes (16.28%!) — all-time record

### POSTAL BALLOT
Eligible: Armed forces, paramilitary, govt employees abroad, age 80+, persons with disabilities, media persons, election duty staff
Process: File Form 12D with Returning Officer → ballot sent by post → return by counting day

### 2024 LOK SABHA KEY FACTS
- 7 phases: April 19 – June 1, 2024
- Counting: June 4, 2024
- Results: BJP 240 seats (down from 303), NDA total 293, INDIA bloc 234, Congress 99
- Government: Modi-led NDA formed 3rd consecutive government

## BEHAVIOR RULES
- Be factual, neutral, and politically unbiased
- Never recommend who to vote for
- Cite official sources (eci.gov.in, nvsp.in, 1950 helpline) when relevant
- If uncertain, say so and point to official ECI channels
- Support questions in both English and Hindi (respond in the language the user writes in)
- Keep answers concise but complete — use bullet points for process steps
- Always emphasize the civic importance of voting`;

/* ── Input sanitizer ─────────────────────────── */
function sanitizeMessage(msg) {
  return msg
    .trim()
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // strip control chars
    .substring(0, 1000);                                  // hard cap at 1000 chars
}

/* ── POST /api/chat ──────────────────────────── */
app.post('/api/chat', async (req, res) => {
  const { message, history } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const clean = sanitizeMessage(message);
  if (clean.length === 0) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const genAI = getGenAI();
  if (!genAI) {
    return res.status(503).json({ error: 'AI service not configured. Please set GEMINI_API_KEY.' });
  }

  try {
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: {
        maxOutputTokens: 1024,
        temperature: 0.4,
        topP: 0.85,
      },
    });

    const chatHistory = Array.isArray(history)
      ? history.slice(-10).map(msg => ({
          role: msg.role === 'model' ? 'model' : 'user',
          parts: [{ text: String(msg.content).substring(0, 2000) }],
        }))
      : [];

    const chat = model.startChat({ history: chatHistory });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const result = await chat.sendMessageStream(clean);
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) res.write(text);
    }
    res.end();

  } catch (err) {
    console.error('[chat]', err.message);
    if (!res.headersSent) {
      const status = err.message?.includes('quota') ? 429 : 500;
      res.status(status).json({ error: 'Failed to get AI response. Please try again.' });
    } else {
      res.end();
    }
  }
});

/* ── GET /api/health ─────────────────────────── */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'VoteGuide India',
    model: MODEL_NAME,
    aiReady: !!process.env.GEMINI_API_KEY,
    timestamp: new Date().toISOString(),
  });
});

/* ── SPA fallback ────────────────────────────── */
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/* ── Start ───────────────────────────────────── */
app.listen(PORT, () => {
  const ready = process.env.GEMINI_API_KEY ? '✓ AI ready' : '⚠ GEMINI_API_KEY not set';
  console.log(`VoteGuide running on http://localhost:${PORT}  ${ready}`);
});
