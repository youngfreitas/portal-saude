'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** Barra fina de progresso no topo durante navegações internas entre páginas. */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<'idle' | 'loading' | 'finishing'>('idle');
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const clear = () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest('a');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || a.target === '_blank' || a.hasAttribute('download')) return;
      try {
        const dest = new URL(href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;
        clear();
        setState('loading');
        timer.current = window.setTimeout(() => setState('idle'), 6000);
      } catch {
        // URL inválida: ignora
      }
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      clear();
    };
  }, []);

  useEffect(() => {
    setState((prev) => {
      if (prev === 'idle') return 'idle';
      return 'finishing';
    });
    const t = window.setTimeout(() => setState('idle'), 320);
    return () => window.clearTimeout(t);
  }, [pathname, searchParams]);

  if (state === 'idle') return null;
  return (
    <div className={`su-navprog su-navprog--${state}`} aria-hidden="true">
      <span className="su-navprog__bar" />
    </div>
  );
}
