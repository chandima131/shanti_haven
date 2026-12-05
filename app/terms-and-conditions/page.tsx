import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import terms from './terms.json';
import styles from './TermsPage.module.css';

export const metadata: Metadata = {
  title: 'Terms and Conditions | Shanti Haven',
  description: 'Terms and conditions for Shanti Haven Wellness Clinic bookings, payments, promotions, treatment packages, cancellations and refunds.',
  alternates: { canonical: '/terms-and-conditions' },
};

type TermsBlock = {
  type: string;
  text?: string;
  rows?: string[][];
};

function TermsBlocks({ blocks }: { blocks: TermsBlock[] }) {
  const content = [];

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.type === 'table' && block.rows) {
      const [headings, ...rows] = block.rows;
      content.push(
        <div className={styles.tableWrap} key={index} tabIndex={0} role="region" aria-label={`${headings[0]} table`}>
          <table>
            <thead><tr>{headings.map((heading) => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
            <tbody>{rows.map((row, rowIndex) => (
              <tr key={rowIndex}>{row.map((cell, cellIndex) => cellIndex === 0
                ? <th scope="row" key={cellIndex}>{cell}</th>
                : <td key={cellIndex}>{cell}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>,
      );
    } else if (block.type === 'list-item') {
      const start = index;
      const items = [block.text];
      while (blocks[index + 1]?.type === 'list-item') items.push(blocks[++index].text);
      content.push(<ul key={start}>{items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul>);
    } else if (block.type === 'subheading') {
      content.push(<h3 key={index}>{block.text}</h3>);
    } else {
      content.push(<p key={index}>{block.text}</p>);
    }
  }

  return content;
}

export default function TermsPage() {
  return <>
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Shanti Haven home">
        <Image src="/shanti-haven-logo.png" alt="" width={82} height={82} />
        <span><strong>Shanti Haven</strong><small>Wellness Clinic</small></span>
      </Link>
      <nav aria-label="Main navigation">
        <Link href="/#services">Services</Link>
        <Link href="/#about">About us</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
      <Link className="nav-cta" href="/#booking">Book an appointment</Link>
    </header>
    <main id="main-content" className={styles.page}>
      <div className={styles.intro}>
        <Link className={styles.homeLink} href="/">Back to home</Link>
        <p className={styles.kicker}>Shanti Haven Wellness Clinic</p>
        <h1>Terms and Conditions</h1>
        <p className={styles.subtitle}>{terms.intro[2]}</p>
        <p className={styles.business}>{terms.intro[3]}</p>
        <p className={styles.effective}>{terms.intro[4]}</p>
      </div>
      <nav className={styles.contents} aria-label="Terms and conditions sections">
        <h2>On this page</h2>
        <ol>{terms.sections.map((section) => (
          <li key={section.number}><a href={`#section-${section.number}`}>{section.title}</a></li>
        ))}</ol>
      </nav>
      <article className={styles.article} aria-label="Terms and conditions">
        {terms.sections.map((section) => (
          <section key={section.number} id={`section-${section.number}`} aria-labelledby={`heading-${section.number}`}>
            <h2 id={`heading-${section.number}`}>{section.number}. {section.title}</h2>
            <TermsBlocks blocks={section.blocks} />
          </section>
        ))}
        <a className={styles.homeLink} href="#main-content">Back to top</a>
      </article>
    </main>
  </>;
}
