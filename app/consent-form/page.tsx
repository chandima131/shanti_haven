import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import ConsentForm from './ConsentForm';
import styles from './ConsentForm.module.css';

export const metadata: Metadata = {
  title: 'Online Pressotherapy Consent Form | Shanti Haven Wellness Clinic',
  description: 'Complete your pressotherapy health screening and consent form online for Shanti Haven Wellness Clinic.',
  alternates: { canonical: '/consent-form' },
  robots: { index: false, follow: false },
};

export default function ConsentPage() {
  return <>
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Shanti Haven home"><Image src="/shanti-haven-logo.png" alt="" width={82} height={82}/><span><strong>Shanti Haven</strong><small>Wellness Clinic</small></span></Link>
      <a className={styles.help} href="tel:+441614574609">Need help? 0161 457 4609</a>
    </header>
    <main id="main-content" className={styles.page}>
      <div className={styles.intro}><Link href="/">Back to home</Link><p className={styles.kicker}>Shanti Haven Wellness Clinic</p><h1>Pressotherapy<br/>consent form</h1><h2 className={styles.documentSubtitle}>Client information &amp; informed consent</h2><p>Please read the treatment information and complete each section. Your completed form will be sent to the clinic for review.</p><div className={styles.notice}>Complete the consent statements after your consultation, once your practitioner has answered your questions. If you have not had your consultation yet, contact us before signing. Submission does not confirm that treatment is suitable for you.</div></div>
      <ConsentForm/>
    </main>
  </>;
}
