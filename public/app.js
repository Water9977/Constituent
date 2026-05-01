/* Constituent — Client-side application */

const chatWindow  = document.getElementById('chatWindow');
const chatInput   = document.getElementById('chatInput');
const sendBtn     = document.getElementById('sendBtn');
const chatEmpty   = document.getElementById('chatEmpty');

let conversationHistory = [];

/* ── Auto-resize textarea ────────────────────── */

chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
});

chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

/* ── Quick cards: fill + auto-send ──────────── */

function triggerQuickPrompt(btn) {
  const prompt = btn.dataset.prompt;
  if (!prompt) return;
  chatInput.value = prompt;
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
  document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => sendMessage(), 400);
}

/* ── Learn cards: fill only, user presses send ─ */

function fillPrompt(btn) {
  const prompt = btn.dataset.prompt;
  if (!prompt) return;
  chatInput.value = prompt;
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
  document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
  chatInput.focus();
}

/* ── Send message ────────────────────────────── */

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text || sendBtn.disabled) return;

  if (chatEmpty) chatEmpty.style.display = 'none';

  appendMessage('user', text);
  conversationHistory.push({ role: 'user', content: text });

  chatInput.value = '';
  chatInput.style.height = 'auto';
  sendBtn.disabled = true;

  const typingEl = appendTyping();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: conversationHistory.slice(-10),
      }),
    });

    typingEl.remove();

    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Request failed' }));
      appendMessage('ai', `Sorry, I ran into an issue: ${err.error || 'Please try again.'}`);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let aiText = '';
    const aiMsgEl = appendMessage('ai', '');
    const bubbleEl = aiMsgEl.querySelector('.msg-bubble');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      aiText += chunk;
      bubbleEl.innerHTML = renderMarkdown(aiText);
      scrollChatToBottom();
    }

    conversationHistory.push({ role: 'model', content: aiText });

  } catch (err) {
    typingEl.remove();
    appendMessage('ai', 'Connection error. Please check your network and try again.');
    console.error('Chat error:', err);
  } finally {
    sendBtn.disabled = false;
    chatInput.focus();
  }
}

/* ── DOM helpers ─────────────────────────────── */

function appendMessage(role, text) {
  const wrapper = document.createElement('div');
  wrapper.className = `chat-msg chat-msg--${role}`;

  const label = document.createElement('div');
  label.className = 'msg-label';
  label.textContent = role === 'user' ? 'You' : 'Constituent AI';

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.innerHTML = text ? renderMarkdown(text) : '';

  wrapper.appendChild(label);
  wrapper.appendChild(bubble);
  chatWindow.appendChild(wrapper);
  scrollChatToBottom();
  return wrapper;
}

function appendTyping() {
  const wrapper = document.createElement('div');
  wrapper.className = 'chat-msg chat-msg--ai';

  const label = document.createElement('div');
  label.className = 'msg-label';
  label.textContent = 'Constituent AI';

  const indicator = document.createElement('div');
  indicator.className = 'typing-indicator';
  indicator.setAttribute('aria-label', 'AI is thinking');
  indicator.innerHTML = `<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>`;

  wrapper.appendChild(label);
  wrapper.appendChild(indicator);
  chatWindow.appendChild(wrapper);
  scrollChatToBottom();
  return wrapper;
}

function scrollChatToBottom() {
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

/* ── Minimal markdown renderer ───────────────── */

function renderMarkdown(text) {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h4 style="font-size:13px;font-weight:700;margin:10px 0 4px;letter-spacing:-0.01em">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 style="font-size:14px;font-weight:700;margin:12px 0 4px;letter-spacing:-0.01em">$1</h3>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])(.+)$/gm, m => m.startsWith('<') ? m : `<p>${m}</p>`)
    .replace(/<p><\/p>/g, '');
}

/* ── Polling station search → ECI portal ─────── */

function searchPollingStation() {
  const input = document.getElementById('locationInput');
  const query = input ? input.value.trim() : '';
  if (!query) { input?.focus(); return; }

  // Open the official ECI electoral search in a new tab
  const url = `https://electoralsearch.eci.gov.in/`;
  const resultDiv = document.getElementById('boothResult');
  if (resultDiv) {
    resultDiv.innerHTML = `
      <div class="booth-redirect">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="8" stroke="#138808" stroke-width="1.4"/>
          <path d="M6 10l3 3 5-5" stroke="#138808" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <p>Opening official ECI Electoral Search for <strong>${query}</strong>…</p>
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Open ECI Portal →</a>
      </div>`;
    resultDiv.style.display = 'block';
  }
  window.open(url, '_blank', 'noopener');
}

document.getElementById('locationInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') searchPollingStation();
});

