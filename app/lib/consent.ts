export const CONSENT_VERSION = 'pressotherapy-2026-12-05-v4';

export const treatmentAreas = ['Full body', 'Legs', 'Abdomen', 'Waist', 'Buttocks', 'Arms'];
export const treatmentPurposes = ['Post-body-contouring support (if appropriate)', 'Wellness / recovery', 'Other'];
export const healthQuestions = [
  'Pregnant or possibly pregnant',
  'Known or suspected blood clot (DVT), thrombophlebitis, painful/inflamed varicose veins, peripheral vascular disease or other serious circulation problem',
  'Acute inflammatory condition, unexplained/severe swelling or pulmonary oedema',
  'Heart disease, heart failure or uncontrolled high blood pressure',
  'Kidney disease or liver disease',
  'Fever, acute infection, cellulitis, active skin infection, open wound or broken skin',
  'Active cancer or current cancer treatment unless written medical clearance has been obtained',
  'Recent surgery where medical clearance has not been obtained',
  'Severe uncontrolled diabetes with circulatory complications',
  'Any other condition, medication or recent procedure that may affect treatment safety',
];
export const benefits = [
  'Temporary reduction in the feeling of heavy legs', 'Improvement in local circulation',
  'Support of normal lymphatic drainage', 'Reduction in the appearance of mild fluid retention',
  'Improvement in the appearance of cellulite', 'General body relaxation and wellbeing',
  'Recovery following aesthetic body contouring procedures (where appropriate)',
];
export const commonReactions = ['Temporary redness beneath the garment', 'Mild warmth', 'Temporary pressure marks', 'Mild tingling sensation', 'Increased need to urinate following treatment', 'Temporary feeling of lightness in the legs', 'Mild fatigue or relaxation', 'Temporary increase in bowel activity'];
export const rareReactions = ['Mild bruising in sensitive individuals', 'Temporary dizziness when standing up after treatment', 'Temporary tenderness over sensitive tissues', 'Temporary aggravation of pre-existing muscular discomfort', 'Discomfort if compression is not tolerated'];
export const discussedInformation = [
  "The purpose of today's treatment", 'Recommended treatment course', 'How Dynamic Air Compression works',
  'Expected benefits and Treatment limitations', 'Possible risks and side effects', 'Aftercare advice & Lifestyle recommendations',
];
export const acknowledgements = [
  'I confirm that I have completed a consultation and disclosed all relevant information regarding my health, medication and previous treatments.',
  'I understand that this treatment uses controlled pneumatic compression.',
  'I understand that pressure will be felt throughout the treatment.',
  "I understand the expected benefits and limitations of today's treatment.",
  'I understand the possible risks and temporary side effects.',
  'I understand that this treatment is intended to support lymphatic drainage and circulation and is not intended to diagnose or treat any medical condition.',
  'I understand that individual results vary and cannot be guaranteed.',
  'I understand that multiple treatment sessions may be recommended.',
  'I understand that maintaining adequate hydration and regular physical activity may help support treatment outcomes.',
  'I agree to inform my practitioner immediately if I experience pain, numbness, excessive pressure, dizziness or any unexpected symptoms during treatment.',
  'I agree to follow all aftercare advice provided.',
  'I understand that I must inform my practitioner of any changes to my health before future treatments.',
  'I have had sufficient opportunity to ask questions and all of my questions have been answered to my satisfaction.',
  'I understand that I may withdraw my consent at any time before treatment begins.',
  "I voluntarily consent to proceed with today's treatment.",
];
export const treatmentDescription = 'The Zemits Sisley Dynamic Air Compression System is a professional non-invasive pressotherapy device designed to support lymphatic drainage, improve circulation and promote overall body wellness through controlled pneumatic compression. The system uses a multi-chamber compression garment that sequentially inflates and deflates to apply controlled pressure to different areas of the body. This rhythmic compression supports the natural movement of lymphatic fluid and venous blood circulation while promoting relaxation and reducing the feeling of heaviness in the limbs.';
export const dataDeclaration = 'I understand that my personal information and treatment records will be stored securely and processed in accordance with applicable UK data protection legislation for the purpose of providing safe and appropriate treatment.';
export const signatureDeclaration = "I have read and understood this document, including the nature of the treatment, its intended benefits, limitations, possible risks and temporary side effects. I have had sufficient opportunity to ask questions and my questions have been answered to my satisfaction. I understand my responsibilities before, during and after treatment. I voluntarily consent to proceed with today's Zemits Sisley Dynamic Air Compression treatment. By typing my full name below, I confirm this is my electronic signature.";
export const clinicalPhotoDeclaration = 'I consent to clinical photographs being taken for treatment planning and clinical records.';
export const marketingPhotoDeclaration = "I consent to the use of my photographs for educational and marketing purposes, including the clinic's website and social media platforms. I understand that my identity will not be disclosed unless I have provided separate permission.";
export const noPhotoDeclaration = 'I do not consent to photographs being taken.';
export const practitionerDeclarations = [
  'Completed and documented an appropriate consultation.',
  "Reviewed the client's medical history, circulation, vascular health and contraindications.",
  "Assessed the client's suitability for Dynamic Air Compression therapy.",
  'Selected the appropriate compression program, pressure level and treatment duration.',
  'Explained the treatment procedure, expected benefits, possible risks, contraindications and aftercare advice.',
  'Answered all questions before obtaining informed consent.',
  'Recorded the treatment program, compression level, treatment duration and immediate client response within the treatment record.',
];

