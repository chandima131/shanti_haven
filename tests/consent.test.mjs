import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

// Run the real TypeScript modules without a second test framework or build output.
function moduleUrl(path, imports = {}) {
  let source = readFileSync(new URL(path, import.meta.url), 'utf8');
  for (const [specifier, url] of Object.entries(imports)) source = source.replaceAll(`from '${specifier}'`, `from '${url}'`);
  const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  return `data:text/javascript;base64,${Buffer.from(output).toString('base64')}`;
}
const consentUrl = moduleUrl('../app/lib/consent.ts');
const emailUrl = moduleUrl('../app/lib/email.ts');
const rendererUrl = moduleUrl('../app/lib/consent-email.ts', { './consent': consentUrl });
const routeUrl = moduleUrl('../app/api/consent/route.ts', { '../../lib/consent': consentUrl, '../../lib/consent-email': rendererUrl, '../../lib/email': emailUrl });
const { validateConsent, CONSENT_VERSION, healthQuestions, discussedInformation, acknowledgements } = await import(consentUrl);
const { consentEmail } = await import(rendererUrl);
const { POST } = await import(routeUrl);

const valid = () => ({
  version: CONSENT_VERSION, submissionId: '3a28a284-9cd8-4f0d-a3e0-1eae87501d42', name: 'Test Client',
  email: 'test@example.com', phone: '01614574609', appointmentDate: '', areas: ['Legs'], purposes: ['Wellness / recovery'], otherPurpose: '',
  health: healthQuestions.map(() => 'no'), healthDetails: '', discussed: discussedInformation.map(() => true), acknowledgements: acknowledgements.map(() => true),
  clinicalPhotos: false, marketingPhotos: false, photographyDeclined: false, dataConsent: true, signatureConsent: true, signature: 'Test Client',
});
const request = (body, origin = 'https://shantihaven.co.uk') => new Request('https://shantihaven.co.uk/api/consent', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body),
});

