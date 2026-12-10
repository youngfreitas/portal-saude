'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ds';

const KEY = 'su_a11y';
type Prefs = { scale: number; contrast: boolean };

function apply(p: Prefs) {
  document.documentElement.style.setProperty('--font-scale', String(p.scale));
  if (p.contrast) document.documentElement.dataset.contrast = 'high';
  else delete document.documentElement.dataset.contrast;
}

export function A11yTools() {
  const [p, setP] = useState<Prefs>({ scale: 1, contrast: false });
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (raw) { const v = { scale: Math.min(1.4, Math.max(0.85, Number(raw.scale) || 1)), contrast: !!raw.contrast }; setP(v); apply(v); }
    } catch {}
  }, []);
  const set = (v: Prefs) => { setP(v); apply(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  return (
    <>
      <Link href="/acessibilidade" title="Acessibilidade">
        <Icon name="accessibility" size={14} />
        <span className="su-topbar__full">Acessibilidade</span>
        <span className="su-topbar__short" aria-hidden="true">Acessib.</span>
      </Link>
      <span className="su-topbar__sep" aria-hidden="true" />
      <span className="su-topbar__zoom" role="group" aria-label="Tamanho do texto">
        <button type="button" aria-label="A− diminuir texto" onClick={() => set({ ...p, scale: Math.max(0.85, +(p.scale - 0.1).toFixed(2)) })}>A−</button>
        <button type="button" aria-label="A+ aumentar texto" onClick={() => set({ ...p, scale: Math.min(1.4, +(p.scale + 0.1).toFixed(2)) })}>A+</button>
      </span>
      <span className="su-topbar__sep" aria-hidden="true" />
      <button type="button" aria-pressed={p.contrast} title="Alto contraste" onClick={() => set({ ...p, contrast: !p.contrast })}>
        <Icon name="contrast" size={14} />
        <span className="su-topbar__full">Alto contraste</span>
        <span className="su-topbar__short" aria-hidden="true">Contraste</span>
      </button>
    </>
  );
}
