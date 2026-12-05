export const BOOKING_NOTICE_MS = 30 * 60 * 1000;
export const OPENING_HOURS_NOTE = 'Monday–Friday: 10:00 AM–6:00 PM. Saturday–Sunday: 11:00 AM–5:00 PM. All times are UK time, with bookings in 30-minute intervals.';

const clinicFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function clinicDateTime(date: Date) {
  const parts = Object.fromEntries(clinicFormatter.formatToParts(date).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function openingHours(date: string) {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 || day === 6 ? { open: 11, close: 17 } : { open: 10, close: 18 };
}

export function appointmentSlots(date: string) {
  const { open, close } = openingHours(date);
  return Array.from({ length: (close - open) * 2 + 1 }, (_, index) => {
    const minutes = open * 60 + index * 30;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  });
}

// Interpret the chosen clinic time in London, regardless of the visitor's timezone.
export function appointmentDate(date: string, time: string) {
  const candidate = new Date(`${date}T${time}:00Z`);
  const london = clinicDateTime(candidate);
  const offset = new Date(`${london.date}T${london.time}:00Z`).getTime() - candidate.getTime();
  return new Date(candidate.getTime() - offset);
}

export function firstBookableDate(now: number) {
  const today = clinicDateTime(new Date(now)).date;
  if (appointmentSlots(today).some((time) => appointmentDate(today, time).getTime() >= now + BOOKING_NOTICE_MS)) return today;
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
}
