import type { RowDataPacket } from 'mysql2';
import { sendEmail } from '../../lib/email';
import { ensureBookingsTable, getDb } from '@/db';
import { appointmentSlots, BOOKING_NOTICE_MS, clinicDateTime, OPENING_HOURS_NOTE } from '../../lib/opening-hours';

export const runtime = 'nodejs';

const clinicEmail = process.env.BOOKING_NOTIFICATION_EMAIL || 'info@shantihaven.co.uk';
const allowedServices = new Set([
  'Sleep consultation',
  'Stress consultation',
  'Pressotherapy enquiry',
]);

type BookingBody = {
  name?: string;
  gender?: string;
  email?: string;
  mobile?: string;
  service?: string;
  appointmentTime?: string;
  timezone?: string;
  notes?: string;
  consent?: string;
  termsAccepted?: string;
};

const clean = (value: unknown, max = 500) => String(value ?? '').trim().slice(0, max);
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
}[character] || character));

function londonParts(date: Date) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date).map((part) => [part.type, part.value]));
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as BookingBody;
    const name = clean(body.name, 120);
    const gender = clean(body.gender, 40);
    const email = clean(body.email, 180).toLowerCase();
    const mobile = clean(body.mobile, 25);
    const service = clean(body.service, 80);
    const notes = clean(body.notes, 1500);
    const timezone = clean(body.timezone, 80);
    const appointment = new Date(clean(body.appointmentTime, 80));

    if (!name || !gender || !email || !mobile || !allowedServices.has(service) || body.consent !== 'yes' || body.termsAccepted !== 'yes' || Number.isNaN(appointment.getTime())) {
      return Response.json({ message: 'Please complete all required fields.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ message: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!/^[+\d][\d\s()-]{6,24}$/.test(mobile)) {
      return Response.json({ message: 'Please enter a valid mobile number.' }, { status: 400 });
    }
    if (appointment.getTime() < Date.now() + BOOKING_NOTICE_MS) {
      return Response.json({ message: 'Please choose a time at least 30 minutes from now.' }, { status: 400 });
    }

    const parts = londonParts(appointment);
    const clinicAppointment = clinicDateTime(appointment);
    if (!appointmentSlots(clinicAppointment.date).includes(clinicAppointment.time) || appointment.getUTCSeconds() !== 0 || appointment.getUTCMilliseconds() !== 0) {
      return Response.json({ message: `Please choose an available 30-minute time slot. ${OPENING_HOURS_NOTE}` }, { status: 400 });
    }

    await ensureBookingsTable();
    const db = getDb();
    const appointmentSql = appointment.toISOString().slice(0, 23).replace('T', ' ');
    const createdAtSql = new Date().toISOString().slice(0, 23).replace('T', ' ');
    const [duplicateRows] = await db.execute<RowDataPacket[]>(
      'SELECT id FROM bookings WHERE appointment_time = ? AND status != ? LIMIT 1',
      [appointmentSql, 'cancelled'],
    );
    if (duplicateRows.length > 0) {
      return Response.json({ message: 'That time has just been taken. Please choose another appointment.' }, { status: 409 });
    }

    const id = crypto.randomUUID();
    await db.execute(
      'INSERT INTO bookings (id,name,gender,email,mobile,service,appointment_time,timezone,notes,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [id, name, gender, email, mobile, service, appointmentSql, timezone || null, notes || null, 'received', createdAtSql],
    );

    const when = `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year} at ${parts.hour}:${parts.minute}`;
    const telephoneHref = mobile.replace(/[^+\d]/g, '');
    const rows = `
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Customer</td><td>${escapeHtml(name)}</td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Gender</td><td>${escapeHtml(gender)}</td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Email</td><td><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Mobile</td><td><a href="tel:${escapeHtml(telephoneHref)}">${escapeHtml(mobile)}</a></td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Service</td><td>${escapeHtml(service)}</td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Appointment</td><td>${escapeHtml(when)} (UK time)</td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Customer timezone</td><td>${escapeHtml(timezone) || 'Not supplied'}</td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold;vertical-align:top">Notes</td><td>${escapeHtml(notes) || 'No additional notes.'}</td></tr>
      <tr><td style="padding:8px 12px 8px 0;font-weight:bold">Booking ID</td><td>${escapeHtml(id)}</td></tr>`;
    const clinicEmailHtml = `<div style="font-family:Arial,sans-serif;color:#173c33;line-height:1.6;max-width:640px"><h1 style="font-size:26px">New booking received</h1><p>A new appointment has been booked through the Shanti Haven website.</p><table style="width:100%;border-collapse:collapse">${rows}</table></div>`;
    const appointmentDetailsHtml = `<table style="width:100%;border-collapse:collapse"><tr><td style="padding:8px 12px 8px 0;font-weight:bold">Service</td><td>${escapeHtml(service)}</td></tr><tr><td style="padding:8px 12px 8px 0;font-weight:bold">Appointment</td><td>${escapeHtml(when)} (UK time)</td></tr><tr><td style="padding:8px 12px 8px 0;font-weight:bold">Location</td><td>Unit 110, Gainsborough House<br/>109 Portland Street<br/>Manchester<br/>M1 6DN</td></tr><tr><td style="padding:8px 12px 8px 0;font-weight:bold">Booking ID</td><td>${escapeHtml(id)}</td></tr></table>`;
    const customerEmailHtml = `<div style="font-family:Arial,sans-serif;color:#173c33;line-height:1.6;max-width:640px"><h1 style="font-size:26px">Booking confirmation</h1><p>Hello ${escapeHtml(name)},</p><p>Thank you for booking with Shanti Haven Wellness Clinic. Your appointment details are below.</p>${appointmentDetailsHtml}<p>If you need to change your appointment, please call <a href="tel:+441614574609">0161 457 4609</a> or email <a href="mailto:info@shantihaven.co.uk">info@shantihaven.co.uk</a>.</p><p>We look forward to welcoming you.</p><p><strong>Shanti Haven Wellness Clinic</strong></p></div>`;

    const includePressotherapyConsent = service === 'Pressotherapy enquiry';
    const consentUrl = escapeHtml(new URL('/consent-form', process.env.SITE_URL || 'https://shantihaven.co.uk').toString());
    const beforeArrivalGuideHtml = `<div style="background:#eee8d9;border:1px solid #d9cfb8;border-radius:6px;padding:20px;margin:24px 0"><h2 style="font-size:20px;margin:0 0 4px">Before you arrive</h2><p style="margin:0 0 20px">A few simple ways to prepare for your visit</p><p><strong>Meals</strong><br/>Do not eat a heavy meal for at least one hour before your appointment.</p><p><strong>Hydration</strong><br/>Drink as you normally would; there is no need to over-hydrate.</p><p><strong>Clothing</strong><br/>Wear clean, thin, loose, comfortable clothing and socks beneath the garments.</p><p><strong>Jewellery</strong><br/>Remove jewellery from the treatment area.</p><p style="margin-bottom:0"><strong>Health information</strong><br/>Tell us about relevant conditions, medication, implants or recent procedures.</p></div>`;
    const customerEmailWithConsent = includePressotherapyConsent
      ? `<div style="font-family:Arial,sans-serif;color:#173c33;line-height:1.6;max-width:640px">
          <h1 style="font-size:26px">Are you ready for your Pressotherapy experience?</h1>
          <p>Hello ${escapeHtml(name)},</p>
          <p>We're excited to welcome you to Shanti Haven Wellness Clinic for a relaxing and refreshing experience!</p>
          <p>To help you get the most out of your session, here is your <a href="${consentUrl}"><strong>Pressotherapy Consent Form</strong></a> and a simple <strong>Before Your Appointment Guide</strong> below, with everything you need to know to prepare.</p>
          <p>Please take a moment to read both before your visit. Your practitioner will go through the consent form with you and happily answer any questions before your treatment. Please complete the consent statements after your consultation, once your questions have been answered.</p>
          <p><a href="${consentUrl}" style="font-weight:bold">Open your online Pressotherapy Consent Form</a></p>
          <h2 style="font-size:20px">Your appointment details</h2>
          ${appointmentDetailsHtml}
          ${beforeArrivalGuideHtml}
          <h2 style="font-size:20px">Need to change your appointment?</h2>
          <p>Please call <a href="tel:+441614574609">01614574609</a> or email <a href="mailto:info@shantihaven.co.uk">info@shantihaven.co.uk</a>.</p>
          <p>We look forward to welcoming you and making your experience as comfortable and enjoyable as possible!</p>
          <p>Warm wishes,<br/><strong>Shanti Haven Wellness Clinic</strong></p>
        </div>`
      : customerEmailHtml;

    const [clinicResult, customerResult] = await Promise.allSettled([
      sendEmail(clinicEmail, `New booking: ${service} - ${name}`, clinicEmailHtml),
      sendEmail(email, includePressotherapyConsent ? 'Are you ready for your Pressotherapy experience? - Shanti Haven Wellness Clinic' : 'Booking confirmation - Shanti Haven Wellness Clinic', customerEmailWithConsent),
    ]);
    const notificationSent = clinicResult.status === 'fulfilled' && clinicResult.value;
    const customerConfirmationSent = customerResult.status === 'fulfilled' && customerResult.value;

    return Response.json({
      notificationSent,
      customerConfirmationSent,
      message: customerConfirmationSent
        ? `Your appointment is booked for ${when}. We've sent a confirmation email to ${email}.`
        : `We've received your appointment request for ${when}. The clinic will contact you with confirmation.`,
    }, { status: 201 });
  } catch (error) {
    console.error('Booking creation failed', error);
    return Response.json({ message: 'We could not complete your booking. Please call 07940 503546 and we will help.' }, { status: 500 });
  }
}
