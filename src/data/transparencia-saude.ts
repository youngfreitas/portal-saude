export type PeriodKey = '2026' | 'q1' | 'q2' | 'q3';

export type PeriodMeta = {
  key: PeriodKey;
  label: string;
  shortLabel: string;
  months: number[]; // índices 0..11
  factor: number; // proporção aproximada para tabelas agregadas
  rdqaLabel: string;
};

export const PERIODS: PeriodMeta[] = [
  { key: '2026', label: 'Exercício 2026 (Acumulado)', shortLabel: 'Ano 2026', months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], factor: 1, rdqaLabel: 'Consolidado Anual 2026 (RAG)' },
  { key: 'q1', label: '1º Quadrimestre (Jan–Abr)', shortLabel: '1º Quad.', months: [0, 1, 2, 3], factor: 0.34, rdqaLabel: 'RDQA — 1º Quadrimestre/2026' },
  { key: 'q2', label: '2º Quadrimestre (Mai–Ago)', shortLabel: '2º Quad.', months: [4, 5, 6, 7], factor: 0.33, rdqaLabel: 'RDQA — 2º Quadrimestre/2026' },
  { key: 'q3', label: '3º Quadrimestre (Set–Dez)', shortLabel: '3º Quad.', months: [8, 9, 10, 11], factor: 0.33, rdqaLabel: 'RDQA — 3º Quadrimestre/2026' },
];

export type MonthlySeries = {
  month: string;
  primaria: number;
  especialidades: number;
  farmacia: number;
  urgencia: number;
};

export const MONTHLY_SERIES: MonthlySeries[] = [
  { month: 'Jan', primaria: 68420, especialidades: 15840, farmacia: 29150, urgencia: 16480 },
  { month: 'Fev', primaria: 64190, especialidades: 14920, farmacia: 27890, urgencia: 15920 },
  { month: 'Mar', primaria: 74650, especialidades: 17110, farmacia: 31420, urgencia: 14760 },
  { month: 'Abr', primaria: 72380, especialidades: 16890, farmacia: 30980, urgencia: 14210 },
  { month: 'Mai', primaria: 76940, especialidades: 17650, farmacia: 32540, urgencia: 15180 },
  { month: 'Jun', primaria: 73120, especialidades: 17020, farmacia: 31870, urgencia: 15640 },
  { month: 'Jul', primaria: 70850, especialidades: 16430, farmacia: 30610, urgencia: 16290 },
  { month: 'Ago', primaria: 75410, especialidades: 17980, farmacia: 32910, urgencia: 14850 },
  { month: 'Set', primaria: 74280, especialidades: 17540, farmacia: 31760, urgencia: 14320 },
  { month: 'Out', primaria: 78540, especialidades: 18420, farmacia: 33480, urgencia: 14990 },
  { month: 'Nov', primaria: 76120, especialidades: 17890, farmacia: 32140, urgencia: 15410 },
  { month: 'Dez', primaria: 69350, especialidades: 15610, farmacia: 29840, urgencia: 16890 },
];

export type PrimaryCareRow = {
  id: string;
  unit: string;
  cnes: string;
  region: 'Norte' | 'Central' | 'Sul';
  consultasMedicas: number;
  consultasEnfermagem: number;
  visitasAcs: number;
  vacinas: number;
  saudeBucal: number;
  absenteismoPct: number;
  metaPct: number;
};

