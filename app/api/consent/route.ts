import { createHash } from 'node:crypto';
import { validateConsent } from '../../lib/consent';
import { consentEmail } from '../../lib/consent-email';
import { sendEmail } from '../../lib/email';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  const allowedOrigins = new Set([new URL(request.url).origin, 'https://shantihaven.co.uk', 'https://www.shantihaven.co.uk']);
  try {
    if (process.env.SITE_URL) allowedOrigins.add(new URL(process.env.SITE_URL).origin);
  } catch {
    // An invalid configured URL must not prevent same-origin submissions.
  }
  // Browsers set Sec-Fetch-Site from the public page URL. Unlike request.url,
  // it is unaffected by a reverse proxy's internal hostname or HTTP connection.
  // Do not trust arbitrary X-Forwarded-Host values as additional allowed origins.
  if (fetchSite === 'cross-site' || (origin && fetchSite !== 'same-origin' && !allowedOrigins.has(origin))) {
    return Response.json({ message: 'Please submit using the clinic website.' }, { status: 403, headers });
  }
  if (!request.headers.get('content-type')?.includes('application/json')) return Response.json({ message: 'Please use the online consent form.' }, { status: 415, headers });

  let data;
  try {
    // Bound the body while streaming, including requests without Content-Length.
    const reader = request.body?.getReader();
    if (!reader) throw new Error('No form data.');
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 24_000) {
        await reader.cancel();
        return Response.json({ message: 'The form is too large. Please shorten your notes.' }, { status: 413, headers });
      }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body?.website) return Response.json({ message: 'Please reload the form and try again.' }, { status: 400, headers });
    data = validateConsent(body);
  } catch (error) {
    return Response.json({ message: error instanceof SyntaxError ? 'Please check the form and try again.' : error instanceof Error ? error.message : 'Please complete the consent form.' }, { status: 400, headers });
  }

  try {
    const submittedAt = new Date().toISOString();
    const hash = createHash('sha256').update(JSON.stringify(data)).digest('hex');
    const sent = await sendEmail('admin@shantihaven.co.uk', 'New pressotherapy consent form - Shanti Haven Wellness Clinic', consentEmail(data, submittedAt), {
      replyTo: data.email,
      idempotencyKey: `consent-${data.submissionId}-${hash}`,
      onAccepted: (emailId) => console.info('Consent email accepted by provider', { reference: data.submissionId, emailId }),
    });
    if (!sent) return Response.json({ message: 'The form could not be delivered at the moment. Your form has not been submitted. Please call 0161 457 4609.' }, { status: 503, headers });
    return Response.json({ message: 'Your consent form has been sent to Shanti Haven Wellness Clinic for practitioner review.', reference: data.submissionId }, { status: 201, headers });
  } catch {
    return Response.json({ message: 'We could not confirm delivery. Please try again. If this continues, call 0161 457 4609.', reference: data.submissionId }, { status: 502, headers });
  }
}