test('complete form is valid without optional photos or appointment date', () => {
  assert.equal(validateConsent(valid()).clinicalPhotos, false);
});
test('every health answer, disclosure, signature and acknowledgement is validated', () => {
  const cases = [
    { health: [] }, { health: healthQuestions.map(() => 'maybe') },
    { health: healthQuestions.map(() => 'yes'), healthDetails: '' },
    { signature: 'Someone Else' }, { signatureConsent: false }, { dataConsent: false },
    { acknowledgements: acknowledgements.map(() => false) }, { discussed: [] },
    { areas: [] }, { purposes: ['Other'], otherPurpose: '' }, { areas: ['Unknown area'] },
    { marketingPhotos: true, clinicalPhotos: false }, { photographyDeclined: true, clinicalPhotos: true }, { photographyDeclined: 'yes' }, { version: 'old' },
    { email: 'invalid' }, { phone: 'abc' }, { appointmentDate: '2026-02-31' },
    { healthDetails: 'x'.repeat(3001) }, { submissionId: 'invalid' },
  ];
  for (const changes of cases) assert.throws(() => validateConsent({ ...valid(), ...changes }), JSON.stringify(changes));
});
test('email includes every answer, declaration, signature and safe escaped notes', () => {
  const data = validateConsent({ ...valid(), healthDetails: '<img src=x onerror=alert(1)>' });
  const html = consentEmail(data, '2026-12-05T12:00:00.000Z');
  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img'));
  for (const item of [CONSENT_VERSION, data.signature, data.submissionId, '2026-12-05T12:00:00.000Z', ...healthQuestions, ...acknowledgements]) {
    const escaped = item.replaceAll('&', '&amp;').replaceAll("'", '&#039;');
    assert.ok(html.includes(escaped), item);
  }
  assert.equal((html.match(/NOT AGREED/g) || []).length, 2);
});
test('route rejects missing consent, cross-origin requests, invalid JSON and oversized bodies', async () => {
  assert.equal((await POST(request({ ...valid(), signatureConsent: false }))).status, 400);
  assert.equal((await POST(request(valid(), 'https://example.com'))).status, 403);
  assert.equal((await POST(request({ ...valid(), healthDetails: 'x'.repeat(25_000) }))).status, 413);
  assert.equal((await POST(new Request('https://shantihaven.co.uk/api/consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' }))).status, 400);
});
test('public clinic and same-origin preview submissions work behind an internal reverse proxy', async () => {
  // Invalid form data stops before email delivery; 400 proves the origin check passed.
  for (const [origin, fetchSite] of [
    ['http://localhost:3000', 'same-origin'],
    ['https://preview.example.test', 'same-origin'],
    ['https://shantihaven.co.uk', null],
    ['https://www.shantihaven.co.uk', null],
  ]) {
    const headers = { 'Content-Type': 'application/json', Origin: origin };
    if (fetchSite) headers['Sec-Fetch-Site'] = fetchSite;
    const response = await POST(new Request('http://0.0.0.0:3000/api/consent', { method: 'POST', headers, body: '{}' }));
    assert.equal(response.status, 400, origin);
    assert.notEqual((await response.json()).message, 'Please submit using the clinic website.');
  }
});
test('cross-site and untrusted forwarded origins stay blocked', async () => {
  for (const extraHeaders of [
    { Origin: 'https://example.com', 'Sec-Fetch-Site': 'cross-site' },
    { Origin: 'https://example.com', 'X-Forwarded-Host': 'example.com', 'X-Forwarded-Proto': 'https' },
    { Origin: 'https://shantihaven.co.uk', 'Sec-Fetch-Site': 'cross-site' },
  ]) {
    const response = await POST(new Request('http://0.0.0.0:3000/api/consent', { method: 'POST', headers: { 'Content-Type': 'application/json', ...extraHeaders }, body: '{}' }));
    assert.equal(response.status, 403);
  }
});
test('delivery goes to admin, retries reuse the key, and delivery failures do not report success', async () => {
  const oldFetch = globalThis.fetch;
  const oldKey = process.env.RESEND_API_KEY;
  const oldSender = process.env.FROM_EMAIL;
  const calls = [];
  try {
    delete process.env.RESEND_API_KEY;
    assert.equal((await POST(request(valid()))).status, 503);
    process.env.RESEND_API_KEY = 'test-only';
    process.env.FROM_EMAIL = 'test@example.com';
    globalThis.fetch = async (url, options) => { calls.push({ url, options }); return Response.json({ id: 'test-delivery-id' }); };
    assert.equal((await POST(request(valid()))).status, 201);
    assert.equal((await POST(request(valid()))).status, 201);
    const email = JSON.parse(calls[0].options.body);
    assert.deepEqual(email.to, ['admin@shantihaven.co.uk']);
    assert.equal(email.reply_to, 'test@example.com');
    assert.equal(calls[0].options.headers['Idempotency-Key'], calls[1].options.headers['Idempotency-Key']);
    globalThis.fetch = async () => Response.json({});
    assert.equal((await POST(request(valid()))).status, 502);
    globalThis.fetch = async () => { throw new Error('Network failure'); };
    assert.equal((await POST(request(valid()))).status, 502);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = oldKey;
    if (oldSender === undefined) delete process.env.FROM_EMAIL; else process.env.FROM_EMAIL = oldSender;
  }
});

test('explicit refusal of photography is recorded independently of optional consents', () => {
  const data = validateConsent({ ...valid(), photographyDeclined: true });
  assert.equal(data.clinicalPhotos, false);
  assert.equal(data.marketingPhotos, false);
  assert.equal(data.photographyDeclined, true);
  const html = consentEmail(data, '2026-12-05T12:00:00.000Z');
  assert.ok(html.includes('I do not consent to photographs being taken. <strong>CONFIRMED</strong>'));
  assert.ok(html.includes('10. Practitioner declaration and treatment record'));
  assert.ok(html.includes('They have not been confirmed or signed by the client'));
});

test('section 5 accepts no selections or partial selections and records them accurately', () => {
  for (const discussed of [discussedInformation.map(() => false), discussedInformation.map((_, index) => index === 0)]) {
    const data = validateConsent({ ...valid(), discussed });
    assert.deepEqual(data.discussed, discussed);
    const html = consentEmail(data, '2026-12-05T12:00:00.000Z');
    assert.ok(html.includes('5. Treatment information discussed (optional)'));
    assert.ok(html.includes('Recommended treatment course - NOT SELECTED'));
    assert.equal(html.includes('The purpose of today&#039;s treatment - SELECTED'), discussed[0]);
  }
  assert.throws(() => validateConsent({ ...valid(), discussed: discussedInformation.map(() => 'yes') }));
});