export const PRIMARY_CARE_ROWS: PrimaryCareRow[] = [
  { id: 'ubs-cicero', unit: 'UBS Cícero Gomes (Silop)', cnes: '6825494', region: 'Central', consultasMedicas: 18420, consultasEnfermagem: 12640, visitasAcs: 24180, vacinas: 5820, saudeBucal: 4610, absenteismoPct: 9.4, metaPct: 104.2 },
  { id: 'ubs-pereque-acu', unit: 'UBS Perequê-Açu', cnes: '2069911', region: 'Central', consultasMedicas: 16890, consultasEnfermagem: 11420, visitasAcs: 22310, vacinas: 4980, saudeBucal: 3940, absenteismoPct: 10.1, metaPct: 101.8 },
  { id: 'ubs-ipiranguinha', unit: 'UBS Ipiranguinha', cnes: '2702568', region: 'Central', consultasMedicas: 17540, consultasEnfermagem: 12180, visitasAcs: 26450, vacinas: 5340, saudeBucal: 4120, absenteismoPct: 11.2, metaPct: 99.6 },
  { id: 'ubs-maranduba', unit: 'UBS Sertão da Quina e Maranduba', cnes: '2069954', region: 'Sul', consultasMedicas: 16120, consultasEnfermagem: 11090, visitasAcs: 25120, vacinas: 4760, saudeBucal: 3580, absenteismoPct: 10.8, metaPct: 102.5 },
  { id: 'ubs-estufa-ii', unit: 'UBS Estufa II', cnes: '6825532', region: 'Central', consultasMedicas: 15240, consultasEnfermagem: 10480, visitasAcs: 21890, vacinas: 4410, saudeBucal: 3420, absenteismoPct: 12.1, metaPct: 97.4 },
  { id: 'ubs-itagua', unit: 'UBS Itaguá', cnes: '2070065', region: 'Central', consultasMedicas: 13860, consultasEnfermagem: 9420, visitasAcs: 18420, vacinas: 4120, saudeBucal: 3190, absenteismoPct: 8.7, metaPct: 105.1 },
  { id: 'ubs-estufa-i', unit: 'UBS Estufa I', cnes: '6825516', region: 'Central', consultasMedicas: 12940, consultasEnfermagem: 8890, visitasAcs: 17640, vacinas: 3690, saudeBucal: 2890, absenteismoPct: 11.5, metaPct: 98.2 },
  { id: 'ubs-sesmaria', unit: 'UBS Sesmaria', cnes: '6825540', region: 'Central', consultasMedicas: 11480, consultasEnfermagem: 7920, visitasAcs: 16210, vacinas: 3180, saudeBucal: 2450, absenteismoPct: 10.4, metaPct: 100.3 },
  { id: 'ubs-pereque-mirim', unit: 'UBS Perequê-Mirim', cnes: '2070014', region: 'Sul', consultasMedicas: 12310, consultasEnfermagem: 8640, visitasAcs: 19480, vacinas: 3520, saudeBucal: 2740, absenteismoPct: 11.9, metaPct: 99.1 },
  { id: 'ubs-saco-ribeira', unit: 'UBS Saco da Ribeira', cnes: '2069970', region: 'Sul', consultasMedicas: 9840, consultasEnfermagem: 6910, visitasAcs: 14120, vacinas: 2840, saudeBucal: 2160, absenteismoPct: 8.9, metaPct: 103.6 },
  { id: 'ubs-rio-escuro', unit: 'UBS Rio Escuro', cnes: '2070030', region: 'Sul', consultasMedicas: 9120, consultasEnfermagem: 6450, visitasAcs: 13840, vacinas: 2590, saudeBucal: 2380, absenteismoPct: 9.6, metaPct: 101.2 },
  { id: 'ubs-praia-dura', unit: 'UBS Praia Dura', cnes: '2070006', region: 'Sul', consultasMedicas: 7420, consultasEnfermagem: 5340, visitasAcs: 11260, vacinas: 2140, saudeBucal: 1690, absenteismoPct: 9.2, metaPct: 104.8 },
  { id: 'ubs-itamambuca', unit: 'UBS Itamambuca', cnes: '2069962', region: 'Norte', consultasMedicas: 8190, consultasEnfermagem: 5820, visitasAcs: 12450, vacinas: 2390, saudeBucal: 1840, absenteismoPct: 8.4, metaPct: 102.9 },
  { id: 'ubs-ubatumirim', unit: 'UBS Ubatumirim', cnes: '2069997', region: 'Norte', consultasMedicas: 6480, consultasEnfermagem: 4610, visitasAcs: 10890, vacinas: 1820, saudeBucal: 1420, absenteismoPct: 7.8, metaPct: 106.0 },
  { id: 'ubs-camburi', unit: 'UBS Camburi', cnes: '2069938', region: 'Norte', consultasMedicas: 5120, consultasEnfermagem: 3890, visitasAcs: 9420, vacinas: 1540, saudeBucal: 1180, absenteismoPct: 7.5, metaPct: 107.4 },
  { id: 'ubs-demais', unit: 'Demais 14 UBSs da Rede Municipal', cnes: 'Rede APS', region: 'Central', consultasMedicas: 71420, consultasEnfermagem: 49860, visitasAcs: 112640, vacinas: 21840, saudeBucal: 15920, absenteismoPct: 10.6, metaPct: 99.8 },
];

export type SpecialtyRow = {
  id: string;
  specialty: string;
  unit: string;
  ofertadas: number;
  realizadas: number;
  absenteismoPct: number;
  esperaMediaDias: number;
};

