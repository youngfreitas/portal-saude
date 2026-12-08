'use client';
import { useMemo, useState } from 'react';
import { Button, Icon } from '@/components/ds';

export type OrgNode = {
  id: number;
  name: string;
  kind: string;
  description: string | null;
  people: { name: string; role: string }[];
  children: OrgNode[];
};

const KINDS: Record<string, { label: string; icon: string }> = {
  secretaria: { label: 'Secretaria', icon: 'landmark' },
  gabinete: { label: 'Gabinete', icon: 'briefcase' },
  colegiado: { label: 'Colegiado', icon: 'users' },
  departamento: { label: 'Diretoria / Departamento', icon: 'building-2' },
  setor: { label: 'Setor / Coordenação', icon: 'layers' },
};

const FILTER_OPTIONS = [
  { key: 'all', label: 'Toda a estrutura' },
  { key: 'departamento', label: 'Diretorias' },
  { key: 'gabinete', label: 'Gabinete' },
  { key: 'colegiado', label: 'Colegiado' },
] as const;

type FilterKey = (typeof FILTER_OPTIONS)[number]['key'];

const kindOf = (k: string) => KINDS[k] ?? KINDS.setor;
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function collectIds(n: OrgNode, acc: number[] = []) {
  acc.push(n.id);
  n.children.forEach((c) => collectIds(c, acc));
  return acc;
}

function countDesc(n: OrgNode): number {
  return n.children.reduce((t, c) => t + 1 + countDesc(c), 0);
}

function nodeMatches(n: OrgNode, q: string): boolean {
  if (!q) return true;
  if (norm(n.name).includes(q)) return true;
  if (n.description && norm(n.description).includes(q)) return true;
  if (n.people.some((p) => norm(p.name).includes(q) || norm(p.role).includes(q))) return true;
  return n.children.some((c) => nodeMatches(c, q));
}

function selfMatches(n: OrgNode, q: string): boolean {
  if (!q) return false;
  if (norm(n.name).includes(q)) return true;
  if (n.description && norm(n.description).includes(q)) return true;
  return n.people.some((p) => norm(p.name).includes(q) || norm(p.role).includes(q));
}

/**
 * Calcula larguras equilibradas em um grid Bento de 12 colunas:
 * pares com volumes diferentes recebem proporção 7/5; pares equivalentes 6/6; item ímpar final ocupa 12.
 */
function computeBentoSpans(items: OrgNode[]): number[] {
  const spans: number[] = new Array(items.length).fill(6);
  for (let i = 0; i < items.length; i += 2) {
    if (i + 1 >= items.length) {
      spans[i] = 12;
      break;
    }
    const a = items[i];
    const b = items[i + 1];
    const wa = a.children.length * 2 + a.people.length;
    const wb = b.children.length * 2 + b.people.length;
    if (wa >= wb + 3) {
      spans[i] = 7;
      spans[i + 1] = 5;
    } else if (wb >= wa + 3) {
      spans[i] = 5;
      spans[i + 1] = 7;
    } else {
      spans[i] = 6;
      spans[i + 1] = 6;
    }
  }
  return spans;
}

