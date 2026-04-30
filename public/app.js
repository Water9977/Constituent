/* VoteGuide India — Client-side application */

const chatWindow = document.getElementById('chatWindow');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const chatEmpty = document.getElementById('chatEmpty');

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

/* ── Quick prompt trigger ────────────────────── */

function triggerQuickPrompt(btn) {
  const prompt = btn.dataset.prompt;
  if (!prompt) return;
  chatInput.value = prompt;
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
  document.getElementById('chat').scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => sendMessage(), 400);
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
  label.textContent = role === 'user' ? 'You' : 'VoteGuide AI';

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
  label.textContent = 'VoteGuide AI';

  const indicator = document.createElement('div');
  indicator.className = 'typing-indicator';
  indicator.setAttribute('aria-label', 'AI is typing');
  indicator.innerHTML = `
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
  `;

  wrapper.appendChild(label);
  wrapper.appendChild(indicator);
  chatWindow.appendChild(wrapper);
  scrollChatToBottom();
  return wrapper;
}

function scrollChatToBottom() {
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

/* ── Minimal Markdown renderer ───────────────── */

function renderMarkdown(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h4 style="font-size:13px;font-weight:700;margin:10px 0 4px;letter-spacing:-0.01em">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 style="font-size:14px;font-weight:700;margin:12px 0 4px;letter-spacing:-0.01em">$1</h3>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])(.+)$/gm, (m) => {
      if (m.startsWith('<')) return m;
      return `<p>${m}</p>`;
    })
    .replace(/<p><\/p>/g, '');
}

/* ── Polling station search ──────────────────── */

function searchPollingStation() {
  const input = document.getElementById('locationInput');
  const query = input ? input.value.trim() : '';

  if (!query) {
    input && input.focus();
    return;
  }

  const searchQuery = encodeURIComponent(query + ' polling station India');
  const embedUrl = `https://maps.google.com/maps?q=${searchQuery}&output=embed`;

  const placeholder = document.getElementById('mapPlaceholder');
  const iframe = document.getElementById('mapsEmbed');

  if (placeholder) placeholder.style.display = 'none';
  if (iframe) {
    iframe.src = embedUrl;
    iframe.style.display = 'block';
  }
}

document.getElementById('locationInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchPollingStation();
});

/* ── Smooth section reveal on scroll ─────────── */

const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -40px 0px',
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

document.querySelectorAll('.timeline-item, .learn-card, .quick-card, .method-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(16px)';
  el.style.transition = 'opacity 400ms ease, transform 400ms ease';
  observer.observe(el);
});

/* ── Accessibility: skip to content ─────────── */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !e.shiftKey && document.activeElement === document.body) {
    const firstFocusable = document.querySelector('a[href], button:not([disabled])');
    if (firstFocusable) firstFocusable.focus();
  }
});
