'use client';
import { useEffect, useState } from 'react';

// Controla se a abertura já foi exibida nesta carga do documento.
// Recarregar a página inicial (F5) reinicia o módulo e exibe novamente;
// navegar internamente (inclusive voltar para "/") não reexibe.
let handledInThisLoad = false;

export function SplashScreen() {
  const [phase, setPhase] = useState<'idle' | 'show' | 'exit' | 'done'>('idle');

  useEffect(() => {
    const clearHtmlAttr = () => document.documentElement.removeAttribute('data-splash');
    if (handledInThisLoad) {
      clearHtmlAttr();
      setPhase('done');
      return;
    }
    handledInThisLoad = true;

    const isHome = window.location.pathname === '/';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isHome || reduced) {
      clearHtmlAttr();
      setPhase('done');
      return;
    }

    setPhase('show');
    const tExit = window.setTimeout(() => {
      setPhase('exit');
      clearHtmlAttr();
    }, 1150);
    const tDone = window.setTimeout(() => {
      setPhase('done');
    }, 1650);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearHtmlAttr();
        setPhase('done');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
      window.removeEventListener('keydown', onKey);
      clearHtmlAttr();
    };
  }, []);

  if (phase === 'idle' || phase === 'done') return null;

  const dismiss = () => {
    document.documentElement.removeAttribute('data-splash');
    setPhase('exit');
    window.setTimeout(() => setPhase('done'), 420);
  };

  return (
    <div
      className={`su-splash${phase === 'exit' ? ' is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Carregando Portal da Secretaria Municipal de Saúde de Ubatuba"
      onClick={dismiss}
    >
      <div className="su-splash__glow" aria-hidden="true" />
      <div className="su-splash__inner">
        <div className="su-splash__emblem">
          <span className="su-splash__ring" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/brasao-ubatuba.png" alt="Brasão da Prefeitura Municipal de Ubatuba" width={92} height={92} />
        </div>
        <div className="su-splash__text">
          <span className="su-splash__over">Prefeitura Municipal de Ubatuba</span>
          <strong className="su-splash__title">Secretaria Municipal de Saúde</strong>
        </div>
        <div className="su-splash__track" aria-hidden="true">
          <span className="su-splash__bar" />
        </div>
      </div>
    </div>
  );
}