export const SPECIALTY_ROWS: SpecialtyRow[] = [
  { id: 'cardio', specialty: 'Cardiologia', unit: 'CEM Dr. Affonso de Faria Fraga', ofertadas: 9400, realizadas: 8420, absenteismoPct: 10.4, esperaMediaDias: 38 },
  { id: 'ortopedia', specialty: 'Ortopedia e Traumatologia', unit: 'CEM Dr. Affonso de Faria Fraga', ofertadas: 10800, realizadas: 9510, absenteismoPct: 11.9, esperaMediaDias: 44 },
  { id: 'gineco', specialty: 'Ginecologia e Obstetrícia (Alto Risco)', unit: 'CEM Dr. Affonso de Faria Fraga', ofertadas: 8900, realizadas: 8140, absenteismoPct: 8.5, esperaMediaDias: 21 },
  { id: 'oftalmo', specialty: 'Oftalmologia', unit: 'CEM Dr. Affonso de Faria Fraga', ofertadas: 9600, realizadas: 8290, absenteismoPct: 13.6, esperaMediaDias: 52 },
  { id: 'pediatria', specialty: 'Pediatria Especializada', unit: 'CEM Dr. Affonso de Faria Fraga', ofertadas: 7200, realizadas: 6580, absenteismoPct: 8.6, esperaMediaDias: 18 },
  { id: 'neuro', specialty: 'Neurologia Clínica', unit: 'CEM Dr. Affonso de Faria Fraga', ofertadas: 5400, realizadas: 4680, absenteismoPct: 13.3, esperaMediaDias: 61 },
  { id: 'dermato', specialty: 'Dermatologia', unit: 'CEM Dr. Affonso de Faria Fraga', ofertadas: 5800, realizadas: 5190, absenteismoPct: 10.5, esperaMediaDias: 34 },
  { id: 'ceo', specialty: 'Odontologia Especializada (Endodontia / Cirurgia)', unit: 'CEO — Centro de Especialidades Odontológicas', ofertadas: 14200, realizadas: 12960, absenteismoPct: 8.7, esperaMediaDias: 26 },
  { id: 'unir', specialty: 'Fisioterapia e Reabilitação Multiprofissional', unit: 'UNIR — Unidade de Reabilitação', ofertadas: 34500, realizadas: 31840, absenteismoPct: 7.7, esperaMediaDias: 19 },
  { id: 'caps', specialty: 'Saúde Mental (Psiquiatria / Psicologia / Terapia)', unit: 'CAPS I, CAPS-AD Paulo Romero e CAPS IJ', ofertadas: 28600, realizadas: 26120, absenteismoPct: 8.7, esperaMediaDias: 12 },
  { id: 'infecto', specialty: 'Infectologia (IST / HIV / Hepatites / TB)', unit: 'Ambulatório de Infectologia', ofertadas: 9800, realizadas: 9240, absenteismoPct: 5.7, esperaMediaDias: 7 },
  { id: 'diagnostico', specialty: 'Exames Laboratoriais e Diagnóstico por Imagem', unit: 'Complexo Regulador / Rede Conveniada', ofertadas: 82400, realizadas: 72330, absenteismoPct: 12.2, esperaMediaDias: 24 },
];

export type QueueSummaryRow = {
  id: string;
  procedimento: string;
  tipo: 'Consulta' | 'Exame' | 'Cirurgia Eletiva';
  aguardandoTotal: number;
  prioridadeAlta: number;
  prioridadeMedia: number;
  eletivo: number;
  esperaMediaDias: number;
  registroMaisAntigo: string;
};

