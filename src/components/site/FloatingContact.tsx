'use client';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ds';
import { telHref } from '@/lib/format';

export function FloatingContact({
  phone,
  ombudsmanUrl,
}: {
  phone?: string;
  ombudsmanUrl?: string;
}) {
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const t = setTimeout(() => setNudge(true), 2400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointer = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open]);

  const mainPhone = phone || '(12) 3834-2300';
  const ouvidoriaHref = ombudsmanUrl && /^https?:/.test(ombudsmanUrl) ? ombudsmanUrl : '/contatos#ouvidoria';
  const ti = open ? undefined : -1;

  return (
    <div ref={wrapRef} className={`su-fchat${open ? ' is-open' : ''}${nudge ? ' is-ready' : ''}`}>
      <div
        id={panelId}
        className="su-fchat__panel"
        role="dialog"
        aria-label="Canais rápidos de atendimento"
        aria-hidden={!open}
      >
        <div className="su-fchat__head">
          <span className="su-fchat__avatar" aria-hidden="true">
            <Icon name="message-square" size="sm" />
          </span>
          <div className="su-fchat__title">
            <strong>Fale com a Saúde</strong>
            <small>Canais oficiais de Ubatuba</small>
          </div>
          <button
            type="button"
            className="su-fchat__close"
            tabIndex={ti}
            onClick={() => setOpen(false)}
            aria-label="Fechar canais de contato"
          >
            <Icon name="x" size="sm" />
          </button>
        </div>

        <div className="su-fchat__links">
          <Link href="/contatos" tabIndex={ti} className="su-fchat__item su-fchat__item--primary" onClick={() => setOpen(false)}>
            <span className="su-fchat__item-icon" aria-hidden="true"><Icon name="mail" size="sm" /></span>
            <span>
              <strong>Enviar mensagem</strong>
              <small>Formulário e telefones dos setores</small>
            </span>
            <Icon name="arrow-right" size="sm" />
          </Link>

          <Link href={ouvidoriaHref} tabIndex={ti} className="su-fchat__item" onClick={() => setOpen(false)}>
            <span className="su-fchat__item-icon" aria-hidden="true"><Icon name="phone-call" size="sm" /></span>
            <span>
              <strong>Ouvidoria da Saúde</strong>
              <small>(12) 3834-2321 · Elogios e denúncias</small>
            </span>
          </Link>

          <a href={telHref(mainPhone)} tabIndex={ti} className="su-fchat__item">
            <span className="su-fchat__item-icon" aria-hidden="true"><Icon name="phone" size="sm" /></span>
            <span>
              <strong>Sede da Secretaria</strong>
              <small>{mainPhone} · Seg a sex, 8h às 17h</small>
            </span>
          </a>

          <a href="tel:192" tabIndex={ti} className="su-fchat__item su-fchat__item--sos">
            <span className="su-fchat__item-icon" aria-hidden="true"><Icon name="ambulance" size="sm" /></span>
            <span>
              <strong>Emergência · SAMU 192</strong>
              <small>Atendimento móvel 24 horas</small>
            </span>
          </a>
        </div>
      </div>

      <button
        type="button"
        className="su-fchat__fab"
        aria-expanded={open}
        aria-controls={panelId}
        title={open ? 'Fechar canais de contato' : 'Fale conosco'}
        aria-label={open ? 'Fechar canais de contato' : 'Fale conosco — abrir canais de contato'}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="su-fchat__pulse" aria-hidden="true" />
        <span className="su-fchat__icon" aria-hidden="true">
          <Icon name={open ? 'x' : 'message-square'} size="lg" />
        </span>
        <span className="su-fchat__dot" aria-hidden="true" />
      </button>
    </div>
  );
}
