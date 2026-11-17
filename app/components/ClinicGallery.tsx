'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import styles from './ClinicGallery.module.css';

const photos = [
  { src: '/clinic-main.png', alt: 'Shanti Haven reception with comfortable seating and warm lighting', caption: 'Our reception' },
  { src: '/clinic-treatment-room.png', alt: 'Shanti Haven treatment room with a pressotherapy bed and mountain artwork', caption: 'Our treatment room' },
];

export default function ClinicGallery() {
  const [selected, setSelected] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (selected === null) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);

  const photo = selected === null ? null : photos[selected];

  return <>
    <div className="gallery" aria-label="Shanti Haven clinic gallery">
      {photos.map((item, index) => <button
        key={item.src}
        type="button"
        className={`photo ${index === 0 ? 'photo-main' : ''} ${styles.thumbnail}`}
        aria-label={`Enlarge photo: ${item.caption}`}
        aria-haspopup="dialog"
        onClick={() => setSelected(index)}
      >
        <Image src={item.src} alt={item.alt} fill sizes="(max-width: 560px) 100vw, (max-width: 960px) 50vw, 55vw" />
        <span className={styles.hint} aria-hidden="true">View photo <span>↗</span></span>
      </button>)}
    </div>
    <dialog
      ref={dialogRef}
      className={styles.viewer}
      aria-label={photo?.caption ?? 'Clinic photo'}
      onCancel={() => setSelected(null)}
      onClose={() => setSelected(null)}
      onClick={(event) => {
        if (event.target === event.currentTarget) setSelected(null);
      }}
    >
      {photo && <div className={styles.content}>
        <div className={styles.toolbar}>
          <span>{photo.caption}</span>
          <button type="button" autoFocus className={styles.close} onClick={() => setSelected(null)} aria-label="Close expanded photo">Close <span aria-hidden="true">×</span></button>
        </div>
        <div className={styles.image}>
          <Image src={photo.src} alt={photo.alt} fill sizes="96vw" />
        </div>
      </div>}
    </dialog>
  </>;
}
