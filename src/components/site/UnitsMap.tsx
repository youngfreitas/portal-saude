'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Card, Field, Icon, Select } from '@/components/ds';
import {
  FULL_VIEWBOX,
  MAP_REGIONS,
  UBATUBA_MAP,
  resolveUnitPolygon,
  spreadUnitPositions,
  type MapPolygon,
  type ViewBox,
} from '@/lib/ubatuba-map';

export type MapUnit = {
  id: number;
  slug: string;
  name: string;
  address: string | null;
  category: string | null;
  categoryId: number | null;
  neighborhood: string | null;
  phone: string | null;
  hours: string | null;
};

const CATEGORY_COLORS: Record<number, string> = {
  1: '#185fa5', // UBS — azul institucional
  2: '#0f766e', // ESF — teal
  3: '#c81e1e', // Pronto atendimento / UPA 24h — vermelho urgência
  4: '#0284c7', // Atenção especializada — azul celeste
  5: '#7c3aed', // CAPS — roxo saúde mental
  6: '#d97706', // Vigilância em Saúde — âmbar
  7: '#15803d', // Farmácia — verde esmeralda
  8: '#475569', // Outros serviços — cinza ardósia
};

const FALLBACK_COLORS = ['#185fa5', '#0f766e', '#c81e1e', '#0284c7', '#7c3aed', '#d97706', '#15803d', '#475569'];

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function clampViewBox(vb: ViewBox): ViewBox {
  const minW = 72;
  const maxW = FULL_VIEWBOX.w;
  const w = Math.max(minW, Math.min(maxW, vb.w));
  const aspect = FULL_VIEWBOX.h / FULL_VIEWBOX.w;
  const h = w * aspect;
  const padX = w * 0.25;
  const padY = h * 0.25;
  const x = Math.max(FULL_VIEWBOX.x - padX, Math.min(FULL_VIEWBOX.x + FULL_VIEWBOX.w - w + padX, vb.x));
  const y = Math.max(FULL_VIEWBOX.y - padY, Math.min(FULL_VIEWBOX.y + FULL_VIEWBOX.h - h + padY, vb.y));
  return { x, y, w, h };
}

function boxForPolygon(poly: MapPolygon, count: number): ViewBox {
  const [minx, miny, maxx, maxy] = poly.bbox;
  const bw = Math.max(maxx - minx, 22);
  const bh = Math.max(maxy - miny, 18);
  const padFactor = count >= 8 ? 4.4 : count >= 3 ? 3.8 : 3.2;
  const aspect = FULL_VIEWBOX.h / FULL_VIEWBOX.w;
  let w = Math.max(bw * padFactor, count >= 8 ? 140 : 120);
  let h = w * aspect;
  if (h < bh * padFactor) {
    h = bh * padFactor;
    w = h / aspect;
  }
  return clampViewBox({ x: poly.cx - w / 2, y: poly.cy - h / 2, w, h });
}

type HoverInfo =
  | { kind: 'unit'; unit: MapUnit; polyName: string; color: string }
  | { kind: 'cluster'; poly: MapPolygon; count: number }
  | { kind: 'poly'; poly: MapPolygon; count: number }
  | null;

