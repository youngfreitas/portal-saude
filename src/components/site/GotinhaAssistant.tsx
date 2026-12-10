'use client';
import { FormEvent, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ds';
import {
  GOTINHA_AVATAR,
  GOTINHA_FLOWS,
  matchGotinhaMessage,
  type GotinhaOption,
  type GotinhaPose,
  type GotinhaReply,
} from '@/lib/gotinha-flows';

type ChatMessage =
  | { key: string; from: 'bot'; reply: GotinhaReply }
  | { key: string; from: 'user'; text: string };

function ActionGlyph({ kind }: { kind: 'arrow' | 'phone' | 'external' }) {
  if (kind === 'phone') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    );
  }
  if (kind === 'external') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 3h6v6" />
        <path d="M10 14 21 3" />
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

const INITIAL_MESSAGES: ChatMessage[] = [
  { key: 'm-0', from: 'bot', reply: GOTINHA_FLOWS.inicio },
];

export function GotinhaAssistant() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');

  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const seqRef = useRef(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const panelId = useId();
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 2200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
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

  // Pré-carrega as 5 poses consistentes do Gotinha ao abrir pela primeira vez
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    for (const src of Object.values(GOTINHA_AVATAR)) {
      const img = new window.Image();
      img.src = src;
    }
  }, [open]);

  // Rola suavemente para a última mensagem
  useEffect(() => {
    const el = listRef.current;
    if (!el || !open) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, open]);

  const queueReply = (userText: string, reply: GotinhaReply) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const userKey = `u-${seqRef.current++}`;
    const botKey = `b-${seqRef.current++}`;
    setMessages((prev) => [...prev, { key: userKey, from: 'user', text: userText }]);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setTyping(false);
      setMessages((prev) => [...prev, { key: botKey, from: 'bot', reply }]);
      return;
    }

    setTyping(true);
    timerRef.current = setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [...prev, { key: botKey, from: 'bot', reply }]);
    }, 260);
  };

  const handleOption = (opt: GotinhaOption) => {
    if (typing) return;
    const next = GOTINHA_FLOWS[opt.nextFlow] ?? GOTINHA_FLOWS['fora-escopo'];
    queueReply(opt.label, next);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || typing) return;
    setDraft('');
    const reply = matchGotinhaMessage(cleaned);
    queueReply(cleaned, reply);
  };

  const handleReset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTyping(false);
    setDraft('');
    setMessages([{ key: `m-${seqRef.current++}`, from: 'bot', reply: GOTINHA_FLOWS.inicio }]);
  };

  const lastBotMsg = [...messages].reverse().find((m): m is Extract<ChatMessage, { from: 'bot' }> => m.from === 'bot');
  const activePose: GotinhaPose = typing ? 'thinking' : (lastBotMsg?.reply.pose ?? 'wave');
  const activeOptions = !typing && lastBotMsg?.reply.options ? lastBotMsg.reply.options : [];
  const ti = open ? undefined : -1;

  return (
    <div ref={wrapRef} className={`su-gotinha${open ? ' is-open' : ''}${ready ? ' is-ready' : ''}`}>
      <div
        id={panelId}
        className="su-gotinha__panel"
        role="dialog"
        aria-label="Gotinha — Assistente da Saúde de Ubatuba"
        aria-hidden={!open}
      >
        <div className="su-gotinha__head">
          <div className="su-gotinha__avatar-wrap" aria-hidden="true">
            <img
              src={GOTINHA_AVATAR[activePose]}
              alt=""
              width={44}
              height={44}
              className="su-gotinha__avatar-img"
            />
          </div>
          <div className="su-gotinha__title">
            <div className="su-gotinha__title-row">
              <strong>Gotinha</strong>
              <span className="su-gotinha__badge">Sem IA</span>
            </div>
            <small>Assistente automático · Saúde Ubatuba</small>
          </div>
          <div className="su-gotinha__head-actions">
            <button
              type="button"
              className="su-gotinha__head-btn"
              tabIndex={ti}
              onClick={handleReset}
              title="Recomeçar conversa"
              aria-label="Recomeçar conversa com o Gotinha"
            >
              <Icon name="rotate-ccw" size="sm" />
            </button>
            <button
              type="button"
              className="su-gotinha__head-btn"
              tabIndex={ti}
              onClick={() => setOpen(false)}
              title="Fechar assistente"
              aria-label="Fechar assistente Gotinha"
            >
              <Icon name="x" size="sm" />
            </button>
          </div>
        </div>

        <div ref={listRef} className="su-gotinha__body" aria-live="polite" aria-relevant="additions">
          {messages.map((msg) => {
            if (msg.from === 'user') {
              return (
                <div key={msg.key} className="su-gotinha__row su-gotinha__row--user">
                  <div className="su-gotinha__bubble su-gotinha__bubble--user">{msg.text}</div>
                </div>
              );
            }
            const { reply } = msg;
            return (
              <div key={msg.key} className="su-gotinha__row su-gotinha__row--bot">
                <img
                  src={GOTINHA_AVATAR[reply.pose]}
                  alt=""
                  width={30}
                  height={30}
                  className="su-gotinha__msg-avatar"
                  aria-hidden="true"
                />
                <div className="su-gotinha__bubble su-gotinha__bubble--bot">
                  <p className="su-gotinha__text">{reply.text}</p>
                  {reply.bullets && reply.bullets.length > 0 && (
                    <ul className="su-gotinha__bullets">
                      {reply.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                  {reply.actions && reply.actions.length > 0 && (
                    <div className="su-gotinha__actions">
                      {reply.actions.map((act, i) => {
                        const cls = `su-gotinha__act su-gotinha__act--${act.kind ?? 'secondary'}`;
                        if (act.href.startsWith('/')) {
                          return (
                            <Link
                              key={i}
                              href={act.href}
                              tabIndex={ti}
                              className={cls}
                              onClick={() => setOpen(false)}
                            >
                              <span>{act.label}</span>
                              <ActionGlyph kind="arrow" />
                            </Link>
                          );
                        }
                        return (
                          <a
                            key={i}
                            href={act.href}
                            tabIndex={ti}
                            className={cls}
                            target={act.external ? '_blank' : undefined}
                            rel={act.external ? 'noopener noreferrer' : undefined}
                          >
                            <span>{act.label}</span>
                            <ActionGlyph kind={act.href.startsWith('tel:') ? 'phone' : 'external'} />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {typing && (
            <div className="su-gotinha__row su-gotinha__row--bot">
              <img
                src={GOTINHA_AVATAR.thinking}
                alt=""
                width={30}
                height={30}
                className="su-gotinha__msg-avatar"
                aria-hidden="true"
              />
              <div className="su-gotinha__bubble su-gotinha__bubble--bot su-gotinha__typing">
                <span className="su-gotinha__sr">Gotinha está consultando o guia…</span>
                <span className="su-gotinha__dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          )}

          {activeOptions.length > 0 && (
            <div className="su-gotinha__options" role="group" aria-label="Opções de assuntos">
              {activeOptions.map((opt) => (
                <button
                  key={`${lastBotMsg?.key}-${opt.nextFlow}-${opt.label}`}
                  type="button"
                  tabIndex={ti}
                  className="su-gotinha__chip"
                  onClick={() => handleOption(opt)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <form className="su-gotinha__form" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            className="su-gotinha__input"
            tabIndex={ti}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Digite sua dúvida (ex.: vacina, UPA, farmácia)..."
            aria-label="Digite sua dúvida para o Gotinha"
            maxLength={180}
            autoComplete="off"
          />
          <button
            type="submit"
            className="su-gotinha__send"
            tabIndex={ti}
            disabled={!draft.trim() || typing}
            aria-label="Enviar mensagem"
            title="Enviar mensagem"
          >
            <Icon name="send" size="sm" />
          </button>
        </form>

        <div className="su-gotinha__foot">
          Fluxos pré-cadastrados (sem IA) · Emergências: <a href="tel:192" tabIndex={ti}>ligue 192</a>
        </div>
      </div>

      <button
        type="button"
        className="su-gotinha__fab"
        aria-expanded={open}
        aria-controls={panelId}
        title={open ? 'Fechar assistente Gotinha' : 'Gotinha — Assistente da Saúde'}
        aria-label={open ? 'Fechar assistente Gotinha' : 'Abrir Gotinha — assistente da Saúde de Ubatuba'}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="su-gotinha__pulse" aria-hidden="true" />
        <img
          src={GOTINHA_AVATAR.wave}
          alt=""
          width={48}
          height={48}
          className="su-gotinha__fab-img"
          aria-hidden="true"
        />
        <span className="su-gotinha__fab-close" aria-hidden="true">
          <Icon name="x" size="lg" />
        </span>
        <span className="su-gotinha__dot" aria-hidden="true" />
      </button>
    </div>
  );
}
