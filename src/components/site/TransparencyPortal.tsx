'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert, Badge, Button, Card, Icon } from '@/components/ds';
import {
  ANON_QUEUE_ENTRIES,
  BUDGET_SUBFUNCTIONS,
  GLOSSARY,
  MONTHLY_SERIES,
  PERIODS,
  PHARMACY_ROWS,
  PNTP_CHECKLIST,
  PRIMARY_CARE_ROWS,
  QUEUE_SUMMARY_ROWS,
  SPECIALTY_ROWS,
  SUS_INSTRUMENTS,
  URGENCY_SURVEILLANCE_ROWS,
  type PeriodKey,
} from '@/data/transparencia-saude';

type TabKey =
  | 'geral'
  | 'primaria'
  | 'especialidades'
  | 'regulacao'
  | 'farmacia'
  | 'urgencia'
  | 'orcamento';

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'geral', label: 'Visão geral', icon: 'chart-column' },
  { key: 'primaria', label: 'Atenção Primária', icon: 'building-2' },
  { key: 'especialidades', label: 'Especialidades', icon: 'stethoscope' },
  { key: 'regulacao', label: 'Regulação e Filas', icon: 'clock' },
  { key: 'farmacia', label: 'Farmácia e Estoque', icon: 'pill' },
  { key: 'urgencia', label: 'Urgência e Vigilância', icon: 'ambulance' },
  { key: 'orcamento', label: 'Orçamento e Gestão', icon: 'landmark' },
];

const fmtInt = (n: number) => new Intl.NumberFormat('pt-BR').format(Math.round(n));
const fmtPct = (n: number) => `${n.toFixed(1).replace('.', ',')}%`;
const fmtBrl = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);
const fmtDateBr = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return d && m && y ? `${d}/${m}/${y}` : iso;
};
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function toCsv(rows: Record<string, string | number>[]) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + [headers.join(';'), ...rows.map((r) => headers.map((h) => esc(r[h])).join(';'))].join('\n');
}

