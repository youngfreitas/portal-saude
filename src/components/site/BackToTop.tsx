'use client';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ds';

export function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 460);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const top = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      className={`su-topbtn${show ? ' is-visible' : ''}`}
      onClick={top}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
    >
      <Icon name="arrow-up" size="md" />
    </button>
  );
}
