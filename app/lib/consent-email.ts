import { acknowledgements, benefits, clinicalPhotoDeclaration, commonReactions, CONSENT_VERSION, dataDeclaration, discussedInformation, healthQuestions, marketingPhotoDeclaration, noPhotoDeclaration, practitionerDeclarations, rareReactions, signatureDeclaration, treatmentDescription, type ConsentSubmission } from './consent';

const escape = (value: string) => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]!));
const list = (items: string[]) => `<ul>${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`;

export function consentEmail(data: ConsentSubmission, submittedAt: string) {
  const rows = [
    ['Reference', data.submissionId], ['Form version', CONSENT_VERSION],
    ['Submitted at (UTC)', submittedAt], ['Full name', data.name], ['Email', data.email], ['Phone', data.phone],
    ['Appointment date', data.appointmentDate || 'Not supplied'], ['Treatment areas', data.areas.join(', ')],
    ['Treatment purpose', data.purposes.join(', ')], ['Other purpose', data.otherPurpose || 'Not supplied'],
  ];
  return `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#193b39;max-width:760px">
    <h1>Pressotherapy consent submission</h1>
    <p>Shanti Haven Wellness Clinic — confidential client information.</p>
    <p><strong>Practitioner review required before treatment.</strong> This submission does not confirm suitability. Complete the practitioner declaration and treatment record separately.</p>
    <table style="width:100%;border-collapse:collapse">${rows.map(([label, value]) => `<tr><th style="text-align:left;vertical-align:top;padding:8px;border-bottom:1px solid #ddd">${escape(label)}</th><td style="padding:8px;border-bottom:1px solid #ddd">${escape(value)}</td></tr>`).join('')}</table>
    <h2>1. About the treatment</h2><p>${escape(treatmentDescription)}</p>
    <h2>2. Treatment area and purpose</h2><p>The treatment may help support:</p>${list(benefits)}<p>The practitioner selects the appropriate protocol based on consultation and treatment goals.</p>
    <h2>3. Health and suitability screening</h2>
    <table style="width:100%;border-collapse:collapse">${healthQuestions.map((question, index) => `<tr><th style="text-align:left;padding:8px;border-bottom:1px solid #ddd">${escape(question)}</th><td style="padding:8px;border-bottom:1px solid #ddd">${data.health[index] === 'yes' ? 'YES' : 'NO'}</td></tr>`).join('')}</table>
    <h3>Medical details, medication, allergies and clearance</h3><p style="white-space:pre-wrap">${escape(data.healthDetails || 'None supplied.')}</p>
    <p>Treatment may be postponed, modified or declined. The practitioner reserves the right to postpone or refuse treatment where safety cannot be confirmed.</p>
    <h2>4. Possible reactions and side effects</h2><h3>Common or expected</h3>${list(commonReactions)}<h3>Less common or rare</h3>${list(rareReactions)}<p>These reactions are generally mild and resolve within several hours. Contact the practitioner promptly if symptoms persist, worsen or cause concern.</p>
    <h2>5. Treatment information discussed (optional)</h2>${list(discussedInformation.map((item, index) => `${item} - ${data.discussed[index] ? 'SELECTED' : 'NOT SELECTED'}`))}
    <h2>6. Client acknowledgement — all agreed</h2>${list(acknowledgements)}
    <h2>7. Optional photography consent</h2><p>${escape(clinicalPhotoDeclaration)} <strong>${data.clinicalPhotos ? 'AGREED' : 'NOT AGREED'}</strong></p><p>${escape(marketingPhotoDeclaration)} <strong>${data.marketingPhotos ? 'AGREED' : 'NOT AGREED'}</strong></p><p>${escape(noPhotoDeclaration)} <strong>${data.photographyDeclined ? 'CONFIRMED' : 'NOT SELECTED'}</strong></p>
    <h2>8. Data protection — agreed</h2><p>${escape(dataDeclaration)}</p><p>The client agreed to send these details, including health information, to admin@shantihaven.co.uk for practitioner review and treatment records.</p>
    <h2>9. Consent to treatment — signed electronically</h2><p>${escape(signatureDeclaration)}</p><p><strong>Typed signature:</strong> ${escape(data.signature)}<br/><strong>Signed at (UTC):</strong> ${escape(submittedAt)}</p>
    <h2>10. Practitioner declaration and treatment record - to be completed separately</h2><p>The following statements are for the practitioner to review and sign in the clinic record. They have not been confirmed or signed by the client:</p>${list(practitionerDeclarations)}<p>Record the practitioner's full name, signature, date and treatment details separately.</p>
  </div>`;
}