export const QUEUE_SUMMARY_ROWS: QueueSummaryRow[] = [
  { id: 'q-oftalmo', procedimento: 'Consulta em Oftalmologia', tipo: 'Consulta', aguardandoTotal: 642, prioridadeAlta: 48, prioridadeMedia: 196, eletivo: 398, esperaMediaDias: 52, registroMaisAntigo: '2026-06-14' },
  { id: 'q-neuro', procedimento: 'Consulta em Neurologia', tipo: 'Consulta', aguardandoTotal: 418, prioridadeAlta: 39, prioridadeMedia: 142, eletivo: 237, esperaMediaDias: 61, registroMaisAntigo: '2026-05-22' },
  { id: 'q-orto', procedimento: 'Consulta em Ortopedia', tipo: 'Consulta', aguardandoTotal: 528, prioridadeAlta: 54, prioridadeMedia: 184, eletivo: 290, esperaMediaDias: 44, registroMaisAntigo: '2026-07-08' },
  { id: 'q-cardio', procedimento: 'Consulta em Cardiologia', tipo: 'Consulta', aguardandoTotal: 364, prioridadeAlta: 42, prioridadeMedia: 128, eletivo: 194, esperaMediaDias: 38, registroMaisAntigo: '2026-07-19' },
  { id: 'q-usg', procedimento: 'Ultrassonografia (Abdome / Tireoide / Doppler)', tipo: 'Exame', aguardandoTotal: 785, prioridadeAlta: 67, prioridadeMedia: 248, eletivo: 470, esperaMediaDias: 31, registroMaisAntigo: '2026-08-03' },
  { id: 'q-rm', procedimento: 'Ressonância Magnética (CROSS / Regional)', tipo: 'Exame', aguardandoTotal: 294, prioridadeAlta: 31, prioridadeMedia: 112, eletivo: 151, esperaMediaDias: 58, registroMaisAntigo: '2026-05-11' },
  { id: 'q-endo', procedimento: 'Endoscopia Digestiva Alta', tipo: 'Exame', aguardandoTotal: 215, prioridadeAlta: 24, prioridadeMedia: 79, eletivo: 112, esperaMediaDias: 41, registroMaisAntigo: '2026-07-28' },
  { id: 'q-catarata', procedimento: 'Cirurgia Eletiva de Catarata', tipo: 'Cirurgia Eletiva', aguardandoTotal: 189, prioridadeAlta: 22, prioridadeMedia: 68, eletivo: 99, esperaMediaDias: 67, registroMaisAntigo: '2026-04-18' },
  { id: 'q-hernia', procedimento: 'Cirurgia Eletiva Geral (Hérnia / Vesícula)', tipo: 'Cirurgia Eletiva', aguardandoTotal: 146, prioridadeAlta: 19, prioridadeMedia: 52, eletivo: 75, esperaMediaDias: 74, registroMaisAntigo: '2026-03-29' },
];

export type AnonQueueEntry = {
  protocolo: string;
  cnsMascarado: string;
  posicao: number;
  procedimento: string;
  prioridade: 'Alta (Vermelho)' | 'Média (Amarelo)' | 'Eletiva (Azul)';
  dataSolicitacao: string;
  unidadeOrigem: string;
  situacao: 'Aguardando' | 'Agendado' | 'Convocado';
};

export const ANON_QUEUE_ENTRIES: AnonQueueEntry[] = [
  { protocolo: 'UBT-2026-0412', cnsMascarado: '704****8821', posicao: 1, procedimento: 'Consulta em Cardiologia', prioridade: 'Alta (Vermelho)', dataSolicitacao: '2026-10-04', unidadeOrigem: 'UBS Cícero Gomes', situacao: 'Agendado' },
  { protocolo: 'UBT-2026-0489', cnsMascarado: '700****3194', posicao: 2, procedimento: 'Consulta em Cardiologia', prioridade: 'Alta (Vermelho)', dataSolicitacao: '2026-10-09', unidadeOrigem: 'UBS Perequê-Açu', situacao: 'Convocado' },
  { protocolo: 'UBT-2026-0534', cnsMascarado: '898****1047', posicao: 3, procedimento: 'Consulta em Cardiologia', prioridade: 'Média (Amarelo)', dataSolicitacao: '2026-09-18', unidadeOrigem: 'UBS Ipiranguinha', situacao: 'Aguardando' },
  { protocolo: 'UBT-2026-0611', cnsMascarado: '702****5520', posicao: 1, procedimento: 'Consulta em Oftalmologia', prioridade: 'Alta (Vermelho)', dataSolicitacao: '2026-09-29', unidadeOrigem: 'UBS Maranduba', situacao: 'Agendado' },
  { protocolo: 'UBT-2026-0678', cnsMascarado: '708****9912', posicao: 2, procedimento: 'Consulta em Oftalmologia', prioridade: 'Média (Amarelo)', dataSolicitacao: '2026-08-21', unidadeOrigem: 'UBS Estufa II', situacao: 'Aguardando' },
  { protocolo: 'UBT-2026-0705', cnsMascarado: '706****4418', posicao: 3, procedimento: 'Consulta em Oftalmologia', prioridade: 'Eletiva (Azul)', dataSolicitacao: '2026-07-14', unidadeOrigem: 'UBS Itaguá', situacao: 'Aguardando' },
  { protocolo: 'UBT-2026-0742', cnsMascarado: '701****7735', posicao: 1, procedimento: 'Consulta em Neurologia', prioridade: 'Alta (Vermelho)', dataSolicitacao: '2026-09-11', unidadeOrigem: 'UBS Sesmaria', situacao: 'Convocado' },
  { protocolo: 'UBT-2026-0819', cnsMascarado: '705****2209', posicao: 2, procedimento: 'Consulta em Neurologia', prioridade: 'Média (Amarelo)', dataSolicitacao: '2026-08-05', unidadeOrigem: 'UBS Rio Escuro', situacao: 'Aguardando' },
  { protocolo: 'UBT-2026-0891', cnsMascarado: '709****6341', posicao: 1, procedimento: 'Ultrassonografia (Abdome / Tireoide / Doppler)', prioridade: 'Alta (Vermelho)', dataSolicitacao: '2026-10-15', unidadeOrigem: 'UBS Saco da Ribeira', situacao: 'Agendado' },
  { protocolo: 'UBT-2026-0924', cnsMascarado: '703****1188', posicao: 2, procedimento: 'Ultrassonografia (Abdome / Tireoide / Doppler)', prioridade: 'Média (Amarelo)', dataSolicitacao: '2026-09-24', unidadeOrigem: 'UBS Praia Dura', situacao: 'Aguardando' },
  { protocolo: 'UBT-2026-0960', cnsMascarado: '700****8052', posicao: 1, procedimento: 'Ressonância Magnética (CROSS / Regional)', prioridade: 'Alta (Vermelho)', dataSolicitacao: '2026-08-19', unidadeOrigem: 'CEM Dr. Affonso de Faria Fraga', situacao: 'Convocado' },
  { protocolo: 'UBT-2026-1014', cnsMascarado: '707****4910', posicao: 1, procedimento: 'Cirurgia Eletiva de Catarata', prioridade: 'Média (Amarelo)', dataSolicitacao: '2026-06-27', unidadeOrigem: 'UBS Camburi', situacao: 'Aguardando' },
];