export function TransparencyPortal({ activeUnitsCount }: { activeUnitsCount: number }) {
  const [period, setPeriod] = useState<PeriodKey>('2026');
  const [tab, setTab] = useState<TabKey>('geral');
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);

  // Filtros locais por aba
  const [apsQuery, setApsQuery] = useState('');
  const [apsRegion, setApsRegion] = useState<'Todas' | 'Norte' | 'Central' | 'Sul'>('Todas');
  const [apsSort, setApsSort] = useState<'total' | 'consultasMedicas' | 'visitasAcs' | 'metaPct'>('total');

  const [specQuery, setSpecQuery] = useState('');
  const [queueQuery, setQueueQuery] = useState('');
  const [queueType, setQueueType] = useState<'Todos' | 'Consulta' | 'Exame' | 'Cirurgia Eletiva'>('Todos');
  const [protoQuery, setProtoQuery] = useState('');

  const [pharmQuery, setPharmQuery] = useState('');
  const [pharmStatus, setPharmStatus] = useState<'todos' | 'disponivel' | 'baixo' | 'reposicao'>('todos');
  const [pharmComp, setPharmComp] = useState<'Todos' | 'Básico (REMUME)' | 'Saúde Mental' | 'Alto Custo (CEAF)'>('Todos');

  const [urgAxis, setUrgAxis] = useState<'Todos' | 'Urgência e Emergência' | 'Vigilância em Saúde' | 'Bem-Estar Animal'>('Todos');
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  const periodMeta = useMemo(() => PERIODS.find((p) => p.key === period) ?? PERIODS[0], [period]);
  const f = periodMeta.factor;

  const visibleMonths = useMemo(
    () => periodMeta.months.map((idx) => MONTHLY_SERIES[idx]),
    [periodMeta],
  );

  // Totais executivos do período selecionado
  const totals = useMemo(() => {
    const primaria = visibleMonths.reduce((a, m) => a + m.primaria, 0);
    const especialidades = visibleMonths.reduce((a, m) => a + m.especialidades, 0);
    const farmacia = visibleMonths.reduce((a, m) => a + m.farmacia, 0);
    const urgencia = visibleMonths.reduce((a, m) => a + m.urgencia, 0);
    const geral = primaria + especialidades + farmacia + urgencia;

    const filaTotal = QUEUE_SUMMARY_ROWS.reduce((a, r) => a + r.aguardandoTotal, 0);
    const filaAlta = QUEUE_SUMMARY_ROWS.reduce((a, r) => a + r.prioridadeAlta, 0);

    const medDisponiveis = PHARMACY_ROWS.filter((r) => r.status === 'disponivel').length;
    const medAbastecimentoPct = (medDisponiveis / PHARMACY_ROWS.length) * 100;

    const dotacao = BUDGET_SUBFUNCTIONS.reduce((a, r) => a + r.dotacao, 0) * f;
    const empenhado = BUDGET_SUBFUNCTIONS.reduce((a, r) => a + r.empenhado, 0) * f;
    const liquidado = BUDGET_SUBFUNCTIONS.reduce((a, r) => a + r.liquidado, 0) * f;
    const pago = BUDGET_SUBFUNCTIONS.reduce((a, r) => a + r.pago, 0) * f;

    return {
      geral,
      primaria,
      especialidades,
      farmacia,
      urgencia,
      filaTotal,
      filaAlta,
      medDisponiveis,
      medAbastecimentoPct,
      dotacao,
      empenhado,
      liquidado,
      pago,
    };
  }, [visibleMonths, f]);

  // Dados filtrados por aba
  const apsRows = useMemo(() => {
    const q = norm(apsQuery.trim());
    return PRIMARY_CARE_ROWS.map((r) => {
      const consultasMedicas = Math.round(r.consultasMedicas * f);
      const consultasEnfermagem = Math.round(r.consultasEnfermagem * f);
      const visitasAcs = Math.round(r.visitasAcs * f);
      const vacinas = Math.round(r.vacinas * f);
      const saudeBucal = Math.round(r.saudeBucal * f);
      const total = consultasMedicas + consultasEnfermagem + visitasAcs + vacinas + saudeBucal;
      return { ...r, consultasMedicas, consultasEnfermagem, visitasAcs, vacinas, saudeBucal, total };
    })
      .filter((r) => (apsRegion === 'Todas' || r.region === apsRegion) && (!q || norm(r.unit + ' ' + r.cnes).includes(q)))
      .sort((a, b) => b[apsSort] - a[apsSort]);
  }, [apsQuery, apsRegion, apsSort, f]);

  const specRows = useMemo(() => {
    const q = norm(specQuery.trim());
    return SPECIALTY_ROWS.map((r) => {
      const ofertadas = Math.round(r.ofertadas * f);
      const realizadas = Math.round(r.realizadas * f);
      const execPct = ofertadas > 0 ? (realizadas / ofertadas) * 100 : 0;
      return { ...r, ofertadas, realizadas, execPct };
    }).filter((r) => !q || norm(r.specialty + ' ' + r.unit).includes(q));
  }, [specQuery, f]);

  const queueRows = useMemo(() => {
    const q = norm(queueQuery.trim());
    return QUEUE_SUMMARY_ROWS.filter(
      (r) => (queueType === 'Todos' || r.tipo === queueType) && (!q || norm(r.procedimento).includes(q)),
    );
  }, [queueQuery, queueType]);

  const protoRows = useMemo(() => {
    const q = norm(protoQuery.trim());
    if (!q) return ANON_QUEUE_ENTRIES;
    return ANON_QUEUE_ENTRIES.filter((r) =>
      norm([r.protocolo, r.cnsMascarado, r.procedimento, r.unidadeOrigem, r.situacao].join(' ')).includes(q),
    );
  }, [protoQuery]);

  const pharmRows = useMemo(() => {
    const q = norm(pharmQuery.trim());
    return PHARMACY_ROWS.map((r) => ({
      ...r,
      dispensacoes: Math.round(r.dispensacoesAno * f),
      coberturaDias: r.cmm > 0 ? Math.round((r.estoqueAtual / r.cmm) * 30) : 0,
    })).filter(
      (r) =>
        (pharmStatus === 'todos' || r.status === pharmStatus) &&
        (pharmComp === 'Todos' || r.componente === pharmComp) &&
        (!q || norm(r.medicamento + ' ' + r.classe + ' ' + r.local).includes(q)),
    );
  }, [pharmQuery, pharmStatus, pharmComp, f]);

  const urgRows = useMemo(
    () =>
      URGENCY_SURVEILLANCE_ROWS.map((r) => ({ ...r, total: Math.round(r.totalAno * f) })).filter(
        (r) => urgAxis === 'Todos' || r.eixo === urgAxis,
      ),
    [urgAxis, f],
  );

  const budgetRows = useMemo(
    () =>
      BUDGET_SUBFUNCTIONS.map((r) => {
        const dotacao = Math.round(r.dotacao * f);
        const empenhado = Math.round(r.empenhado * f);
        const liquidado = Math.round(r.liquidado * f);
        const pago = Math.round(r.pago * f);
        const execPct = dotacao > 0 ? (empenhado / dotacao) * 100 : 0;
        return { ...r, dotacao, empenhado, liquidado, pago, execPct };
      }),
    [f],
  );

  // Geração de dados abertos (CSV / JSON) da aba ativa — exigência LAI Art. 8º §3º II/III e PNTP
  const buildExportRows = (): Record<string, string | number>[] => {
    switch (tab) {
      case 'primaria':
        return apsRows.map((r) => ({
          Periodo: periodMeta.rdqaLabel,
          Unidade: r.unit,
          CNES: r.cnes,
          Regiao: r.region,
          Consultas_Medicas: r.consultasMedicas,
          Consultas_Enfermagem: r.consultasEnfermagem,
          Visitas_ACS: r.visitasAcs,
          Doses_Vacina: r.vacinas,
          Saude_Bucal: r.saudeBucal,
          Total_Procedimentos: r.total,
          Absenteismo_Pct: r.absenteismoPct,
          Meta_Atingida_Pct: r.metaPct,
        }));
      case 'especialidades':
        return specRows.map((r) => ({
          Periodo: periodMeta.rdqaLabel,
          Especialidade: r.specialty,
          Unidade_Referencia: r.unit,
          Vagas_Ofertadas: r.ofertadas,
          Realizadas: r.realizadas,
          Execucao_Pct: Number(r.execPct.toFixed(1)),
          Absenteismo_Pct: r.absenteismoPct,
          Espera_Media_Dias: r.esperaMediaDias,
        }));
      case 'regulacao':
        return queueRows.map((r) => ({
          Competencia: '2026-12',
          Procedimento: r.procedimento,
          Tipo: r.tipo,
          Aguardando_Total: r.aguardandoTotal,
          Prioridade_Alta: r.prioridadeAlta,
          Prioridade_Media: r.prioridadeMedia,
          Eletivo: r.eletivo,
          Espera_Media_Dias: r.esperaMediaDias,
          Registro_Mais_Antigo: r.registroMaisAntigo,
        }));
      case 'farmacia':
        return pharmRows.map((r) => ({
          Competencia: periodMeta.rdqaLabel,
          Medicamento: r.medicamento,
          Classe: r.classe,
          Componente: r.componente,
          Local: r.local,
          Estoque_Atual: r.estoqueAtual,
          Unidade: r.unidadeMedida,
          CMM: r.cmm,
          Cobertura_Dias: r.coberturaDias,
          Dispensacoes_Periodo: r.dispensacoes,
          Situacao: r.status,
          Observacao: r.observacao,
        }));
      case 'urgencia':
        return urgRows.map((r) => ({
          Periodo: periodMeta.rdqaLabel,
          Unidade: r.unidade,
          Eixo: r.eixo,
          Indicador: r.indicadorPrincipal,
          Total_Atendimentos: r.total,
          Detalhe_Tecnico: r.detalheTecnico,
        }));
      case 'orcamento':
        return budgetRows.map((r) => ({
          Periodo: periodMeta.rdqaLabel,
          Subfuncao_Codigo: r.codigo,
          Subfuncao: r.subfuncao,
          Dotacao_BRL: r.dotacao,
          Empenhado_BRL: r.empenhado,
          Liquidado_BRL: r.liquidado,
          Pago_BRL: r.pago,
          Execucao_Pct: Number(r.execPct.toFixed(1)),
        }));
      default:
        return visibleMonths.map((m) => ({
          Mes_2026: m.month,
          Atencao_Primaria: m.primaria,
          Especialidades_Exames: m.especialidades,
          Farmacia_Dispensacoes: m.farmacia,
          Urgencia_Emergencia: m.urgencia,
          Total_Mes: m.primaria + m.especialidades + m.farmacia + m.urgencia,
        }));
    }
  };

  const handleExport = (format: 'csv' | 'json') => {
    const rows = buildExportRows();
    const base = `transparencia-saude-ubatuba-${tab}-${period}`;
    if (format === 'csv') {
      downloadFile(`${base}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
    } else {
      const payload = {
        fonte: 'Secretaria Municipal de Saúde de Ubatuba/SP',
        aviso: 'Dados ilustrativos (modelo estruturado no padrão TCE-SP e ATRICON PNTP 18.1 a 18.6)',
        competencia: periodMeta.rdqaLabel,
        gerado_em: new Date().toISOString(),
        modulo: tab,
        registros: rows,
      };
      downloadFile(`${base}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    }
  };

  const maxMonthTotal = Math.max(
    ...visibleMonths.map((m) => m.primaria + m.especialidades + m.farmacia + m.urgencia),
    1,
  );

  const pillars = [
    { label: 'Atenção Primária (UBS / ESF)', value: totals.primaria, color: '#0b3d6b' },
    { label: 'Assistência Farmacêutica (Dispensações)', value: totals.farmacia, color: '#1d9e75' },
    { label: 'Especialidades, CAPS e Diagnóstico', value: totals.especialidades, color: '#0284c7' },
    { label: 'Urgência, Emergência e Pronto Atendimento', value: totals.urgencia, color: '#d97706' },
  ];

  return (
    <div className="tp">
      {/* Aviso explícito exigido por boas práticas de auditoria pública */}
      <Alert tone="warning" icon={<Icon name="triangle-alert" />} title="Painel em modo demonstrativo (dados ilustrativos)">
        Os quantitativos, filas, estoques e valores abaixo são <strong>fictícios para demonstração visual e validação de layout</strong>. A estrutura, os filtros por quadrimestre (RDQA), a anonimização de filas (LGPD) e a exportação em dados abertos (CSV/JSON) seguem integralmente os critérios da <strong>ATRICON/PNTP (itens 18.1 a 18.6)</strong>, <strong>TCE-SP (i-Saúde / Audesp)</strong>, <strong>LC nº 141/2012</strong> e <strong>Lei Estadual SP nº 17.745/2023</strong>.
      </Alert>

      {/* Barra de controle: Período (RDQA) + Exportação Dados Abertos */}
      <div className="tp-toolbar">
        <div className="tp-periods" role="group" aria-label="Selecionar período de apuração">
          <span className="tp-periods__label">
            <Icon name="calendar" size="sm" />Competência:
          </span>
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`tp-period${period === p.key ? ' is-active' : ''}`}
              aria-pressed={period === p.key}
              onClick={() => setPeriod(p.key)}
            >
              {p.shortLabel}
            </button>
          ))}
        </div>
        <div className="tp-exports">
          <Button size="sm" variant="secondary" onClick={() => handleExport('csv')}>
            <Icon name="file-spreadsheet" size="sm" />Exportar CSV
          </Button>
          <Button size="sm" variant="secondary" onClick={() => handleExport('json')}>
            <Icon name="file-json" size="sm" />JSON
          </Button>
          <Button size="sm" variant="secondary" onClick={() => window.print()}>
            <Icon name="printer" size="sm" />Imprimir
          </Button>
        </div>
      </div>

      {/* Selo de metadados de atualização */}
      <div className="tp-meta-strip">
        <span><Icon name="shield-check" size="sm" /><strong>{periodMeta.rdqaLabel}</strong></span>
        <span>Base estruturada: PNTP/ATRICON 18.1–18.6 · TCE-SP</span>
        <span>Rede ativa no portal: <strong>{activeUnitsCount} unidades</strong></span>
        <span>Última atualização simulada: <strong>10/12/2026</strong></span>
      </div>

      {/* 5 KPIs Executivos */}
      <section className="tp-kpis" aria-label="Indicadores consolidados da Saúde">
        <div className="tp-kpi tp-kpi--navy">
          <div className="tp-kpi__top">
            <span className="tp-kpi__icon" aria-hidden="true"><Icon name="activity" size="sm" /></span>
            <span className="tp-kpi__tag">Produção SUS</span>
          </div>
          <strong className="tp-kpi__val">{fmtInt(totals.geral)}</strong>
          <span className="tp-kpi__sub">Atendimentos, exames e dispensações no período</span>
        </div>

        <div className="tp-kpi tp-kpi--blue">
          <div className="tp-kpi__top">
            <span className="tp-kpi__icon" aria-hidden="true"><Icon name="building-2" size="sm" /></span>
            <span className="tp-kpi__tag">Atenção Primária</span>
          </div>
          <strong className="tp-kpi__val">{fmtInt(totals.primaria)}</strong>
          <span className="tp-kpi__sub">Consultas, visitas ACS, vacinas e saúde bucal</span>
        </div>

        <div className="tp-kpi tp-kpi--amber">
          <div className="tp-kpi__top">
            <span className="tp-kpi__icon" aria-hidden="true"><Icon name="clock" size="sm" /></span>
            <span className="tp-kpi__tag">Regulação (Fila Única)</span>
          </div>
          <strong className="tp-kpi__val">{fmtInt(totals.filaTotal)}</strong>
          <span className="tp-kpi__sub">{fmtInt(totals.filaAlta)} em prioridade clínica alta · LGPD</span>
        </div>

        <div className="tp-kpi tp-kpi--green">
          <div className="tp-kpi__top">
            <span className="tp-kpi__icon" aria-hidden="true"><Icon name="pill" size="sm" /></span>
            <span className="tp-kpi__tag">Farmácia (REMUME)</span>
          </div>
          <strong className="tp-kpi__val">{fmtPct(totals.medAbastecimentoPct)}</strong>
          <span className="tp-kpi__sub">{totals.medDisponiveis} de {PHARMACY_ROWS.length} itens monitorados regulares</span>
        </div>

        <div className="tp-kpi tp-kpi--teal">
          <div className="tp-kpi__top">
            <span className="tp-kpi__icon" aria-hidden="true"><Icon name="scale" size="sm" /></span>
            <span className="tp-kpi__tag">LC 141/2012 (Mín. 15%)</span>
          </div>
          <strong className="tp-kpi__val">26,4%</strong>
          <span className="tp-kpi__sub">{fmtBrl(totals.empenhado)} empenhados na Função 10</span>
        </div>
      </section>

      {/* Navegação por Abas Temáticas */}
      <div className="tp-tabs" role="tablist" aria-label="Módulos do Portal da Transparência da Saúde">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`tp-tab${tab === t.key ? ' is-active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <Icon name={t.icon} size="sm" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ───────── ABA 1: VISÃO GERAL ───────── */}
      {tab === 'geral' && (
        <div className="tp-panel su-stack">
          <div className="tp-overview-grid">
            {/* Gráfico SVG de Evolução Mensal */}
            <Card className="tp-card">
              <div className="tp-card__head">
                <div>
                  <span className="tp-kicker">Série histórica · {periodMeta.label}</span>
                  <h2>Evolução mensal de atendimentos por eixo</h2>
                </div>
                <div className="tp-chart-legend" aria-label="Legenda do gráfico">
                  <span><i style={{ background: '#0b3d6b' }} />Atenção Primária</span>
                  <span><i style={{ background: '#1d9e75' }} />Farmácia</span>
                  <span><i style={{ background: '#0284c7' }} />Especialidades</span>
                  <span><i style={{ background: '#d97706' }} />Urgência</span>
                </div>
              </div>

              {hoverMonth !== null && visibleMonths[hoverMonth] && (
                <div className="tp-chart-tip" aria-live="polite">
                  <strong>{visibleMonths[hoverMonth].month}/2026:</strong>
                  <span>APS {fmtInt(visibleMonths[hoverMonth].primaria)}</span>
                  <span>Farmácia {fmtInt(visibleMonths[hoverMonth].farmacia)}</span>
                  <span>Espec. {fmtInt(visibleMonths[hoverMonth].especialidades)}</span>
                  <span>Urgência {fmtInt(visibleMonths[hoverMonth].urgencia)}</span>
                </div>
              )}

              <div className="tp-chart-wrap">
                <svg viewBox="0 0 720 260" className="tp-chart" role="img" aria-label="Gráfico de barras empilhadas dos atendimentos mensais por eixo de saúde">
                  {[0, 0.25, 0.5, 0.75, 1].map((g) => {
                    const y = 216 - g * 184;
                    return (
                      <g key={g}>
                        <line x1="56" y1={y} x2="704" y2={y} stroke="#e2ebf4" strokeWidth="1" strokeDasharray={g === 0 ? undefined : '3 3'} />
                        <text x="48" y={y + 4} textAnchor="end" fontSize="10.5" fill="#64748b">
                          {Math.round((maxMonthTotal * g) / 1000)}k
                        </text>
                      </g>
                    );
                  })}
                  {visibleMonths.map((m, idx) => {
                    const slotW = (704 - 64) / visibleMonths.length;
                    const barW = Math.min(36, slotW * 0.58);
                    const x = 64 + idx * slotW + (slotW - barW) / 2;
                    const segs = [
                      { v: m.primaria, c: '#0b3d6b' },
                      { v: m.farmacia, c: '#1d9e75' },
                      { v: m.especialidades, c: '#0284c7' },
                      { v: m.urgencia, c: '#d97706' },
                    ];
                    let currY = 216;
                    const isH = hoverMonth === idx;
                    return (
                      <g
                        key={m.month}
                        className="tp-bar-group"
                        onMouseEnter={() => setHoverMonth(idx)}
                        onMouseLeave={() => setHoverMonth(null)}
                      >
                        <rect
                          x={x - 4}
                          y={24}
                          width={barW + 8}
                          height={196}
                          rx="6"
                          fill={isH ? '#eef5fc' : 'transparent'}
                        />
                        {segs.map((s, si) => {
                          const h = (s.v / maxMonthTotal) * 184;
                          currY -= h;
                          return (
                            <rect
                              key={si}
                              x={x}
                              y={currY}
                              width={barW}
                              height={Math.max(1, h - 0.8)}
                              rx={si === segs.length - 1 ? 4 : 0}
                              fill={s.c}
                              opacity={hoverMonth === null || isH ? 1 : 0.62}
                            />
                          );
                        })}
                        <text x={x + barW / 2} y="238" textAnchor="middle" fontSize="11.5" fontWeight={isH ? '800' : '600'} fill={isH ? '#0b3d6b' : '#475569'}>
                          {m.month}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </Card>

            {/* Participação por Linha de Cuidado */}
            <Card className="tp-card">
              <div className="tp-card__head">
                <div>
                  <span className="tp-kicker">Distribuição assistencial</span>
                  <h2>Composição por linha de cuidado</h2>
                </div>
              </div>
              <div className="tp-bars">
                {pillars.map((p) => {
                  const pct = totals.geral > 0 ? (p.value / totals.geral) * 100 : 0;
                  return (
                    <div key={p.label} className="tp-bar-row">
                      <div className="tp-bar-row__top">
                        <span>{p.label}</span>
                        <strong>{fmtInt(p.value)} <small>({fmtPct(pct)})</small></strong>
                      </div>
                      <div className="tp-bar-track">
                        <div className="tp-bar-fill" style={{ width: `${pct}%`, backgroundColor: p.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="tp-quick-links">
                <Button size="sm" variant="secondary" onClick={() => setTab('regulacao')}>
                  <Icon name="clock" size="sm" />Consultar Fila Única
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setTab('farmacia')}>
                  <Icon name="pill" size="sm" />Ver Estoque de Medicamentos
                </Button>
              </div>
            </Card>
          </div>

          {/* Matriz de Conformidade ATRICON / PNTP — Dimensão Saúde */}
          <Card className="tp-card">
            <div className="tp-card__head">
              <div>
                <span className="tp-kicker">Auditoria e Controle Externo · TCE-SP / ATRICON</span>
                <h2>Matriz de Conformidade — Dimensão Saúde (PNTP 18.1 a 18.6)</h2>
              </div>
              <Badge tone="success" dot>Padrão Selo Diamante</Badge>
            </div>
            <div className="tp-table-wrap">
              <table className="tp-table">
                <thead>
                  <tr>
                    <th>Critério</th>
                    <th>Requisito avaliado pelos Tribunais de Contas</th>
                    <th>Base normativa</th>
                    <th>Enquadramento no portal</th>
                  </tr>
                </thead>
                <tbody>
                  {PNTP_CHECKLIST.map((item) => (
                    <tr key={item.codigo}>
                      <td><strong>{item.codigo}</strong></td>
                      <td>{item.criterio}</td>
                      <td className="su-muted">{item.base}</td>
                      <td><Badge tone="success"><Icon name="circle-check" size="sm" />{item.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ───────── ABA 2: ATENÇÃO PRIMÁRIA (UBS / ESF) ───────── */}
      {tab === 'primaria' && (
        <Card className="tp-card">
          <div className="tp-card__head">
            <div>
              <span className="tp-kicker">Produção ambulatorial APS / e-SUS · {periodMeta.label}</span>
              <h2>Atendimentos na Atenção Primária por Unidade (UBS / ESF)</h2>
            </div>
            <Badge tone="brand">{apsRows.length} registros exibidos</Badge>
          </div>

          <div className="tp-filters">
            <div className="tp-search">
              <Icon name="search" size="sm" />
              <label htmlFor="tp-aps-q" className="su-sr-only">Buscar unidade ou CNES</label>
              <input id="tp-aps-q" type="search" value={apsQuery} onChange={(e) => setApsQuery(e.target.value)} placeholder="Buscar UBS ou código CNES…" />
            </div>
            <div className="tp-chip-group" role="group" aria-label="Filtrar por região">
              {(['Todas', 'Norte', 'Central', 'Sul'] as const).map((r) => (
                <button key={r} type="button" className={`tp-chip${apsRegion === r ? ' is-active' : ''}`} onClick={() => setApsRegion(r)}>
                  {r === 'Todas' ? 'Todas regiões' : `Região ${r}`}
                </button>
              ))}
            </div>
            <div className="tp-sort">
              <label htmlFor="tp-aps-sort">Ordenar por:</label>
              <select id="tp-aps-sort" value={apsSort} onChange={(e) => setApsSort(e.target.value as typeof apsSort)}>
                <option value="total">Total de procedimentos</option>
                <option value="consultasMedicas">Consultas médicas</option>
                <option value="visitasAcs">Visitas domiciliares (ACS)</option>
                <option value="metaPct">Cumprimento de meta (%)</option>
              </select>
            </div>
          </div>

          <div className="tp-table-wrap">
            <table className="tp-table">
              <thead>
                <tr>
                  <th>Unidade de Saúde (CNES)</th>
                  <th>Região</th>
                  <th className="is-num">Consultas Médicas</th>
                  <th className="is-num">Enfermagem</th>
                  <th className="is-num">Visitas ACS</th>
                  <th className="is-num">Vacinas</th>
                  <th className="is-num">Saúde Bucal</th>
                  <th className="is-num">Total</th>
                  <th className="is-num">Absenteísmo</th>
                  <th className="is-num">Meta PAS</th>
                </tr>
              </thead>
              <tbody>
                {apsRows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.unit}</strong>
                      <small className="tp-cell-sub">CNES {r.cnes}</small>
                    </td>
                    <td><Badge tone="neutral">{r.region}</Badge></td>
                    <td className="is-num">{fmtInt(r.consultasMedicas)}</td>
                    <td className="is-num">{fmtInt(r.consultasEnfermagem)}</td>
                    <td className="is-num">{fmtInt(r.visitasAcs)}</td>
                    <td className="is-num">{fmtInt(r.vacinas)}</td>
                    <td className="is-num">{fmtInt(r.saudeBucal)}</td>
                    <td className="is-num"><strong>{fmtInt(r.total)}</strong></td>
                    <td className="is-num">{fmtPct(r.absenteismoPct)}</td>
                    <td className="is-num">
                      <Badge tone={r.metaPct >= 100 ? 'success' : 'warning'}>{fmtPct(r.metaPct)}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ───────── ABA 3: ESPECIALIDADES & DIAGNÓSTICO ───────── */}
      {tab === 'especialidades' && (
        <Card className="tp-card">
          <div className="tp-card__head">
            <div>
              <span className="tp-kicker">Média e Alta Complexidade Ambulatorial · {periodMeta.label}</span>
              <h2>Especialidades Médicas, Odontologia (CEO), Reabilitação (UNIR), CAPS e Exames</h2>
            </div>
            <Badge tone="brand">{fmtInt(specRows.reduce((a, r) => a + r.realizadas, 0))} realizados</Badge>
          </div>

          <div className="tp-filters">
            <div className="tp-search">
              <Icon name="search" size="sm" />
              <label htmlFor="tp-spec-q" className="su-sr-only">Buscar especialidade ou unidade</label>
              <input id="tp-spec-q" type="search" value={specQuery} onChange={(e) => setSpecQuery(e.target.value)} placeholder="Buscar especialidade ou unidade…" />
            </div>
          </div>

          <div className="tp-table-wrap">
            <table className="tp-table">
              <thead>
                <tr>
                  <th>Especialidade / Linha de Cuidado</th>
                  <th>Unidade de Referência</th>
                  <th className="is-num">Vagas Ofertadas</th>
                  <th className="is-num">Realizadas</th>
                  <th className="is-num">Execução</th>
                  <th className="is-num">Absenteísmo</th>
                  <th className="is-num">Espera Média</th>
                </tr>
              </thead>
              <tbody>
                {specRows.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.specialty}</strong></td>
                    <td className="su-muted">{r.unit}</td>
                    <td className="is-num">{fmtInt(r.ofertadas)}</td>
                    <td className="is-num"><strong>{fmtInt(r.realizadas)}</strong></td>
                    <td className="is-num">
                      <Badge tone={r.execPct >= 90 ? 'success' : 'info'}>{fmtPct(r.execPct)}</Badge>
                    </td>
                    <td className="is-num">{fmtPct(r.absenteismoPct)}</td>
                    <td className="is-num">{r.esperaMediaDias} dias</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ───────── ABA 4: REGULAÇÃO E FILAS DE ESPERA (LEI SP 17.745/2023 + LGPD) ───────── */}
      {tab === 'regulacao' && (
        <div className="su-stack">
          <Card className="tp-card">
            <div className="tp-card__head">
              <div>
                <span className="tp-kicker">Complexo Regulador · Lei Estadual SP nº 17.745/2023 &amp; PNTP 18.5</span>
                <h2>Resumo da Fila Única por Especialidade, Exame e Cirurgia Eletiva</h2>
              </div>
              <Badge tone="warning">{fmtInt(totals.filaTotal)} solicitações ativas</Badge>
            </div>

            <div className="tp-filters">
              <div className="tp-search">
                <Icon name="search" size="sm" />
                <label htmlFor="tp-q-search" className="su-sr-only">Filtrar procedimento na fila</label>
                <input id="tp-q-search" type="search" value={queueQuery} onChange={(e) => setQueueQuery(e.target.value)} placeholder="Filtrar especialidade ou exame…" />
              </div>
              <div className="tp-chip-group" role="group" aria-label="Tipo de fila">
                {(['Todos', 'Consulta', 'Exame', 'Cirurgia Eletiva'] as const).map((t) => (
                  <button key={t} type="button" className={`tp-chip${queueType === t ? ' is-active' : ''}`} onClick={() => setQueueType(t)}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="tp-table-wrap">
              <table className="tp-table">
                <thead>
                  <tr>
                    <th>Procedimento / Especialidade</th>
                    <th>Tipo</th>
                    <th className="is-num">Aguardando</th>
                    <th className="is-num">Prioridade Alta</th>
                    <th className="is-num">Prioridade Média</th>
                    <th className="is-num">Eletivo</th>
                    <th className="is-num">Espera Média</th>
                    <th className="is-num">Mais Antigo</th>
                  </tr>
                </thead>
                <tbody>
                  {queueRows.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.procedimento}</strong></td>
                      <td><Badge tone="neutral">{r.tipo}</Badge></td>
                      <td className="is-num"><strong>{fmtInt(r.aguardandoTotal)}</strong></td>
                      <td className="is-num"><Badge tone="danger">{fmtInt(r.prioridadeAlta)}</Badge></td>
                      <td className="is-num"><Badge tone="warning">{fmtInt(r.prioridadeMedia)}</Badge></td>
                      <td className="is-num">{fmtInt(r.eletivo)}</td>
                      <td className="is-num">{r.esperaMediaDias} dias</td>
                      <td className="is-num">{fmtDateBr(r.registroMaisAntigo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="tp-card">
            <div className="tp-card__head">
              <div>
                <span className="tp-kicker">Consulta pública anonimizada · Proteção LGPD (Lei nº 13.709/2018)</span>
                <h2>Acompanhamento de Posição na Fila por Protocolo ou CNS Mascarado</h2>
              </div>
              <Badge tone="info"><Icon name="shield-check" size="sm" />Dados sensíveis protegidos</Badge>
            </div>
            <p className="su-muted" style={{ marginTop: 0 }}>
              Em conformidade com a LGPD e as determinações do TCE-SP, nenhum nome completo ou CPF é divulgado. Digite o protocolo (ex.: <code>UBT-2026-0412</code>), CNS parcial (ex.: <code>704****8821</code>) ou especialidade para consultar a ordem de classificação de risco.
            </p>
            <div className="tp-filters">
              <div className="tp-search">
                <Icon name="search" size="sm" />
                <label htmlFor="tp-proto-q" className="su-sr-only">Consultar protocolo ou CNS mascarado</label>
                <input id="tp-proto-q" type="search" value={protoQuery} onChange={(e) => setProtoQuery(e.target.value)} placeholder="Ex.: UBT-2026-0412, Cardiologia, UBS Cícero…" />
              </div>
            </div>
            <div className="tp-table-wrap">
              <table className="tp-table">
                <thead>
                  <tr>
                    <th>Protocolo</th>
                    <th>CNS (Anonimizado)</th>
                    <th className="is-num">Posição</th>
                    <th>Procedimento</th>
                    <th>Classificação Clínica</th>
                    <th>Data Entrada</th>
                    <th>Unidade Solicitante</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {protoRows.map((r) => (
                    <tr key={r.protocolo}>
                      <td><code>{r.protocolo}</code></td>
                      <td><code>{r.cnsMascarado}</code></td>
                      <td className="is-num"><strong>#{r.posicao}</strong></td>
                      <td>{r.procedimento}</td>
                      <td>
                        <Badge tone={r.prioridade.startsWith('Alta') ? 'danger' : r.prioridade.startsWith('Média') ? 'warning' : 'info'}>
                          {r.prioridade}
                        </Badge>
                      </td>
                      <td>{fmtDateBr(r.dataSolicitacao)}</td>
                      <td className="su-muted">{r.unidadeOrigem}</td>
                      <td>
                        <Badge tone={r.situacao === 'Agendado' ? 'success' : r.situacao === 'Convocado' ? 'brand' : 'neutral'}>
                          {r.situacao}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {protoRows.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: 'var(--space-6)' }} className="su-muted">
                        Nenhum protocolo encontrado para “{protoQuery}”.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ───────── ABA 5: FARMÁCIA E ESTOQUE (REMUME / ALTO CUSTO) ───────── */}
      {tab === 'farmacia' && (
        <Card className="tp-card">
          <div className="tp-card__head">
            <div>
              <span className="tp-kicker">Assistência Farmacêutica · PNTP 18.4 &amp; Controle de Estoque TCE-SP</span>
              <h2>Relação Municipal de Medicamentos (REMUME), Alto Custo e Posição de Estoque</h2>
            </div>
            <Badge tone="success">{fmtPct(totals.medAbastecimentoPct)} regular</Badge>
          </div>

          <div className="tp-filters">
            <div className="tp-search">
              <Icon name="search" size="sm" />
              <label htmlFor="tp-pharm-q" className="su-sr-only">Buscar medicamento</label>
              <input id="tp-pharm-q" type="search" value={pharmQuery} onChange={(e) => setPharmQuery(e.target.value)} placeholder="Buscar princípio ativo, classe ou farmácia…" />
            </div>
            <div className="tp-chip-group" role="group" aria-label="Filtrar por situação do estoque">
              {([
                ['todos', 'Todos'],
                ['disponivel', 'Disponível'],
                ['baixo', 'Estoque baixo'],
                ['reposicao', 'Em reposição'],
              ] as const).map(([k, lbl]) => (
                <button key={k} type="button" className={`tp-chip${pharmStatus === k ? ' is-active' : ''}`} onClick={() => setPharmStatus(k)}>
                  {lbl}
                </button>
              ))}
            </div>
            <div className="tp-sort">
              <label htmlFor="tp-pharm-comp">Componente:</label>
              <select id="tp-pharm-comp" value={pharmComp} onChange={(e) => setPharmComp(e.target.value as typeof pharmComp)}>
                <option value="Todos">Todos</option>
                <option value="Básico (REMUME)">Básico (REMUME)</option>
                <option value="Saúde Mental">Saúde Mental</option>
                <option value="Alto Custo (CEAF)">Alto Custo (CEAF)</option>
              </select>
            </div>
          </div>

          <div className="tp-table-wrap">
            <table className="tp-table">
              <thead>
                <tr>
                  <th>Medicamento / Apresentação</th>
                  <th>Componente</th>
                  <th>Local de Retirada</th>
                  <th className="is-num">Estoque Atual</th>
                  <th className="is-num">CMM</th>
                  <th className="is-num">Cobertura</th>
                  <th className="is-num">Dispensações</th>
                  <th>Situação</th>
                  <th>Observação / Licitação</th>
                </tr>
              </thead>
              <tbody>
                {pharmRows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.medicamento}</strong>
                      <small className="tp-cell-sub">{r.classe}</small>
                    </td>
                    <td><Badge tone="neutral">{r.componente}</Badge></td>
                    <td className="su-muted">{r.local}</td>
                    <td className="is-num"><strong>{fmtInt(r.estoqueAtual)}</strong> <small>{r.unidadeMedida}</small></td>
                    <td className="is-num">{fmtInt(r.cmm)}</td>
                    <td className="is-num">{r.coberturaDias} dias</td>
                    <td className="is-num">{fmtInt(r.dispensacoes)}</td>
                    <td>
                      <Badge tone={r.status === 'disponivel' ? 'success' : r.status === 'baixo' ? 'warning' : 'danger'} dot>
                        {r.status === 'disponivel' ? 'Disponível' : r.status === 'baixo' ? 'Estoque baixo' : 'Em reposição'}
                      </Badge>
                    </td>
                    <td className="su-muted" style={{ maxWidth: 240 }}>{r.observacao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ───────── ABA 6: URGÊNCIA, VIGILÂNCIA E REDE COMPLEMENTAR ───────── */}
      {tab === 'urgencia' && (
        <Card className="tp-card">
          <div className="tp-card__head">
            <div>
              <span className="tp-kicker">Urgência 24h, Vigilância em Saúde e Proteção Animal · {periodMeta.label}</span>
              <h2>Produção de Pronto Atendimento, Hospital Conveniado, Vigilância e CRA</h2>
            </div>
          </div>

          <div className="tp-filters">
            <div className="tp-chip-group" role="group" aria-label="Filtrar por eixo">
              {(['Todos', 'Urgência e Emergência', 'Vigilância em Saúde', 'Bem-Estar Animal'] as const).map((ax) => (
                <button key={ax} type="button" className={`tp-chip${urgAxis === ax ? ' is-active' : ''}`} onClick={() => setUrgAxis(ax)}>
                  {ax}
                </button>
              ))}
            </div>
          </div>

          <div className="tp-table-wrap">
            <table className="tp-table">
              <thead>
                <tr>
                  <th>Equipamento / Serviço</th>
                  <th>Eixo</th>
                  <th>Indicador Principal</th>
                  <th className="is-num">Produção no Período</th>
                  <th>Detalhamento Técnico</th>
                </tr>
              </thead>
              <tbody>
                {urgRows.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.unidade}</strong></td>
                    <td><Badge tone={r.eixo === 'Urgência e Emergência' ? 'danger' : r.eixo === 'Vigilância em Saúde' ? 'warning' : 'success'}>{r.eixo}</Badge></td>
                    <td>{r.indicadorPrincipal}</td>
                    <td className="is-num"><strong>{fmtInt(r.total)}</strong></td>
                    <td className="su-muted">{r.detalheTecnico}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ───────── ABA 7: ORÇAMENTO E INSTRUMENTOS DE GESTÃO (LC 141/2012 & PNTP 18.1) ───────── */}
      {tab === 'orcamento' && (
        <div className="su-stack">
          <Card className="tp-card">
            <div className="tp-card__head">
              <div>
                <span className="tp-kicker">Execução Orçamentária — Função 10 (Saúde) · LC nº 141/2012</span>
                <h2>Despesas por Subfunção Orçamentária — {periodMeta.label}</h2>
              </div>
              <Badge tone="success" dot>ASPS: 26,4% (Mínimo constitucional: 15%)</Badge>
            </div>

            <div className="tp-const-bar">
              <div className="tp-const-bar__head">
                <span>Aplicação de Recursos Próprios em Saúde (ASPS — LC 141/2012)</span>
                <strong>26,4% aplicados · +11,4 p.p. acima do piso de 15%</strong>
              </div>
              <div className="tp-const-track">
                <div className="tp-const-fill" style={{ width: '66%' }} />
                <span className="tp-const-min" style={{ left: '37.5%' }} title="Mínimo constitucional: 15%">
                  <i>Mínimo 15%</i>
                </span>
              </div>
            </div>

            <div className="tp-table-wrap">
              <table className="tp-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Subfunção Orçamentária (Função 10 — Saúde)</th>
                    <th className="is-num">Dotação Atualizada</th>
                    <th className="is-num">Empenhado</th>
                    <th className="is-num">Liquidado</th>
                    <th className="is-num">Pago</th>
                    <th className="is-num">% Empenhado</th>
                  </tr>
                </thead>
                <tbody>
                  {budgetRows.map((r) => (
                    <tr key={r.codigo}>
                      <td><code>{r.codigo}</code></td>
                      <td><strong>{r.subfuncao}</strong></td>
                      <td className="is-num">{fmtBrl(r.dotacao)}</td>
                      <td className="is-num">{fmtBrl(r.empenhado)}</td>
                      <td className="is-num">{fmtBrl(r.liquidado)}</td>
                      <td className="is-num"><strong>{fmtBrl(r.pago)}</strong></td>
                      <td className="is-num"><Badge tone="brand">{fmtPct(r.execPct)}</Badge></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}><strong>Total Consolidado — Função 10 (Saúde)</strong></td>
                    <td className="is-num"><strong>{fmtBrl(totals.dotacao)}</strong></td>
                    <td className="is-num"><strong>{fmtBrl(totals.empenhado)}</strong></td>
                    <td className="is-num"><strong>{fmtBrl(totals.liquidado)}</strong></td>
                    <td className="is-num"><strong>{fmtBrl(totals.pago)}</strong></td>
                    <td className="is-num"><strong>{fmtPct((totals.empenhado / (totals.dotacao || 1)) * 100)}</strong></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>

          <Card className="tp-card">
            <div className="tp-card__head">
              <div>
                <span className="tp-kicker">Planejamento e Controle Social · PNTP 18.1</span>
                <h2>Instrumentos Obrigatórios de Gestão do SUS (PMS, PAS, RDQA e SIOPS)</h2>
              </div>
              <Button size="sm" variant="secondary" external href="https://www.ubatuba.sp.gov.br/portais-de-transparencia">
                <Icon name="external-link" size="sm" />Portal da Transparência PMU
              </Button>
            </div>
            <div className="tp-table-wrap">
              <table className="tp-table">
                <thead>
                  <tr>
                    <th>Sigla</th>
                    <th>Documento / Instrumento</th>
                    <th>Fundamentação</th>
                    <th>Situação</th>
                    <th>Data Ref.</th>
                    <th>Acesso</th>
                  </tr>
                </thead>
                <tbody>
                  {SUS_INSTRUMENTS.map((doc) => {
                    const ext = /^https?:/.test(doc.href);
                    return (
                      <tr key={doc.sigla}>
                        <td><strong>{doc.sigla}</strong></td>
                        <td>{doc.nome}</td>
                        <td className="su-muted">{doc.norma}</td>
                        <td><Badge tone="success">{doc.situacao}</Badge></td>
                        <td>{fmtDateBr(doc.data)}</td>
                        <td>
                          {ext ? (
                            <a href={doc.href} target="_blank" rel="noopener noreferrer" className="tp-doc-link">
                              Consultar <Icon name="external-link" size="sm" />
                            </a>
                          ) : (
                            <Link href={doc.href} className="tp-doc-link">
                              Abrir <Icon name="arrow-right" size="sm" />
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Rodapé Técnico: Dicionário de Dados & Acesso à Informação (LAI / e-SIC / Ouvidoria) */}
      <Card className="tp-glossary">
        <button type="button" className="tp-glossary__toggle" aria-expanded={glossaryOpen} onClick={() => setGlossaryOpen((v) => !v)}>
          <span><Icon name="info" size="sm" /><strong>Dicionário de dados, siglas e nota metodológica (LAI / TCE-SP / ATRICON)</strong></span>
          <Icon name="chevron-down" size="sm" className={glossaryOpen ? 'is-rot' : undefined} />
        </button>
        {glossaryOpen && (
          <dl className="tp-glossary__grid">
            {GLOSSARY.map((g) => (
              <div key={g.termo}>
                <dt>{g.termo}</dt>
                <dd>{g.definicao}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="tp-lai-bar">
          <span>Não encontrou a informação desejada? Solicite oficialmente pelo e-SIC (Lei de Acesso à Informação nº 12.527/2011) ou Ouvidoria da Saúde.</span>
          <div className="su-row">
            <Button size="sm" variant="secondary" href="/contatos#ouvidoria">Ouvidoria da Saúde</Button>
            <Button size="sm" variant="secondary" external href="https://www.ubatuba.sp.gov.br/portais-de-transparencia">Portal Transparência PMU</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