/* ── Accessibility dropdown ──────────────────── */

const a11yToggle  = document.getElementById('a11yToggle');
const a11yPanel   = document.getElementById('a11yPanel');

if (a11yToggle && a11yPanel) {
  a11yToggle.addEventListener('click', () => {
    const open = !a11yPanel.hidden;
    a11yPanel.hidden = open;
    a11yToggle.setAttribute('aria-expanded', String(!open));
  });

  // Close when clicking outside
  document.addEventListener('click', e => {
    if (!a11yToggle.contains(e.target) && !a11yPanel.contains(e.target)) {
      a11yPanel.hidden = true;
      a11yToggle.setAttribute('aria-expanded', 'false');
    }
  });

  // Close on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !a11yPanel.hidden) {
      a11yPanel.hidden = true;
      a11yToggle.setAttribute('aria-expanded', 'false');
      a11yToggle.focus();
    }
  });
}

/* ── TTS — Gemini 2.5 Flash TTS ─────────────── */

let ttsCtx = null;
let ttsSource = null;
let ttsPlaying = false;

function getAudioCtx() {
  if (!ttsCtx) ttsCtx = new (window.AudioContext || window.webkitAudioContext)();
  return ttsCtx;
}

function getCurrentLang() {
  const cookie = document.cookie.split(';').find(c => c.trim().startsWith('googtrans='));
  if (cookie) {
    const parts = decodeURIComponent(cookie.trim().split('=')[1]).split('/');
    return parts[parts.length - 1] || 'en';
  }
  return 'en';
}

function setTTSPlaying(active) {
  ttsPlaying = active;
  const btn = document.getElementById('ttsBtn');
  const icon = document.getElementById('ttsIcon');
  const label = document.getElementById('ttsLabel');
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(active));
  if (icon) icon.style.color = active ? 'var(--accent)' : '';
  if (label) label.textContent = active ? 'Stop Reading' : 'Read Last Response';
}

function stopTTS() {
  if (ttsSource) { try { ttsSource.stop(); } catch (_) {} ttsSource = null; }
  setTTSPlaying(false);
}

async function handleTTS() {
  if (ttsPlaying) { stopTTS(); return; }

  // Get the last AI response text
  const bubbles = chatWindow?.querySelectorAll('.chat-msg--ai .msg-bubble');
  const lastBubble = bubbles?.[bubbles.length - 1];
  const text = lastBubble
    ? (lastBubble.textContent || '').trim().substring(0, 500)
    : 'Welcome to Constituent. Your guide to understanding Indian democracy. Ask me anything about elections, voter registration, or the democratic process.';

  if (!text) return;

  setTTSPlaying(true);

  try {
    const lang = getCurrentLang();
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, languageCode: lang }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'TTS request failed');
    }

    const { audio, mimeType } = await res.json();

    // Decode base64 to bytes
    const binary = atob(audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const ctx = getAudioCtx();

    // Handle PCM (L16) audio returned by Gemini TTS
    if (mimeType?.includes('L16') || mimeType?.includes('pcm')) {
      const rate = parseInt(mimeType.match(/rate=(\d+)/)?.[1] || '24000', 10);
      const pcm = new Int16Array(bytes.buffer);
      const floats = new Float32Array(pcm.length);
      for (let i = 0; i < pcm.length; i++) floats[i] = pcm[i] / 32768.0;

      const buf = ctx.createBuffer(1, floats.length, rate);
      buf.copyToChannel(floats, 0);

      ttsSource = ctx.createBufferSource();
      ttsSource.buffer = buf;
      ttsSource.connect(ctx.destination);
      ttsSource.onended = () => setTTSPlaying(false);
      ttsSource.start();
    } else {
      // Fallback: try standard audio decode
      ctx.decodeAudioData(bytes.buffer.slice(0), buf => {
        ttsSource = ctx.createBufferSource();
        ttsSource.buffer = buf;
        ttsSource.connect(ctx.destination);
        ttsSource.onended = () => setTTSPlaying(false);
        ttsSource.start();
      }, () => { throw new Error('Audio decode failed'); });
    }

  } catch (err) {
    console.error('TTS error:', err.message);
    setTTSPlaying(false);
    const label = document.getElementById('ttsLabel');
    if (label) {
      const prev = label.textContent;
      label.textContent = 'TTS unavailable';
      setTimeout(() => { if (label) label.textContent = prev; }, 2500);
    }
  }
}

document.getElementById('ttsBtn')?.addEventListener('click', handleTTS);

/* ── Scroll reveal ───────────────────────────── */

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.timeline-item, .learn-card, .quick-card, .method-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(16px)';
  el.style.transition = 'opacity 400ms ease, transform 400ms ease';
  observer.observe(el);
});
