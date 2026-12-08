import rawMap from '@/data/ubatuba-polygons.json';

export type MapPolygon = {
  id: number;
  name: string;
  points: string;
  cx: number;
  cy: number;
  area: number;
  bbox: [number, number, number, number];
};

export type UbatubaMapData = {
  width: number;
  height: number;
  polygons: MapPolygon[];
};

export type ViewBox = { x: number; y: number; w: number; h: number };

export const UBATUBA_MAP: UbatubaMapData = rawMap as UbatubaMapData;

export const FULL_VIEWBOX: ViewBox = { x: -20, y: -20, w: 940, h: 492 };

export const MAP_REGIONS: { key: 'all' | 'norte' | 'centro' | 'sul'; label: string; box: ViewBox }[] = [
  { key: 'all', label: 'Mapa inteiro', box: FULL_VIEWBOX },
  { key: 'norte', label: 'Região Norte', box: { x: 405, y: -12, w: 508, h: 205 } },
  { key: 'centro', label: 'Região Central', box: { x: 215, y: 105, w: 225, h: 175 } },
  { key: 'sul', label: 'Região Sul', box: { x: -12, y: 225, w: 345, h: 240 } },
];

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Overrides explícitos por slug para unidades com bairro/polígono específico no mapa oficial. */
const SLUG_POLYGON_OVERRIDES: Record<string, string> = {
  'ubs-sumare': 'Sumaré',
  'ubs-taquaral': 'Taquaral',
  'upa-24h-maranduba-luiz-carlos-alves-pedroso': 'Rio da Prata',
  'ubs-arariba': 'Sertão do Arariba',
  'ubs-jardim-carolina': 'Mato Dentro (Carolina, Trevo, Samambaia)',
  'ubs-fortaleza': 'Praia da Fortaleza',
  'ubs-itamambuca': 'Praia do Itamambuca',
  'ubs-saco-da-ribeira': 'Saco da Ribeira (Praia do Lambert)',
  'ubs-horto': 'Horto (Morro das Moças)',
  'centro-de-zoonoses': 'Horto (Morro das Moças)',
};

/** Aliases de bairro -> nome exato do polígono no SVG. */
const NEIGHBORHOOD_ALIASES: Record<string, string> = {
  arariba: 'Sertão do Arariba',
  'sertao do arariba': 'Sertão do Arariba',
  fortaleza: 'Praia da Fortaleza',
  horto: 'Horto (Morro das Moças)',
  itamambuca: 'Praia do Itamambuca',
  'jardim carolina': 'Mato Dentro (Carolina, Trevo, Samambaia)',
  carolina: 'Mato Dentro (Carolina, Trevo, Samambaia)',
  'mato dentro': 'Mato Dentro (Carolina, Trevo, Samambaia)',
  'saco da ribeira': 'Saco da Ribeira (Praia do Lambert)',
  'rio da prata': 'Rio da Prata',
  'barra seca': 'Barra Seca (Praias Vermelha e Alto)',
  figueira: 'Figueira (Pé da Serra)',
  lazaro: 'Lázaro (Domingas Dias)',
  tenorio: 'Tenório (Praia Vermelha)',
  toninhas: 'Toninhas (Praias Godói, Xanda e Fora)',
};

// Índice pré-calculado escolhendo sempre o polígono de maior área quando um bairro tem ilhotas/subpolígonos
const POLYGON_BY_NORM_NAME = (() => {
  const m = new Map<string, MapPolygon>();
  for (const p of UBATUBA_MAP.polygons) {
    const key = norm(p.name);
    const prev = m.get(key);
    if (!prev || p.area > prev.area) m.set(key, p);
  }
  return m;
})();

const FALLBACK_POLYGON = POLYGON_BY_NORM_NAME.get('centro') ?? UBATUBA_MAP.polygons[0];

function findPolygonByName(targetName: string): MapPolygon | null {
  const target = norm(targetName);
  if (!target) return null;

  const aliased = NEIGHBORHOOD_ALIASES[target];
  if (aliased) {
    const exactAlias = POLYGON_BY_NORM_NAME.get(norm(aliased));
    if (exactAlias) return exactAlias;
  }

  const exact = POLYGON_BY_NORM_NAME.get(target);
  if (exact) return exact;

  // Melhor correspondência por inclusão (priorizando maior área)
  let best: MapPolygon | null = null;
  for (const p of UBATUBA_MAP.polygons) {
    const pn = norm(p.name);
    if (pn.includes(target) || target.includes(pn)) {
      if (!best || p.area > best.area) best = p;
    }
  }
  return best;
}

export function resolveUnitPolygon(unit: { slug: string; name: string; neighborhood: string | null }): MapPolygon {
  const override = SLUG_POLYGON_OVERRIDES[unit.slug];
  if (override) {
    const hit = findPolygonByName(override);
    if (hit) return hit;
  }
  if (unit.neighborhood) {
    const hit = findPolygonByName(unit.neighborhood);
    if (hit) return hit;
  }
  const byName = findPolygonByName(unit.name);
  if (byName) return byName;
  return FALLBACK_POLYGON;
}

/**
 * Calcula posições distribuídas ao redor do centro visual de um polígono quando há múltiplas unidades
 * no mesmo bairro e o usuário aproxima o mapa.
 */
export function spreadUnitPositions(
  cx: number,
  cy: number,
  count: number,
  stepRadius: number,
): { x: number; y: number }[] {
  if (count <= 1) return [{ x: cx, y: cy }];
  const out: { x: number; y: number }[] = [];
  if (count <= 6) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      out.push({ x: cx + Math.cos(angle) * stepRadius, y: cy + Math.sin(angle) * stepRadius });
    }
    return out;
  }
  // Para bairros muito densos (ex.: Centro com 11 unidades): 1 no centro + anel interno + anel externo
  out.push({ x: cx, y: cy });
  const inner = Math.min(5, count - 1);
  for (let i = 0; i < inner; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / inner;
    out.push({ x: cx + Math.cos(angle) * stepRadius, y: cy + Math.sin(angle) * stepRadius });
  }
  const rem = count - 1 - inner;
  for (let i = 0; i < rem; i++) {
    const angle = -Math.PI / 2 + Math.PI / rem + (i * 2 * Math.PI) / rem;
    out.push({ x: cx + Math.cos(angle) * (stepRadius * 1.95), y: cy + Math.sin(angle) * (stepRadius * 1.95) });
  }
  return out;
}
