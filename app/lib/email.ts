export async function sendEmail(to: string, subject: string, html: string, options: { replyTo?: string; idempotencyKey?: string; onAccepted?: (emailId: string) => void } = {}) {
  if (!process.env.RESEND_API_KEY || !process.env.FROM_EMAIL) {
    console.error('Email configuration missing', { apiKeyConfigured: Boolean(process.env.RESEND_API_KEY), senderConfigured: Boolean(process.env.FROM_EMAIL) });
    return false;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
    },
    body: JSON.stringify({ from: process.env.FROM_EMAIL, to: [to], subject, html, reply_to: options.replyTo }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    // Do not log email bodies or patient health information.
    let errorCode = 'unknown';
    try {
      const error = await response.json() as { name?: unknown };
      if (typeof error.name === 'string' && /^[a-z_]{1,80}$/.test(error.name)) errorCode = error.name;
    } catch { /* The provider may return an empty or non-JSON error response. */ }
    console.error('Email delivery failed', { status: response.status, code: errorCode });
    throw new Error('Email delivery failed');
  }
  const result = await response.json() as { id?: unknown };
  if (typeof result.id !== 'string' || !result.id) throw new Error('Email provider did not return a delivery ID');
  options.onAccepted?.(result.id);
  return true;
}
