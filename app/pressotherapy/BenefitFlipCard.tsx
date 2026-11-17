'use client';

import Image from 'next/image';
import { useId, useState } from 'react';
import styles from './BenefitFlipCard.module.css';

type Benefit = {
  icon: string;
  title: string;
  text: string;
  audience: string;
  image: string;
};

function CardIcon({ type }: { type: string }) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {type === 'legs' && <><path d="M20 6v13l-5 13-5 8h8l7-10 3-10V6M28 20l3 12 7 8h-8l-7-8"/><path d="M18 22h9"/></>}
    {type === 'movement' && <><path d="M13 24h22M8 16H4v16h4M40 16h4v16h-4"/><rect x="8" y="11" width="5" height="26" rx="1"/><rect x="35" y="11" width="5" height="26" rx="1"/></>}
    {type === 'flow' && <><path d="M12 21V6m-4 5 4-5 4 5M24 21V6m-4 5 4-5 4 5M36 21V6m-4 5 4-5 4 5M6 28q4-5 9 0t9 0 9 0 9 0M6 35q4-5 9 0t9 0 9 0 9 0M6 42q4-5 9 0t9 0 9 0 9 0"/></>}
    {type === 'calm' && <><path d="M24 39C14 31 14 20 24 8c10 12 10 23 0 31ZM24 39C10 39 4 29 5 18c10 1 17 7 19 21ZM24 39c14 0 20-10 19-21-10 1-17 7-19 21Z"/><path d="M18 22c-3-7-6-10-10-12l-1 10M30 22c3-7 6-10 10-12l1 10"/></>}
  </svg>;
}

export function BenefitFlipCard({ benefit }: { benefit: Benefit }) {
  const [flipped, setFlipped] = useState(false);
  const detailsId = useId();

  return <button
    type="button"
    className={styles.card}
    data-flipped={flipped}
    aria-expanded={flipped}
    aria-controls={detailsId}
    aria-label={flipped ? `${benefit.title}. ${benefit.text} ${benefit.audience}. Show image.` : `${benefit.title}: view details`}
    onClick={() => setFlipped((value) => !value)}
  >
    <span className={styles.inner}>
      <span className={styles.front} aria-hidden={flipped}>
        <span className={styles.photo}>
          <Image src={benefit.image} alt="" fill sizes="(max-width: 520px) 300px, (max-width: 820px) 50vw, 25vw" />
          <span className={styles.icon}><CardIcon type={benefit.icon} /></span>
        </span>
        <span className={styles.frontCopy}>
          <span className={styles.title}>{benefit.title}</span>
          <span className={styles.prompt}>View details <span aria-hidden="true">↻</span></span>
        </span>
      </span>
      <span className={styles.back} id={detailsId} aria-hidden={!flipped}>
        <span className={styles.title}>{benefit.title}</span>
        <span className={styles.description}>{benefit.text}</span>
        <span className={styles.audience}>{benefit.audience}</span>
        <span className={styles.prompt}>Back to photo <span aria-hidden="true">↻</span></span>
      </span>
    </span>
  </button>;
}