export type ConsentSubmission = {
  version: string; submissionId: string; name: string; email: string; phone: string;
  appointmentDate: string; areas: string[]; purposes: string[]; otherPurpose: string;
  health: string[]; healthDetails: string; discussed: boolean[]; acknowledgements: boolean[];
  clinicalPhotos: boolean; marketingPhotos: boolean; photographyDeclined: boolean; dataConsent: boolean;
  signatureConsent: boolean; signature: string;
};

export function validateConsent(input: unknown): ConsentSubmission {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Please complete the consent form.');
  const body = input as Record<string, unknown>;
  function text(key: string, max: number, required = true) {
    const value = body[key];
    if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error(`Please check the ${key === 'healthDetails' ? 'medical details' : key} field.`);
    return value.trim();
  }
  function choices(key: string, allowed: string[]) {
    const value = body[key];
    if (!Array.isArray(value) || !value.length || value.length > allowed.length || !value.every((item) => typeof item === 'string' && allowed.includes(item)) || new Set(value).size !== value.length) throw new Error('Please select a treatment area and purpose.');
    return value as string[];
  }
  function allAgreed(key: string, length: number) {
    const value = body[key];
    if (!Array.isArray(value) || value.length !== length || !value.every((item) => item === true)) throw new Error('Please confirm all treatment information and client acknowledgements after discussing them with your practitioner.');
    return value as boolean[];
  }
  const version = text('version', 60);
  if (version !== CONSENT_VERSION) throw new Error('This form has been updated. Please refresh the page and complete the current version.');
  const submissionId = text('submissionId', 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) throw new Error('Please refresh the form and try again.');
  const name = text('name', 120);
  const email = text('email', 180).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
  const phone = text('phone', 25);
  if (!/^[+\d][\d\s()-]{6,24}$/.test(phone)) throw new Error('Please enter a valid phone number.');
  const appointmentDate = text('appointmentDate', 10, false);
  if (appointmentDate && (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate) || !Number.isFinite(Date.parse(appointmentDate)) || new Date(appointmentDate).toISOString().slice(0, 10) !== appointmentDate)) throw new Error('Please enter a valid appointment date.');
  const areas = choices('areas', treatmentAreas);
  const purposes = choices('purposes', treatmentPurposes);
  const otherPurpose = text('otherPurpose', 500, purposes.includes('Other'));
  const health = body.health;
  if (!Array.isArray(health) || health.length !== healthQuestions.length || !health.every((answer) => answer === 'yes' || answer === 'no')) throw new Error('Please answer every health screening question.');
  const healthDetails = text('healthDetails', 3000, health.includes('yes'));
  const discussed = body.discussed;
  if (!Array.isArray(discussed) || discussed.length !== discussedInformation.length || !discussed.every((item) => typeof item === 'boolean')) throw new Error('Please check the treatment information selections.');
  const agreed = allAgreed('acknowledgements', acknowledgements.length);
  if (typeof body.clinicalPhotos !== 'boolean' || typeof body.marketingPhotos !== 'boolean' || typeof body.photographyDeclined !== 'boolean' || (body.marketingPhotos && !body.clinicalPhotos) || (body.photographyDeclined && (body.clinicalPhotos || body.marketingPhotos))) throw new Error('Please check your photography choices.');
  if (body.dataConsent !== true || body.signatureConsent !== true) throw new Error('Please confirm the data protection and signature declarations.');
  const signature = text('signature', 120);
  if (signature.toLocaleLowerCase('en-GB').replace(/\s+/g, ' ') !== name.toLocaleLowerCase('en-GB').replace(/\s+/g, ' ')) throw new Error('Please type your full name as your signature, matching the name above.');
  return { version, submissionId, name, email, phone, appointmentDate, areas, purposes, otherPurpose, health, healthDetails, discussed, acknowledgements: agreed, clinicalPhotos: body.clinicalPhotos, marketingPhotos: body.marketingPhotos, photographyDeclined: body.photographyDeclined, dataConsent: true, signatureConsent: true, signature };
}
