/**
 * Constituent — Basic Test Suite
 * Run: node test.js
 * Requires server running on PORT (default 8080)
 */

import 'dotenv/config';
import assert from 'node:assert/strict';

const BASE = `http://localhost:${process.env.PORT || 8080}`;
let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗  ${name}`);
    console.error(`     ${err.message}`);
    failed++;
  }
}

/* ── Health endpoint ─────────────────────────── */
console.log('\n── Health ──────────────────────────────────');

await test('GET /api/health returns 200', async () => {
  const res = await fetch(`${BASE}/api/health`);
  assert.equal(res.status, 200);
});

await test('Health body has required fields', async () => {
  const res = await fetch(`${BASE}/api/health`);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'Constituent');
  assert.equal(body.chatModel, 'gemini-3.1-flash-lite-preview');
  assert.equal(body.ttsModel, 'gemini-2.5-flash-preview-tts');
  assert.equal(typeof body.timestamp, 'string');
  assert.equal(typeof body.aiReady, 'boolean');
});

/* ── Static files ────────────────────────────── */
console.log('\n── Static ──────────────────────────────────');

await test('GET / returns HTML', async () => {
  const res = await fetch(`${BASE}/`);
  assert.equal(res.status, 200);
  const ct = res.headers.get('content-type') || '';
  assert.ok(ct.includes('html'), `expected html, got ${ct}`);
});

await test('GET /style.css returns CSS', async () => {
  const res = await fetch(`${BASE}/style.css`);
  assert.equal(res.status, 200);
});

await test('GET /app.js returns JS', async () => {
  const res = await fetch(`${BASE}/app.js`);
  assert.equal(res.status, 200);
});

/* ── Chat endpoint validation ────────────────── */
console.log('\n── Chat validation ─────────────────────────');

await test('POST /api/chat with no body returns 400', async () => {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

await test('POST /api/chat with empty message returns 400', async () => {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: '   ' }),
  });
  assert.equal(res.status, 400);
});

await test('POST /api/chat with non-string message returns 400', async () => {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 12345 }),
  });
  assert.equal(res.status, 400);
});

await test('POST /api/chat with oversized body returns 413', async () => {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'x'.repeat(12_000) }),
  });
  assert.ok([400, 413].includes(res.status), `expected 400 or 413, got ${res.status}`);
});

/* ── Chat live (only if API key set) ─────────── */
if (process.env.GEMINI_API_KEY) {
  console.log('\n── Chat live (AI) ──────────────────────────');

  await test('POST /api/chat returns streamed text for valid query', async () => {
    const res = await fetch(`${BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What is Lok Sabha? Answer in one sentence.' }),
    });
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.ok(text.length > 10, 'Expected non-empty AI response');
  });
} else {
  console.log('\n── Chat live skipped (GEMINI_API_KEY not set) ──');
}

/* ── TTS endpoint validation ─────────────────── */
console.log('\n── TTS validation ──────────────────────────');

await test('POST /api/tts with no body returns 400', async () => {
  const res = await fetch(`${BASE}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

await test('POST /api/tts with empty text returns 400', async () => {
  const res = await fetch(`${BASE}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '   ' }),
  });
  assert.equal(res.status, 400);
});

/* ── Security headers ────────────────────────── */
console.log('\n── Security headers ────────────────────────');

await test('Response includes X-Content-Type-Options', async () => {
  const res = await fetch(`${BASE}/`);
  assert.ok(res.headers.get('x-content-type-options'), 'Missing X-Content-Type-Options');
});

await test('Response includes Content-Security-Policy', async () => {
  const res = await fetch(`${BASE}/`);
  assert.ok(res.headers.get('content-security-policy'), 'Missing Content-Security-Policy');
});

/* ── Summary ─────────────────────────────────── */
console.log(`\n── Results ─────────────────────────────────`);
console.log(`   Passed: ${passed}`);
console.log(`   Failed: ${failed}`);
console.log('');
if (failed > 0) process.exit(1);