export type PharmacyRow = {
  id: string;
  medicamento: string;
  classe: string;
  componente: 'Básico (REMUME)' | 'Saúde Mental' | 'Alto Custo (CEAF)';
  local: string;
  estoqueAtual: number;
  unidadeMedida: string;
  cmm: number; // Consumo Médio Mensal
  dispensacoesAno: number;
  status: 'disponivel' | 'baixo' | 'reposicao';
  observacao: string;
};

export const PHARMACY_ROWS: PharmacyRow[] = [
  { id: 'losartana', medicamento: 'Losartana Potássica 50 mg', classe: 'Anti-hipertensivo', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 148500, unidadeMedida: 'comp.', cmm: 62000, dispensacoesAno: 742800, status: 'disponivel', observacao: 'Estoque regular (72 dias)' },
  { id: 'metformina', medicamento: 'Cloridrato de Metformina 850 mg', classe: 'Antidiabético oral', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 112400, unidadeMedida: 'comp.', cmm: 48500, dispensacoesAno: 581200, status: 'disponivel', observacao: 'Estoque regular (69 dias)' },
  { id: 'hidrocloro', medicamento: 'Hidroclorotiazida 25 mg', classe: 'Diurético / Anti-hipertensivo', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 96200, unidadeMedida: 'comp.', cmm: 39000, dispensacoesAno: 468400, status: 'disponivel', observacao: 'Estoque regular (74 dias)' },
  { id: 'sinvastatina', medicamento: 'Sinvastatina 20 mg', classe: 'Hipolipemiante', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 84600, unidadeMedida: 'comp.', cmm: 34200, dispensacoesAno: 410500, status: 'disponivel', observacao: 'Estoque regular (74 dias)' },
  { id: 'omeprazol', medicamento: 'Omeprazol 20 mg', classe: 'Protetor gástrico', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 91300, unidadeMedida: 'cáps.', cmm: 41000, dispensacoesAno: 492100, status: 'disponivel', observacao: 'Estoque regular (67 dias)' },
  { id: 'dipirona', medicamento: 'Dipirona Sódica 500 mg', classe: 'Analgésico / Antitérmico', componente: 'Básico (REMUME)', local: 'Farmácia Central, UBSs e UPA', estoqueAtual: 124000, unidadeMedida: 'comp.', cmm: 55000, dispensacoesAno: 658900, status: 'disponivel', observacao: 'Estoque regular (68 dias)' },
  { id: 'amoxicilina', medicamento: 'Amoxicilina 500 mg', classe: 'Antibiótico', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 38400, unidadeMedida: 'cáps.', cmm: 24500, dispensacoesAno: 294600, status: 'disponivel', observacao: 'Estoque regular (47 dias)' },
  { id: 'azitromicina', medicamento: 'Azitromicina 500 mg', classe: 'Antibiótico', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 6800, unidadeMedida: 'comp.', cmm: 11200, dispensacoesAno: 134100, status: 'baixo', observacao: 'Pedido de reabastecimento empenhado (AF nº 1428/2026)' },
  { id: 'insulina-nph', medicamento: 'Insulina Humana NPH 100 UI/mL', classe: 'Insulina / Diabetes', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 4280, unidadeMedida: 'frascos', cmm: 1850, dispensacoesAno: 22190, status: 'disponivel', observacao: 'Rede de frio monitorada (69 dias)' },
  { id: 'salbutamol', medicamento: 'Sulfato de Salbutamol 100 mcg (Spray)', classe: 'Broncodilatador', componente: 'Básico (REMUME)', local: 'Farmácia Central e UBSs', estoqueAtual: 1620, unidadeMedida: 'frascos', cmm: 940, dispensacoesAno: 11280, status: 'disponivel', observacao: 'Estoque regular (52 dias)' },
  { id: 'levotiroxina', medicamento: 'Levotiroxina Sódica 50 mcg', classe: 'Hormônio tireoidiano', componente: 'Básico (REMUME)', local: 'Farmácia Central', estoqueAtual: 51400, unidadeMedida: 'comp.', cmm: 21000, dispensacoesAno: 252400, status: 'disponivel', observacao: 'Estoque regular (73 dias)' },
  { id: 'sertralina', medicamento: 'Cloridrato de Sertralina 50 mg', classe: 'Antidepressivo (Controlado)', componente: 'Saúde Mental', local: 'Farmácia Central e CAPS', estoqueAtual: 46800, unidadeMedida: 'comp.', cmm: 23400, dispensacoesAno: 280900, status: 'disponivel', observacao: 'Dispensação com receita controlada (60 dias)' },
  { id: 'clonazepam', medicamento: 'Clonazepam 2 mg', classe: 'Ansiolítico / Anticonvulsivante', componente: 'Saúde Mental', local: 'Farmácia Central e CAPS', estoqueAtual: 9200, unidadeMedida: 'comp.', cmm: 16400, dispensacoesAno: 196500, status: 'baixo', observacao: 'Entrega parcial prevista para 18/12/2026 (PE 089/2026)' },
  { id: 'risperidona', medicamento: 'Risperidona 2 mg', classe: 'Antipsicótico', componente: 'Saúde Mental', local: 'Farmácia Central e CAPS', estoqueAtual: 28900, unidadeMedida: 'comp.', cmm: 12100, dispensacoesAno: 145200, status: 'disponivel', observacao: 'Estoque regular (71 dias)' },
  { id: 'cefalexina-susp', medicamento: 'Cefalexina 250 mg/5 mL (Suspensão)', classe: 'Antibiótico pediátrico', componente: 'Básico (REMUME)', local: 'Farmácia Central', estoqueAtual: 0, unidadeMedida: 'frascos', cmm: 680, dispensacoesAno: 7420, status: 'reposicao', observacao: 'Ata de Registro de Preços em reposição — previsão 22/12/2026; alternativa terapêutica disponível' },
  { id: 'adalimumabe', medicamento: 'Adalimumabe 40 mg (Seringa)', classe: 'Imunobiológico', componente: 'Alto Custo (CEAF)', local: 'Farmácia de Alto Custo', estoqueAtual: 142, unidadeMedida: 'seringas', cmm: 64, dispensacoesAno: 768, status: 'disponivel', observacao: 'Fornecimento estadual SES-SP / DRS-XVII regular' },
  { id: 'budesonida-form', medicamento: 'Formoterol + Budesonida 12/400 mcg', classe: 'Asma grave / DPOC', componente: 'Alto Custo (CEAF)', local: 'Farmácia de Alto Custo', estoqueAtual: 410, unidadeMedida: 'frascos', cmm: 195, dispensacoesAno: 2340, status: 'disponivel', observacao: 'Fornecimento estadual regular (63 dias)' },
  { id: 'atorvastatina', medicamento: 'Atorvastatina Cálcica 40 mg', classe: 'Hipolipemiante especializado', componente: 'Alto Custo (CEAF)', local: 'Farmácia de Alto Custo', estoqueAtual: 3100, unidadeMedida: 'comp.', cmm: 5400, dispensacoesAno: 64800, status: 'baixo', observacao: 'Remessa mensal SES-SP programada para 16/12/2026' },
];