export function UnitsMap({
  all,
  categories,
  initialSlug,
}: {
  all: MapUnit[];
  categories: { id: number; name: string }[];
  initialSlug?: string;
}) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('');
  const [hood, setHood] = useState('');
  const [selected, setSelected] = useState<string | null>(initialSlug ?? null);
  const [activePolyId, setActivePolyId] = useState<number | null>(null);
  const [hover, setHover] = useState<HoverInfo>(null);
  const [activeRegion, setActiveRegion] = useState<'all' | 'norte' | 'centro' | 'sul' | null>('all');

  const [vb, setVb] = useState<ViewBox>(FULL_VIEWBOX);
  const vbRef = useRef<ViewBox>(FULL_VIEWBOX);
  vbRef.current = vb;
  const animRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ sx: number; sy: number; startVb: ViewBox; moved: boolean } | null>(null);
  const [panning, setPanning] = useState(false);

  const colorOf = useCallback(
    (categoryId: number | null) => {
      if (categoryId != null && CATEGORY_COLORS[categoryId]) return CATEGORY_COLORS[categoryId];
      const idx = categories.findIndex((c) => c.id === categoryId);
      return FALLBACK_COLORS[(idx + FALLBACK_COLORS.length) % FALLBACK_COLORS.length] ?? '#185fa5';
    },
    [categories],
  );

  // Mapeia cada unidade ao seu polígono oficial de bairro no SVG de Ubatuba
  const mappedAll = useMemo(
    () =>
      all.map((u) => ({
        unit: u,
        polygon: resolveUnitPolygon(u),
      })),
    [all],
  );

  const hoods = useMemo(
    () => [...new Set(all.map((u) => u.neighborhood).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [all],
  );

  const qNorm = norm(query.trim());

  const visibleMapped = useMemo(
    () =>
      mappedAll.filter(({ unit, polygon }) => {
        if (cat && String(unit.categoryId) !== cat) return false;
        if (hood && unit.neighborhood !== hood) return false;
        if (qNorm) {
          const hay = norm([unit.name, unit.neighborhood ?? '', unit.address ?? '', polygon.name, unit.category ?? ''].join(' '));
          if (!hay.includes(qNorm)) return false;
        }
        return true;
      }),
    [mappedAll, cat, hood, qNorm],
  );

  // Agrupa unidades visíveis por polígono de bairro
  const groupsByPoly = useMemo(() => {
    const map = new Map<number, { polygon: MapPolygon; units: MapUnit[] }>();
    for (const item of visibleMapped) {
      const prev = map.get(item.polygon.id);
      if (prev) prev.units.push(item.unit);
      else map.set(item.polygon.id, { polygon: item.polygon, units: [item.unit] });
    }
    return map;
  }, [visibleMapped]);

  // Contagem por categoria para a legenda clicável
  const categoryCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const u of all) {
      if (u.categoryId != null) counts.set(u.categoryId, (counts.get(u.categoryId) ?? 0) + 1);
    }
    return categories.filter((c) => (counts.get(c.id) ?? 0) > 0).map((c) => ({ ...c, count: counts.get(c.id) ?? 0 }));
  }, [all, categories]);

  const animateTo = useCallback((targetRaw: ViewBox) => {
    const target = clampViewBox(targetRaw);
    if (animRef.current != null) cancelAnimationFrame(animRef.current);
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setVb(target);
      return;
    }
    const start = vbRef.current;
    const t0 = performance.now();
    const dur = 360;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      setVb({
        x: start.x + (target.x - start.x) * ease,
        y: start.y + (target.y - start.y) * ease,
        w: start.w + (target.w - start.w) * ease,
        h: start.h + (target.h - start.h) * ease,
      });
      if (p < 1) animRef.current = requestAnimationFrame(tick);
      else animRef.current = null;
    };
    animRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => { if (animRef.current != null) cancelAnimationFrame(animRef.current); }, []);

  // Foco inicial se a página abriu com ?unidade=<slug>
  useEffect(() => {
    if (!initialSlug) return;
    const found = mappedAll.find((m) => m.unit.slug === initialSlug);
    if (found) {
      const grp = groupsByPoly.get(found.polygon.id);
      setActivePolyId(found.polygon.id);
      setActiveRegion(null);
      animateTo(boxForPolygon(found.polygon, grp?.units.length ?? 1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSlug]);

  const zoomFactor = FULL_VIEWBOX.w / vb.w;

  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      setActiveRegion(null);
      const cur = vbRef.current;
      const nextW = cur.w / factor;
      const nextH = cur.h / factor;
      let rx = 0.5;
      let ry = 0.5;
      if (clientX != null && clientY != null && svgRef.current) {
        const rect = svgRef.current.getBoundingClientRect();
        rx = (clientX - rect.left) / rect.width;
        ry = (clientY - rect.top) / rect.height;
      }
      const next = clampViewBox({
        x: cur.x + (cur.w - nextW) * rx,
        y: cur.y + (cur.h - nextH) * ry,
        w: nextW,
        h: nextH,
      });
      animateTo(next);
    },
    [animateTo],
  );

  // Ctrl/Cmd + rolagem para ampliar sem travar a rolagem normal da página
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-pin]')) return;
    if (animRef.current != null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    dragRef.current = { sx: e.clientX, sy: e.clientY, startVb: vbRef.current, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setPanning(true);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d || !svgRef.current) return;
    const dxPx = e.clientX - d.sx;
    const dyPx = e.clientY - d.sy;
    if (Math.hypot(dxPx, dyPx) > 4) d.moved = true;
    if (!d.moved) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dxSvg = (dxPx / rect.width) * d.startVb.w;
    const dySvg = (dyPx / rect.height) * d.startVb.h;
    setActiveRegion(null);
    setVb(clampViewBox({ ...d.startVb, x: d.startVb.x - dxSvg, y: d.startVb.y - dySvg }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
    setPanning(false);
  };

  const focusUnit = (u: MapUnit) => {
    const item = mappedAll.find((m) => m.unit.slug === u.slug);
    setSelected(u.slug);
    if (item) {
      const grp = groupsByPoly.get(item.polygon.id);
      setActivePolyId(item.polygon.id);
      setActiveRegion(null);
      animateTo(boxForPolygon(item.polygon, grp?.units.length ?? 1));
    }
  };

  const focusPolygon = (poly: MapPolygon) => {
    const grp = groupsByPoly.get(poly.id);
    if (!grp || grp.units.length === 0) return;
    setActivePolyId(poly.id);
    setActiveRegion(null);
    animateTo(boxForPolygon(poly, grp.units.length));
    if (grp.units.length === 1) {
      setSelected(grp.units[0].slug);
    } else if (!grp.units.some((u) => u.slug === selected)) {
      setSelected(grp.units[0].slug);
    }
  };

  const selectRegion = (key: 'all' | 'norte' | 'centro' | 'sul') => {
    const reg = MAP_REGIONS.find((r) => r.key === key);
    if (!reg) return;
    setActiveRegion(key);
    if (key === 'all') setActivePolyId(null);
    animateTo(reg.box);
  };

  const selMapped = visibleMapped.find((m) => m.unit.slug === selected) ?? null;
  const sel = selMapped?.unit ?? null;
  const activeGroup = activePolyId != null ? groupsByPoly.get(activePolyId) ?? null : selMapped ? groupsByPoly.get(selMapped.polygon.id) ?? null : null;

  // Escala inversa para que os pinos e rótulos mantenham tamanho visual legível em qualquer nível de zoom
  const inv = vb.w / FULL_VIEWBOX.w;
  const pinR = Math.max(1.2, 6.2 * inv);
  const clusterR = Math.max(2.0, 9.6 * inv);
  const strokeW = Math.max(0.18, 0.95 * inv);

  return (
    <div className="umap">
      {/* Barra superior de regiões e zoom */}
      <div className="umap-bar" role="toolbar" aria-label="Navegação por região e zoom do mapa">
        <div className="umap-regions" role="group" aria-label="Regiões de Ubatuba">
          {MAP_REGIONS.map((r) => (
            <button
              key={r.key}
              type="button"
              className={`umap-region${activeRegion === r.key ? ' is-active' : ''}`}
              aria-pressed={activeRegion === r.key}
              onClick={() => selectRegion(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="umap-zoom">
          <Button size="sm" variant="secondary" aria-label="Diminuir zoom do mapa" onClick={() => zoomAt(0.76)}>
            <Icon name="zoom-out" size="sm" />
          </Button>
          <span className="umap-zoom__val" aria-live="polite">{Math.round(zoomFactor * 100)}%</span>
          <Button size="sm" variant="secondary" aria-label="Aumentar zoom do mapa" onClick={() => zoomAt(1.32)}>
            <Icon name="zoom-in" size="sm" />
          </Button>
          <Button size="sm" variant="secondary" onClick={() => selectRegion('all')}>
            <Icon name="maximize" size="sm" />Ajustar
          </Button>
        </div>
      </div>

      <div className="umap-layout">
        {/* Coluna lateral: busca, filtros e lista */}
        <aside className="umap-side" aria-label="Filtros e lista de unidades">
          <div className="umap-search">
            <Icon name="search" size="sm" />
            <label htmlFor="m-q" className="su-sr-only">Buscar unidade ou bairro</label>
            <input
              id="m-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar unidade ou bairro…"
            />
            {query && (
              <button type="button" className="umap-search__clear" onClick={() => setQuery('')} aria-label="Limpar busca">
                <Icon name="x" size="sm" />
              </button>
            )}
          </div>
          <div className="umap-side__selects">
            <Field label="Categoria" htmlFor="m-cat">
              <Select id="m-cat" value={cat} onChange={(e) => setCat(e.target.value)} placeholder="Todas" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
            </Field>
            <Field label="Bairro" htmlFor="m-hood">
              <Select id="m-hood" value={hood} onChange={(e) => setHood(e.target.value)} placeholder="Todos" options={hoods} />
            </Field>
          </div>
          <div className="umap-side__meta">
            <span aria-live="polite">
              <strong>{visibleMapped.length}</strong> {visibleMapped.length === 1 ? 'unidade' : 'unidades'} no mapa
            </span>
            {(cat || hood || query) && (
              <button type="button" className="umap-reset-link" onClick={() => { setCat(''); setHood(''); setQuery(''); }}>
                Limpar filtros
              </button>
            )}
          </div>
          <ul className="umap-list">
            {visibleMapped.map(({ unit, polygon }) => {
              const c = colorOf(unit.categoryId);
              const isSel = selected === unit.slug;
              return (
                <li key={unit.slug}>
                  <button
                    type="button"
                    aria-pressed={isSel}
                    className={isSel ? 'is-selected' : undefined}
                    onClick={() => focusUnit(unit)}
                  >
                    <span className="umap-list__dot" style={{ backgroundColor: c }} aria-hidden="true" />
                    <span className="umap-list__body">
                      <strong>{unit.name}</strong>
                      <small>{[unit.neighborhood || polygon.name, unit.category].filter(Boolean).join(' · ')}</small>
                    </span>
                  </button>
                </li>
              );
            })}
            {visibleMapped.length === 0 && (
              <li className="umap-list__empty">Nenhuma unidade encontrada com os filtros atuais.</li>
            )}
          </ul>
        </aside>

        {/* Palco principal do Mapa SVG Interativo + card da unidade selecionada */}
        <div className="umap-main">
          <div ref={stageRef} className={`umap-stage${panning ? ' is-panning' : ''}`}>
            {/* HUD flutuante com bairro/unidade sob o cursor */}
            <div className="umap-hud" aria-live="polite">
              {hover ? (
                hover.kind === 'unit' ? (
                  <>
                    <span className="umap-hud__dot" style={{ backgroundColor: hover.color }} />
                    <span>
                      <strong>{hover.unit.name}</strong>
                      <small>{[hover.unit.category, hover.polyName].filter(Boolean).join(' · ')}</small>
                    </span>
                  </>
                ) : hover.kind === 'cluster' ? (
                  <>
                    <span className="umap-hud__badge">{hover.count}</span>
                    <span>
                      <strong>{hover.poly.name}</strong>
                      <small>{hover.count} unidades de saúde · clique para aproximar</small>
                    </span>
                  </>
                ) : (
                  <>
                    <Icon name="map-pin" size="sm" />
                    <span>
                      <strong>{hover.poly.name}</strong>
                      <small>{hover.count > 0 ? `${hover.count} ${hover.count === 1 ? 'unidade de saúde' : 'unidades de saúde'}` : 'Bairro de Ubatuba'}</small>
                    </span>
                  </>
                )
              ) : (
                <>
                  <Icon name="map" size="sm" />
                  <span>
                    <strong>Mapa oficial de bairros · Ubatuba/SP</strong>
                    <small>Clique em um pino ou bairro para explorar · arraste para mover</small>
                  </span>
                </>
              )}
            </div>

            <svg
              ref={svgRef}
              className="umap-svg"
              viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
              role="img"
              aria-label="Mapa interativo dos bairros e unidades de saúde de Ubatuba"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onMouseLeave={() => setHover(null)}
            >
              <defs>
                <linearGradient id="umap-sea" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#e8f3fb" />
                  <stop offset="55%" stopColor="#d7eaf7" />
                  <stop offset="100%" stopColor="#c7e2f4" />
                </linearGradient>
                <filter id="umap-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="1.4" stdDeviation="1.6" floodColor="#072b4d" floodOpacity="0.28" />
                </filter>
              </defs>

              {/* Oceano + grade geográfica sutil */}
              <rect x={FULL_VIEWBOX.x - 400} y={FULL_VIEWBOX.y - 400} width={FULL_VIEWBOX.w + 800} height={FULL_VIEWBOX.h + 800} fill="url(#umap-sea)" />
              <g className="umap-gridlines" stroke="#b6d3ea" strokeWidth={strokeW * 0.55} strokeDasharray={`${3 * inv} ${4 * inv}`} opacity="0.55">
                {[100, 200, 300, 400].map((y) => (
                  <line key={'h' + y} x1={FULL_VIEWBOX.x} y1={y} x2={FULL_VIEWBOX.x + FULL_VIEWBOX.w} y2={y} />
                ))}
                {[150, 300, 450, 600, 750].map((x) => (
                  <line key={'v' + x} x1={x} y1={FULL_VIEWBOX.y} x2={x} y2={FULL_VIEWBOX.y + FULL_VIEWBOX.h} />
                ))}
              </g>

              {/* Rótulos de orientação geográfica */}
              <g className="umap-watermarks" fill="#4f7ba3" fontWeight="700" fontSize={11 * inv} letterSpacing={1.4 * inv} opacity={zoomFactor < 2.2 ? 0.55 : 0.25}>
                <text x="645" y="160">REGIÃO NORTE</text>
                <text x="385" y="295">REGIÃO CENTRAL</text>
                <text x="200" y="425">REGIÃO SUL</text>
                <text x="530" y="340" fontSize={12.5 * inv} letterSpacing={2.4 * inv} opacity="0.7">OCEANO ATLÂNTICO</text>
              </g>

              {/* Polígonos dos 70 bairros de Ubatuba */}
              <g className="umap-polys">
                {UBATUBA_MAP.polygons.map((poly) => {
                  const grp = groupsByPoly.get(poly.id);
                  const count = grp?.units.length ?? 0;
                  const isPolyActive = activePolyId === poly.id || selMapped?.polygon.id === poly.id;
                  const isPolyHover =
                    (hover?.kind === 'poly' && hover.poly.id === poly.id) ||
                    (hover?.kind === 'cluster' && hover.poly.id === poly.id);
                  const cls = [
                    'umap-poly',
                    count > 0 ? 'has-units' : 'no-units',
                    isPolyActive ? 'is-active' : '',
                    isPolyHover ? 'is-hover' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <polygon
                      key={poly.id}
                      points={poly.points}
                      className={cls}
                      strokeWidth={isPolyActive ? strokeW * 1.5 : strokeW * 0.8}
                      onMouseEnter={() => setHover({ kind: 'poly', poly, count })}
                      onClick={() => {
                        if (dragRef.current?.moved) return;
                        if (count > 0) focusPolygon(poly);
                      }}
                    >
                      <title>{count > 0 ? `${poly.name} (${count} ${count === 1 ? 'unidade' : 'unidades'})` : poly.name}</title>
                    </polygon>
                  );
                })}
              </g>

              {/* Rótulos dos bairros com unidades quando o usuário aproxima */}
              {zoomFactor >= 1.9 && (
                <g className="umap-poly-labels" pointerEvents="none">
                  {[...groupsByPoly.values()].map(({ polygon }) => (
                    <text
                      key={'lbl-' + polygon.id}
                      x={polygon.cx}
                      y={polygon.bbox[1] - 2.2 * inv}
                      textAnchor="middle"
                      fontSize={9.5 * inv}
                      fontWeight="800"
                      fill="#0b3d6b"
                      stroke="#ffffff"
                      strokeWidth={2.6 * inv}
                      paintOrder="stroke"
                    >
                      {polygon.name.replace(/\s*\(.*?\)\s*/g, '')}
                    </text>
                  ))}
                </g>
              )}

              {/* Pinos e Clusters interativos das unidades */}
              <g className="umap-pins">
                {[...groupsByPoly.values()].map(({ polygon, units: groupUnits }) => {
                  const isExpanded =
                    groupUnits.length === 1 ||
                    zoomFactor >= 2.25 ||
                    activePolyId === polygon.id ||
                    groupUnits.some((u) => u.slug === selected);

                  if (!isExpanded) {
                    const hasUrgency = groupUnits.some((u) => u.categoryId === 3);
                    const badgeColor = hasUrgency ? '#b91c1c' : '#0b3d6b';
                    return (
                      <g
                        key={'cl-' + polygon.id}
                        data-pin="cluster"
                        className="umap-cluster"
                        transform={`translate(${polygon.cx}, ${polygon.cy})`}
                        role="button"
                        tabIndex={0}
                        aria-label={`${polygon.name}: ${groupUnits.length} unidades de saúde. Pressione para aproximar.`}
                        onMouseEnter={() => setHover({ kind: 'cluster', poly: polygon, count: groupUnits.length })}
                        onClick={(e) => {
                          e.stopPropagation();
                          focusPolygon(polygon);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            focusPolygon(polygon);
                          }
                        }}
                      >
                        <circle className="umap-focus-ring" r={clusterR * 1.55} fill="none" stroke="#0b3d6b" strokeWidth={strokeW * 1.35} strokeDasharray={`${strokeW * 2.4} ${strokeW * 1.6}`} />
                        <circle r={clusterR * 1.28} fill={badgeColor} opacity="0.2" />
                        <circle r={clusterR} fill={badgeColor} stroke="#ffffff" strokeWidth={strokeW * 1.6} filter="url(#umap-shadow)" />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#ffffff"
                          fontWeight="800"
                          fontSize={clusterR * 1.08}
                        >
                          {groupUnits.length}
                        </text>
                      </g>
                    );
                  }

                  const stepRadius = Math.max(pinR * 2.35, 3.6);
                  const positions = spreadUnitPositions(polygon.cx, polygon.cy, groupUnits.length, stepRadius);

                  return (
                    <g key={'grp-' + polygon.id}>
                      {groupUnits.length > 1 &&
                        positions.map((pos, idx) => (
                          <line
                            key={'ln-' + groupUnits[idx].slug}
                            x1={polygon.cx}
                            y1={polygon.cy}
                            x2={pos.x}
                            y2={pos.y}
                            stroke="#0b3d6b"
                            strokeOpacity="0.32"
                            strokeWidth={strokeW * 0.85}
                            pointerEvents="none"
                          />
                        ))}
                      {groupUnits.map((u, idx) => {
                        const pos = positions[idx];
                        const c = colorOf(u.categoryId);
                        const isSel = selected === u.slug;
                        const r = isSel ? pinR * 1.32 : pinR;
                        return (
                          <g
                            key={u.slug}
                            data-pin="unit"
                            className={`umap-pin${isSel ? ' is-selected' : ''}`}
                            transform={`translate(${pos.x}, ${pos.y})`}
                            role="button"
                            tabIndex={0}
                            aria-label={`${u.name} (${polygon.name})`}
                            onMouseEnter={() => setHover({ kind: 'unit', unit: u, polyName: polygon.name, color: c })}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected(u.slug);
                              setActivePolyId(polygon.id);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelected(u.slug);
                                setActivePolyId(polygon.id);
                              }
                            }}
                          >
                            <circle className="umap-focus-ring" r={r * 1.75} fill="none" stroke="#0b3d6b" strokeWidth={strokeW * 1.35} strokeDasharray={`${strokeW * 2.4} ${strokeW * 1.6}`} />
                            {isSel && (
                              <>
                                <circle className="umap-pin__pulse" r={r * 2.2} fill={c} opacity="0.28" />
                                <circle r={r * 1.55} fill="none" stroke={c} strokeWidth={strokeW * 1.3} opacity="0.8" />
                              </>
                            )}
                            <circle r={r} fill={c} stroke="#ffffff" strokeWidth={strokeW * 1.55} filter="url(#umap-shadow)" />
                            <circle r={r * 0.34} fill="#ffffff" />
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            </svg>

            <div className="umap-hint" aria-hidden="true">
              <Icon name="hand" size="sm" />Arraste para mover · Ctrl + rolagem para zoom
            </div>
          </div>

          {/* Legenda clicável por categoria */}
          <div className="umap-legend" role="group" aria-label="Filtrar por categoria">
            <button
              type="button"
              className={`umap-leg${cat === '' ? ' is-active' : ''}`}
              aria-pressed={cat === ''}
              onClick={() => setCat('')}
            >
              Todas ({all.length})
            </button>
            {categoryCounts.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`umap-leg${cat === String(c.id) ? ' is-active' : ''}`}
                aria-pressed={cat === String(c.id)}
                onClick={() => setCat((curr) => (curr === String(c.id) ? '' : String(c.id)))}
              >
                <span className="umap-leg__dot" style={{ backgroundColor: colorOf(c.id) }} aria-hidden="true" />
                <span>{c.name}</span>
                <small>{c.count}</small>
              </button>
            ))}
          </div>

          {/* Se o bairro selecionado tem várias unidades (ex.: Centro, Estufa II), mostra seletor rápido */}
          {activeGroup && activeGroup.units.length > 1 && (
            <div className="umap-hub" aria-label={`Unidades em ${activeGroup.polygon.name}`}>
              <div className="umap-hub__head">
                <Icon name="building-2" size="sm" />
                <strong>Unidades em {activeGroup.polygon.name}</strong>
                <span>{activeGroup.units.length} unidades</span>
              </div>
              <div className="umap-hub__chips">
                {activeGroup.units.map((u) => (
                  <button
                    key={u.slug}
                    type="button"
                    className={`umap-hub__chip${selected === u.slug ? ' is-active' : ''}`}
                    aria-pressed={selected === u.slug}
                    onClick={() => setSelected(u.slug)}
                  >
                    <span className="umap-leg__dot" style={{ backgroundColor: colorOf(u.categoryId) }} aria-hidden="true" />
                    {u.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Cartão de detalhes da unidade selecionada */}
          {sel ? (
            <Card accent="brand" className="umap-detail" aria-live="polite">
              <div className="su-row su-between">
                <div>
                  <span className="umap-detail__hood">{sel.neighborhood || selMapped?.polygon.name}</span>
                  <h2 style={{ font: 'var(--text-h4)', margin: '2px 0 0' }}>{sel.name}</h2>
                </div>
                {sel.category && <Badge tone="brand">{sel.category}</Badge>}
              </div>
              <div className="su-unit__facts">
                <span><Icon name="map-pin" size="sm" />{sel.address || 'Endereço pendente de confirmação oficial'}</span>
                <span><Icon name="clock" size="sm" />{sel.hours || 'Horário pendente de confirmação oficial'}</span>
                <span><Icon name="phone" size="sm" />{sel.phone || 'Telefone pendente de confirmação oficial'}</span>
              </div>
              <div className="su-row">
                <Button size="sm" href={`/unidades/${sel.slug}`}>
                  <Icon name="arrow-right" size="sm" />Ver detalhes da unidade
                </Button>
                {sel.address && (
                  <Button
                    size="sm"
                    variant="secondary"
                    external
                    href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${sel.address}, Ubatuba`)}`}
                  >
                    <Icon name="navigation" size="sm" />Como chegar
                  </Button>
                )}
              </div>
            </Card>
          ) : (
            <Card className="umap-empty-detail">
              <Icon name="map-pin" size="md" />
              <div>
                <strong>Selecione uma unidade no mapa ou na lista</strong>
                <p style={{ margin: '2px 0 0' }}>Clique em qualquer pino colorido, agrupamento numérico ou bairro para visualizar endereço, horário de funcionamento e telefone.</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
