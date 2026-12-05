# GoDaddy Node.js Hosting deployment

This project is prepared for GoDaddy Node.js Hosting as a standard Next.js application.

## 1. Create the GoDaddy app and database

1. Open GoDaddy Node.js Hosting and choose **Connect GitHub** or **Upload ZIP**.
2. Create/attach a managed MySQL database from the app's **Database** section.
3. Open **Secrets** and note the system-managed database credentials.

## 2. Add application secrets

Add these in the GoDaddy app's **Secrets** settings for both preview and published environments:

- `RESEND_API_KEY`
- `FROM_EMAIL` (for example, `Shanti Haven <appointments@shantihaven.co.uk>`)
- `BOOKING_NOTIFICATION_EMAIL` (`info@shantihaven.co.uk`)
- `SITE_URL` (`https://shantihaven.co.uk`)

For MySQL, either provide `DATABASE_URL`, or provide:

- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `DB_SSL` (`false` unless GoDaddy says SSL is required)

The application also recognises equivalent `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, and `MYSQL_PASSWORD` names.

Do not upload or commit `.env` files. GoDaddy supplies `PORT` automatically.

## 3. Deploy and test

1. Import the repository/ZIP and wait for the preview build.
2. Open the preview URL and submit a test booking.
3. Confirm the booking appears in the GoDaddy database.
4. Confirm the customer receives a confirmation and `info@shantihaven.co.uk` receives the new-booking notification.
   For a Pressotherapy booking, confirm the customer email links to `/consent-form` instead of attaching a document. Sleep and stress consultation confirmations do not include the consent link.
5. Check **Runtime Logs** if either step fails.
6. In **Settings**, connect `shantihaven.co.uk`, then select **Publish Now**.

The bookings table is created automatically on the first valid booking. The same schema is also available in `db/mysql-schema.sql` for manual database setup.

Share `https://shantihaven.co.uk/consent-form` after deployment. The online form is based on `assets/forms/Shanti_Haven_Pressotherapy_Consent_Form.docx`, which remains as the reference document and is no longer attached to emails. Form text and its version are maintained in `app/lib/consent.ts`; update the version when changing consent wording. The client must complete their consultation before signing. The practitioner declaration and treatment record are completed separately by the clinic.

The consent form uses the existing `RESEND_API_KEY` and `FROM_EMAIL` settings. Before sharing the link, submit a test form on the preview deployment and confirm delivery to `admin@shantihaven.co.uk`. Confirm the sender is verified in Resend. Submissions include all answers, consent wording/version, typed signature, submission time and reference.

No health answers are stored in browser storage, URLs or a public submissions page. The admin email is the submitted record; protect and retain it using the clinic's record-handling procedures. The website reports success only when the email provider accepts the submission, and keeps inputs available if delivery fails. Repeated attempts with the same reference and unchanged answers use the provider's idempotency key to avoid duplicate emails.