export type UrgencySurveillanceRow = {
  id: string;
  unidade: string;
  eixo: 'Urgência e Emergência' | 'Vigilância em Saúde' | 'Bem-Estar Animal';
  indicadorPrincipal: string;
  totalAno: number;
  detalheTecnico: string;
};

export const URGENCY_SURVEILLANCE_ROWS: UrgencySurveillanceRow[] = [
  { id: 'upa-maranduba', unidade: 'UPA 24h Maranduba (Luiz Carlos Alves Pedroso)', eixo: 'Urgência e Emergência', indicadorPrincipal: 'Atendimentos de urgência e observação', totalAno: 89420, detalheTecnico: 'Classificação de risco Manchester · 2.180 tomografias 24h · tempo médio triagem 11 min' },
  { id: 'pa-ipiranguinha', unidade: 'P.A. Ipiranguinha (12 horas)', eixo: 'Urgência e Emergência', indicadorPrincipal: 'Atendimentos de pronto atendimento diurno', totalAno: 46280, detalheTecnico: 'Atendimento diário das 7h às 19h para quadros agudos de baixa e média complexidade' },
  { id: 'sentinela', unidade: 'Unidade Sentinela (UBS Cícero Gomes)', eixo: 'Urgência e Emergência', indicadorPrincipal: 'Atendimentos de arboviroses e síndromes gripais', totalAno: 24610, detalheTecnico: 'Testagem rápida para dengue, influenza e Covid-19 · funcionamento de segunda a segunda' },
  { id: 'samu', unidade: 'SAMU 192 — Ubatuba (Região Central e Sul)', eixo: 'Urgência e Emergência', indicadorPrincipal: 'Ocorrências móveis atendidas (USB / USA / SIV)', totalAno: 9480, detalheTecnico: 'Tempo médio de resposta urbano: 13 min · nova base Região Sul inaugurada em out/2026' },
  { id: 'santa-casa', unidade: 'Santa Casa de Ubatuba (Conveniada SUS)', eixo: 'Urgência e Emergência', indicadorPrincipal: 'Internações SUS, partos e cirurgias', totalAno: 15150, detalheTecnico: '4.820 internações clínicas/cirúrgicas · 1.090 partos SUS · 9.240 atendimentos de emergência referenciada' },
  { id: 'visa', unidade: 'Vigilância Sanitária (VISA)', eixo: 'Vigilância em Saúde', indicadorPrincipal: 'Inspeções sanitárias e licenciamentos', totalAno: 3840, detalheTecnico: '1.920 licenças emitidas/renovadas · 1.410 vistorias de rotina · 510 apurações de denúncias' },
  { id: 'viep-zoonoses', unidade: 'VIEP e Centro de Zoonoses (Controle de Endemias)', eixo: 'Vigilância em Saúde', indicadorPrincipal: 'Visitas domiciliares de combate a vetores', totalAno: 94600, detalheTecnico: 'Bloqueios de criadouros de Aedes aegypti, monitoramento de esporotricose e boletins semanais' },
  { id: 'cra', unidade: 'Centro de Referência Animal (CRA) e Castra Móvel', eixo: 'Bem-Estar Animal', indicadorPrincipal: 'Castrações gratuitas e consultas veterinárias', totalAno: 6420, detalheTecnico: '3.980 castrações de cães e gatos · 2.440 atendimentos clínicos e apurações de maus-tratos' },
];