function SubSectorCard({
  node,
  selected,
  onSelect,
  highlight,
}: {
  node: OrgNode;
  selected: boolean;
  onSelect: () => void;
  highlight: boolean;
}) {
  const k = kindOf(node.kind);
  const vacant = node.people.length === 0 && Boolean(node.description && /sem titular|vac[âa]ncia|exonera/i.test(node.description));
  return (
    <div className={`orgb-sub${selected ? ' is-selected' : ''}${highlight ? ' is-match' : ''}`}>
      <button type="button" className="orgb-sub__head" onClick={onSelect} aria-expanded={selected}>
        <span className="orgb-sub__icon" aria-hidden="true"><Icon name={k.icon} size="sm" /></span>
        <span className="orgb-sub__info">
          <span className="orgb-sub__name">{node.name}</span>
          {node.people.length > 0 ? (
            <span className="orgb-sub__people">
              {node.people.map((p) => (
                <span key={p.name + p.role} className="orgb-sub__person">
                  <Icon name="user-round" size="sm" />
                  <span><strong>{p.name}</strong><em>{p.role}</em></span>
                </span>
              ))}
            </span>
          ) : vacant ? (
            <span className="orgb-vacant">Sem titular designado</span>
          ) : null}
        </span>
        {node.description && (
          <span className="orgb-sub__chev" aria-hidden="true">
            <Icon name="chevron-down" size="sm" />
          </span>
        )}
      </button>
      {selected && node.description && <p className="orgb-sub__desc">{node.description}</p>}
      {node.children.length > 0 && (
        <div className="orgb-sub__nested">
          {node.children.map((gc) => (
            <div key={gc.id} className="orgb-nested-item">
              <strong>{gc.name}</strong>
              {gc.people.map((p) => (
                <span key={p.name + p.role}>{p.name} · {p.role}</span>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BentoCard({
  node,
  span,
  isOpen,
  onToggle,
  selectedId,
  onSelect,
  query,
}: {
  node: OrgNode;
  span: number;
  isOpen: boolean;
  onToggle: () => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  query: string;
}) {
  const kindKey = KINDS[node.kind] ? node.kind : 'setor';
  const k = kindOf(node.kind);
  const hasChildren = node.children.length > 0;
  const descOpen = selectedId === node.id;
  const visibleChildren = useMemo(
    () => (query ? node.children.filter((c) => nodeMatches(c, query) || selfMatches(node, query)) : node.children),
    [node, query],
  );
  const showChildren = hasChildren && (isOpen || Boolean(query));
  const twoColSub = span >= 7 && visibleChildren.length >= 2;

  return (
    <article className={`orgb-card orgb-card--${kindKey} orgb-span-${span}${selfMatches(node, query) ? ' is-match' : ''}`}>
      <div className="orgb-card__top">
        <div className="orgb-card__id">
          <span className="orgb-card__icon" aria-hidden="true"><Icon name={k.icon} size="md" /></span>
          <div className="orgb-card__titles">
            <span className="orgb-card__kind">{k.label}</span>
            <h3 className="orgb-card__name">{node.name}</h3>
          </div>
        </div>
        {hasChildren && (
          <button
            type="button"
            className={`orgb-pill${showChildren ? ' is-open' : ''}`}
            onClick={onToggle}
            aria-expanded={showChildren}
            aria-label={`${showChildren ? 'Recolher' : 'Expandir'} ${node.children.length} ${node.children.length === 1 ? 'setor' : 'setores'} de ${node.name}`}
          >
            <Icon name="chevron-down" size="sm" />
            <span>{node.children.length} {node.children.length === 1 ? 'setor' : 'setores'}</span>
          </button>
        )}
      </div>

      {node.people.length > 0 && (
        <div className="orgb-people">
          {node.people.map((p) => (
            <div key={p.name + p.role} className="orgb-person">
              <span className="orgb-person__avatar" aria-hidden="true"><Icon name="user-round" size="sm" /></span>
              <span className="orgb-person__text">
                <strong>{p.name}</strong>
                <small>{p.role}</small>
              </span>
            </div>
          ))}
        </div>
      )}

      {node.description && (
        <div className="orgb-about">
          <button type="button" className="orgb-about__btn" onClick={() => onSelect(node.id)} aria-expanded={descOpen}>
            <Icon name="info" size="sm" />
            <span>{descOpen ? 'Ocultar atribuições' : 'Ver atribuições da área'}</span>
          </button>
          {descOpen && <p className="orgb-about__desc">{node.description}</p>}
        </div>
      )}

      {!showChildren && hasChildren && (
        <div className="orgb-preview" aria-hidden="true">
          {node.children.slice(0, 3).map((c) => (
            <span key={c.id} className="orgb-preview__tag">{c.name}</span>
          ))}
          {node.children.length > 3 && <span className="orgb-preview__more">+{node.children.length - 3}</span>}
        </div>
      )}

      {showChildren && (
        <div className={`orgb-subs${twoColSub ? ' orgb-subs--2' : ''}`}>
          {visibleChildren.map((c) => (
            <SubSectorCard
              key={c.id}
              node={c}
              selected={selectedId === c.id}
              onSelect={() => onSelect(c.id)}
              highlight={selfMatches(c, query)}
            />
          ))}
        </div>
      )}
    </article>
  );
}

export function OrgChart({ roots }: { roots: OrgNode[] }) {
  const allIds = useMemo(() => roots.flatMap((r) => collectIds(r)), [roots]);
  const total = allIds.length;
  const sub = useMemo(() => roots.reduce((t, r) => t + countDesc(r), 0), [roots]);

  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [queryRaw, setQueryRaw] = useState('');
  const [kindFilter, setKindFilter] = useState<FilterKey>('all');

  const query = norm(queryRaw.trim());
  const expandableIds = useMemo(() => {
    const ids: number[] = [];
    for (const r of roots) {
      for (const c of r.children) {
        if (c.children.length > 0) ids.push(c.id);
      }
    }
    return ids;
  }, [roots]);

  const toggle = (id: number) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const select = (id: number) => setSelectedId((curr) => (curr === id ? null : id));

  return (
    <div className="orgb">
      <div className="orgb-toolbar" role="toolbar" aria-label="Controles do organograma">
        <div className="orgb-search">
          <Icon name="search" size="sm" />
          <label htmlFor="orgb-q" className="su-sr-only">Filtrar diretoria, setor ou titular</label>
          <input
            id="orgb-q"
            type="search"
            value={queryRaw}
            onChange={(e) => setQueryRaw(e.target.value)}
            placeholder="Filtrar diretoria, setor ou titular…"
          />
          {queryRaw && (
            <button type="button" className="orgb-search__clear" onClick={() => setQueryRaw('')} aria-label="Limpar busca">
              <Icon name="x" size="sm" />
            </button>
          )}
        </div>
        <div className="orgb-actions">
          <Button size="sm" variant="secondary" onClick={() => setOpen(new Set(expandableIds))}>
            <Icon name="list-tree" size="sm" />Expandir tudo
          </Button>
          <Button size="sm" variant="secondary" onClick={() => { setOpen(new Set()); setSelectedId(null); }}>
            <Icon name="chevrons-down-up" size="sm" />Recolher
          </Button>
          <Button size="sm" href="/secretaria/organograma/pdf" external>
            <Icon name="download" size="sm" />Baixar PDF
          </Button>
        </div>
      </div>

      <div className="orgb-filters" role="group" aria-label="Filtrar por tipo de área">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={`orgb-filter${kindFilter === opt.key ? ' is-active' : ''}`}
            aria-pressed={kindFilter === opt.key}
            onClick={() => setKindFilter(opt.key)}
          >
            {opt.label}
          </button>
        ))}
        <span className="orgb-count">{total} áreas · {sub} subordinadas</span>
      </div>

      {roots.map((root) => {
        const filteredChildren = root.children.filter((c) => {
          const matchesKind = kindFilter === 'all' || c.kind === kindFilter;
          const matchesQuery = !query || nodeMatches(c, query);
          return matchesKind && matchesQuery;
        });
        const spans = computeBentoSpans(filteredChildren);
        const rootKind = kindOf(root.kind);

        return (
          <section key={root.id} className="orgb-section" aria-label={root.name}>
            {/* Hero Bento Card da Secretaria */}
            <div className="orgb-hero">
              <div className="orgb-hero__main">
                <span className="orgb-hero__icon" aria-hidden="true"><Icon name={rootKind.icon} size="lg" /></span>
                <div className="orgb-hero__copy">
                  <span className="orgb-hero__kind">{rootKind.label} · Estrutura oficial</span>
                  <h2 className="orgb-hero__title">{root.name}</h2>
                  {root.description && <p className="orgb-hero__desc">{root.description}</p>}
                </div>
              </div>
              {root.people.length > 0 && (
                <div className="orgb-hero__leaders">
                  {root.people.map((p) => (
                    <div key={p.name + p.role} className="orgb-hero__leader">
                      <span className="orgb-hero__leader-icon" aria-hidden="true"><Icon name="user-round" size="sm" /></span>
                      <span>
                        <small>{p.role}</small>
                        <strong>{p.name}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Grade Bento das Diretorias, Gabinete e Colegiado */}
            {filteredChildren.length > 0 ? (
              <div className="orgb-grid">
                {filteredChildren.map((child, idx) => (
                  <BentoCard
                    key={child.id}
                    node={child}
                    span={spans[idx]}
                    isOpen={open.has(child.id)}
                    onToggle={() => toggle(child.id)}
                    selectedId={selectedId}
                    onSelect={select}
                    query={query}
                  />
                ))}
              </div>
            ) : (
              <div className="orgb-empty">
                <Icon name="search" size="md" />
                <p>Nenhuma diretoria, setor ou titular encontrado para <strong>“{queryRaw}”</strong>.</p>
                <Button size="sm" variant="secondary" onClick={() => { setQueryRaw(''); setKindFilter('all'); }}>
                  Limpar filtros
                </Button>
              </div>
            )}
          </section>
        );
      })}

      <ul className="orgc-legend" aria-label="Legenda">
        {Object.entries(KINDS).map(([k, v]) => (
          <li key={k}><span className={`orgc-dot orgc-dot--${k}`} aria-hidden="true"><Icon name={v.icon} size={12} /></span> {v.label}</li>
        ))}
      </ul>
    </div>
  );
}
