'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { acknowledgements, benefits, clinicalPhotoDeclaration, commonReactions, CONSENT_VERSION, dataDeclaration, discussedInformation, healthQuestions, marketingPhotoDeclaration, noPhotoDeclaration, practitionerDeclarations, rareReactions, signatureDeclaration, treatmentAreas, treatmentDescription, treatmentPurposes, validateConsent } from '../lib/consent';
import styles from './ConsentForm.module.css';

export default function ConsentForm() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'error' | 'success'>('idle');
  const [message, setMessage] = useState('');
  const [reference, setReference] = useState('');
  const [health, setHealth] = useState<string[]>(Array(healthQuestions.length).fill(''));
  const [clinicalPhotos, setClinicalPhotos] = useState(false);
  const [marketingPhotos, setMarketingPhotos] = useState(false);
  const [photographyDeclined, setPhotographyDeclined] = useState(false);
  const [otherPurpose, setOtherPurpose] = useState(false);
  const submissionId = useRef('');
  const sending = useRef(false);
  const result = useRef<HTMLDivElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setStatus('sending');
    setMessage('Sending your consent form securely…');
    const fields = new FormData(event.currentTarget);
    submissionId.current ||= crypto.randomUUID();
    const payload = {
      version: CONSENT_VERSION, submissionId: submissionId.current,
      ...Object.fromEntries(['name', 'email', 'phone', 'appointmentDate', 'otherPurpose', 'healthDetails', 'signature', 'website'].map((key) => [key, String(fields.get(key) ?? '')])),
      areas: fields.getAll('areas'), purposes: fields.getAll('purposes'), health,
      discussed: discussedInformation.map((_, index) => fields.get(`discussed-${index}`) === 'yes'),
      acknowledgements: acknowledgements.map((_, index) => fields.get(`acknowledgement-${index}`) === 'yes'),
      clinicalPhotos, photographyDeclined, marketingPhotos: clinicalPhotos && fields.get('marketingPhotos') === 'yes',
      dataConsent: fields.get('dataConsent') === 'yes', signatureConsent: fields.get('signatureConsent') === 'yes',
    };
    try {
      validateConsent(payload);
      const response = await fetch('/api/consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const responseBody = await response.json();
      if (!response.ok) throw new Error(responseBody.message || 'We could not send your form. Please try again.');
      setReference(responseBody.reference);
      setMessage(responseBody.message);
      setStatus('success');
      requestAnimationFrame(() => result.current?.focus());
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'We could not confirm delivery. Please try again or call 0161 457 4609.');
    } finally {
      sending.current = false;
    }
  }

  if (status === 'success') return <div className={styles.success} ref={result} tabIndex={-1} role="status"><span className={styles.kicker}>Form submitted</span><h2>Thank you for completing your form.</h2><p>{message}</p><p>Your reference: <strong>{reference}</strong></p><p>Your practitioner will review your answers and confirm suitability before treatment. If your health changes, please let us know.</p><Link href="/">Return to home</Link></div>;

  return <form className={styles.form} onSubmit={submit}>
    <p className={styles.requiredNote}>All fields are required unless marked optional. Section 5 checkboxes and photography choices are optional.</p>
    <div className={styles.honeypot} aria-hidden="true"><label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
    <fieldset disabled={status === 'sending'} className={styles.formBody}>
      <section className={styles.section}><h2>Your details</h2><div className={styles.grid}>
        <label>Full name<input name="name" autoComplete="name" maxLength={120} required/></label>
        <label>Email address<input name="email" type="email" autoComplete="email" maxLength={180} required/></label>
        <label>Phone number<input name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={25} required/></label>
        <label>Appointment date <span>(optional)</span><input name="appointmentDate" type="date"/></label>
      </div></section>
      <section className={styles.section}><h2>1. About the treatment</h2><h3>Zemits Sisley Dynamic Air Compression System</h3><p>{treatmentDescription}</p></section>
      <section className={styles.section}><h2>2. Treatment area and purpose</h2>
        <fieldset className={styles.choiceGroup}><legend>Treatment area — select at least one</legend><div className={styles.choices}>{treatmentAreas.map((area) => <label className={styles.check} key={area}><input type="checkbox" name="areas" value={area}/><span>{area}</span></label>)}</div></fieldset>
        <fieldset className={styles.choiceGroup}><legend>Treatment purpose — select at least one</legend>{treatmentPurposes.map((purpose) => <label className={styles.check} key={purpose}><input type="checkbox" name="purposes" value={purpose} onChange={purpose === 'Other' ? (event) => setOtherPurpose(event.target.checked) : undefined}/><span>{purpose}</span></label>)}</fieldset>
        {otherPurpose && <label>Other treatment purpose<input name="otherPurpose" maxLength={500} required/></label>}
        <p>The treatment may help support:</p><ul>{benefits.map((item) => <li key={item}>{item}</li>)}</ul><p>Your practitioner will select the most appropriate treatment protocol based on your consultation and treatment goals.</p>
      </section>
      <section className={styles.section}><h2>3. Health and suitability screening</h2><p>Treatment may be postponed, modified or declined depending on your health. Please answer Yes or No for every question, and give details for any Yes answers.</p>
        <table className={styles.healthTable}>
          <caption>Answer Yes or No for each health question</caption>
          <thead><tr><th scope="col">Health question</th><th scope="col">Yes</th><th scope="col">No</th></tr></thead>
          <tbody>{healthQuestions.map((question, index) => <tr key={question}>
            <th scope="row" id={`health-question-${index}`}>{question}</th>
            {['yes', 'no'].map((answer) => <td key={answer}><label className={styles.healthAnswer}><input type="radio" name={`health-${index}`} value={answer} required aria-label={`${question}: ${answer === 'yes' ? 'Yes' : 'No'}`} checked={health[index] === answer} onChange={() => setHealth((previous) => previous.map((value, questionIndex) => questionIndex === index ? answer : value))}/></label></td>)}
          </tr>)}</tbody>
        </table>
        <label>Details of Yes answers, medication, allergies, relevant medical history or medical clearance {!health.includes('yes') && <span>(optional if all answers are No)</span>}<textarea name="healthDetails" rows={5} maxLength={3000} required={health.includes('yes')}/></label>
        {health.includes('yes') && <p className={styles.notice}>Your practitioner must review your Yes answers before treatment. A submitted form does not provide medical clearance.</p>}
        <p>The practitioner reserves the right to postpone or refuse treatment where safety cannot be confirmed, including any other condition that makes treatment unsuitable in their professional judgement.</p>
      </section>
      <section className={styles.section}><h2>4. Possible reactions and side effects</h2><p>Temporary side effects may occur, including:</p><div className={styles.infoGrid}><div><h3>Common or expected reactions</h3><ul>{commonReactions.map((item) => <li key={item}>{item}</li>)}</ul></div><div><h3>Less common or rare reactions</h3><ul>{rareReactions.map((item) => <li key={item}>{item}</li>)}</ul></div></div><p>These reactions are generally mild and resolve within several hours. If symptoms persist, worsen or cause concern, contact your practitioner promptly.</p></section>
      <section className={styles.section}><h2 id="discussion-heading" className={styles.discussionHeading}>5. Treatment information discussed</h2><div className={styles.discussionBox} role="group" aria-labelledby="discussion-heading">{discussedInformation.map((item, index) => <label className={styles.check} key={item}><input name={`discussed-${index}`} type="checkbox" value="yes"/><span>{item}</span></label>)}</div></section>
      <section className={styles.section}><h2>6. Client acknowledgement</h2><p>Please read each statement carefully and tick each box to confirm.</p>{acknowledgements.map((item, index) => <label className={styles.check} key={item}><input name={`acknowledgement-${index}`} type="checkbox" value="yes" required/><span>{item}</span></label>)}</section>
      <section className={styles.section}><h2>7. Photography consent <span>(optional)</span></h2><p>You can leave both boxes unticked. Your treatment consent does not depend on agreeing to photography.</p>
        <label className={styles.check}><input name="clinicalPhotos" type="checkbox" value="yes" checked={clinicalPhotos} onChange={(event) => { setClinicalPhotos(event.target.checked); if (event.target.checked) setPhotographyDeclined(false); if (!event.target.checked) setMarketingPhotos(false); }}/><span>{clinicalPhotoDeclaration}</span></label>
        <label className={styles.check}><input name="marketingPhotos" type="checkbox" value="yes" disabled={!clinicalPhotos} checked={marketingPhotos} onChange={(event) => setMarketingPhotos(event.target.checked)}/><span>{marketingPhotoDeclaration}</span></label>
        <label className={styles.check}><input name="photographyDeclined" type="checkbox" checked={photographyDeclined} onChange={(event) => { setPhotographyDeclined(event.target.checked); if (event.target.checked) { setClinicalPhotos(false); setMarketingPhotos(false); } }}/><span>{noPhotoDeclaration}</span></label>
        {!clinicalPhotos && !photographyDeclined && <p>No photography consent given. You may explicitly decline using the box above.</p>}
      </section>
      <section className={styles.section}><h2>8. Data protection</h2><label className={styles.check}><input name="dataConsent" type="checkbox" value="yes" required/><span>{dataDeclaration} I agree to send these details, including my health information, to admin@shantihaven.co.uk for practitioner review and treatment records.</span></label></section>
      <section className={styles.section}><h2>9. Consent to treatment</h2><label className={styles.check}><input name="signatureConsent" type="checkbox" value="yes" required/><span>{signatureDeclaration}</span></label><label>Electronic signature — type your full name<input name="signature" autoComplete="off" maxLength={120} required placeholder="Your full name, matching the name above"/></label><p>The date and time of submission will be recorded with your signature. You may withdraw consent before treatment begins by contacting the clinic.</p><p><Link href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">Read our terms and conditions (opens in a new tab)</Link></p></section>
      <section className={`${styles.section} ${styles.staffSection}`}>
        <h2>10. Practitioner declaration and treatment record</h2>
        <p><strong>For your practitioner to complete separately.</strong> This section is shown for information and is not signed or confirmed by the client.</p>
        <p>Your practitioner will confirm that they have:</p>
        <ul>{practitionerDeclarations.map((item) => <li key={item}>{item}</li>)}</ul>
        <p>The practitioner&apos;s full name, signature, date and treatment record will be recorded by the clinic after your consultation.</p>
      </section>
      <button className={styles.submit} type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Sign and submit consent form'}</button>
    </fieldset>
    {status !== 'idle' && <p className={status === 'error' ? styles.error : styles.status} role={status === 'error' ? 'alert' : 'status'}>{message}</p>}
    <p className={styles.help}>Need help? Call <a href="tel:+441614574609">0161 457 4609</a>.</p>
  </form>;
}