export type BudgetSubfunctionRow = {
  codigo: string;
  subfuncao: string;
  dotacao: number;
  empenhado: number;
  liquidado: number;
  pago: number;
};

export const BUDGET_SUBFUNCTIONS: BudgetSubfunctionRow[] = [
  { codigo: '10.301', subfuncao: 'Atenção Básica (UBS, ESF, Saúde Bucal e e-Multi)', dotacao: 108500000, empenhado: 102840000, liquidado: 97920000, pago: 95180000 },
  { codigo: '10.302', subfuncao: 'Assistência Hospitalar e Ambulatorial (UPA, CEM, Santa Casa, SAMU)', dotacao: 124200000, empenhado: 118960000, liquidado: 113450000, pago: 109820000 },
  { codigo: '10.303', subfuncao: 'Suporte Profilático e Terapêutico (Medicamentos / REMUME)', dotacao: 24800000, empenhado: 23410000, liquidado: 21980000, pago: 21150000 },
  { codigo: '10.304', subfuncao: 'Vigilância Sanitária', dotacao: 5900000, empenhado: 5420000, liquidado: 5180000, pago: 5040000 },
  { codigo: '10.305', subfuncao: 'Vigilância Epidemiológica, Imunização e Endemias', dotacao: 14600000, empenhado: 13890000, liquidado: 13120000, pago: 12760000 },
  { codigo: '10.122', subfuncao: 'Administração Geral, Frota SUS e Manutenção Predial', dotacao: 18400000, empenhado: 17120000, liquidado: 16240000, pago: 15810000 },
];

export const SUS_INSTRUMENTS = [
  { sigla: 'PMS 2026–2029', nome: 'Plano Municipal de Saúde (Quadrienal)', norma: 'LC nº 141/2012 · Art. 30', situacao: 'Aprovado pelo COMUS', data: '2026-01-20', href: 'https://www.ubatuba.sp.gov.br/portais-de-transparencia' },
  { sigla: 'PAS 2026', nome: 'Programação Anual de Saúde — Exercício 2026', norma: 'LC nº 141/2012 · Art. 36', situacao: 'Em execução', data: '2026-02-10', href: 'https://www.ubatuba.sp.gov.br/portais-de-transparencia' },
  { sigla: 'RDQA 1º Quad/2026', nome: 'Relatório Detalhado do 1º Quadrimestre (Jan–Abr)', norma: 'Audiência Pública na Câmara', situacao: 'Apresentado em Audiência', data: '2026-05-29', href: 'https://www.ubatuba.sp.gov.br/portais-de-transparencia' },
  { sigla: 'RDQA 2º Quad/2026', nome: 'Relatório Detalhado do 2º Quadrimestre (Mai–Ago)', norma: 'Audiência Pública na Câmara', situacao: 'Apresentado em Audiência', data: '2026-10-02', href: '/noticias/saude-apresenta-balanco-do-2-quadrimestre-de-2026-com-mais-de-685-mil-atendimentos' },
  { sigla: 'RDQA 3º Quad/2026', nome: 'Relatório Detalhado do 3º Quadrimestre (Set–Dez)', norma: 'LC nº 141/2012 · Prazo Fev/2027', situacao: 'Em consolidação', data: '2026-12-10', href: 'https://www.ubatuba.sp.gov.br/portais-de-transparencia' },
  { sigla: 'SIOPS / Audesp', nome: 'Demonstrativos de Aplicação Mínima em ASPS (LC 141/2012)', norma: 'TCE-SP · Mínimo 15% RLI', situacao: '26,4% aplicados (regular)', data: '2026-11-30', href: 'https://www.ubatuba.sp.gov.br/portais-de-transparencia' },
];

export const PNTP_CHECKLIST = [
  { codigo: 'PNTP 18.1', criterio: 'Plano de Saúde, Programação Anual (PAS) e Relatórios de Gestão (RDQA/RAG)', base: 'LC 141/2012 · PNTP/ATRICON', status: 'Estruturado' },
  { codigo: 'PNTP 18.2', criterio: 'Serviços de saúde com endereços, horários, telefones e mapa de localização', base: 'LAI Art. 8º · PNTP/ATRICON', status: 'Atendido (49 unidades)' },
  { codigo: 'PNTP 18.3', criterio: 'Relação de chefias, estrutura organizacional e quadro responsável por área', base: 'Lei 4.418/2021 · PNTP/ATRICON', status: 'Atendido (Organograma)' },
  { codigo: 'PNTP 18.4', criterio: 'Relação de medicamentos (REMUME / Alto Custo), estoque e previsão de reposição', base: 'PNTP/ATRICON · TCE-SP', status: 'Estruturado (Painel Farmácia)' },
  { codigo: 'PNTP 18.5', criterio: 'Lista de espera da Regulação com prioridade clínica, ordem e proteção LGPD', base: 'Lei SP 17.745/2023 · LGPD', status: 'Estruturado (Painel Filas)' },
  { codigo: 'PNTP 18.6', criterio: 'Dados abertos exportáveis (CSV/JSON), pesquisa ativa e canal de Ouvidoria/e-SIC', base: 'LAI Art. 8º §3º · PNTP', status: 'Atendido (Exportação ativa)' },
];

export const GLOSSARY = [
  { termo: 'ATRICON / PNTP', definicao: 'Programa Nacional de Transparência Pública da Associação dos Membros dos Tribunais de Contas do Brasil (critérios 18.1 a 18.6 específicos da área da Saúde).' },
  { termo: 'ASPS (LC 141/2012)', definicao: 'Ações e Serviços Públicos de Saúde. A Constituição Federal e a Lei Complementar nº 141/2012 determinam aplicação mínima de 15% da receita líquida de impostos municipais.' },
  { termo: 'RDQA / RAG', definicao: 'Relatório Detalhado do Quadrimestre Anterior e Relatório Anual de Gestão, apresentados obrigatoriamente em audiência pública na Câmara Municipal e ao Conselho de Saúde.' },
  { termo: 'REMUME / CEAF', definicao: 'Relação Municipal de Medicamentos Essenciais (Atenção Básica) e Componente Especializado da Assistência Farmacêutica (medicamentos de Alto Custo).' },
  { termo: 'CMM', definicao: 'Consumo Médio Mensal — referência logística auditada pelo TCE-SP para medir cobertura em dias de estoque e evitar desabastecimento ou desperdício.' },
  { termo: 'LGPD nas Filas (Lei SP 17.745/2023)', definicao: 'A publicidade da ordem de espera do SUS preserva a privacidade do paciente: exibe apenas protocolo, CNS mascarado, data, prioridade clínica e posição, sem nome completo ou CPF.' },
];
