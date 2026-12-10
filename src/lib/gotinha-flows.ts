export type GotinhaPose = 'wave' | 'happy' | 'thinking' | 'care' | 'help';

export type GotinhaAction = {
  label: string;
  href: string;
  kind?: 'primary' | 'secondary' | 'danger';
  external?: boolean;
};

export type GotinhaOption = {
  label: string;
  nextFlow: string;
};

export type GotinhaReply = {
  id: string;
  pose: GotinhaPose;
  text: string;
  bullets?: string[];
  actions?: GotinhaAction[];
  options?: GotinhaOption[];
};

export const GOTINHA_AVATAR: Record<GotinhaPose, string> = {
  wave: '/assets/gotinha/gotinha-wave.svg',
  happy: '/assets/gotinha/gotinha-happy.svg',
  thinking: '/assets/gotinha/gotinha-thinking.svg',
  care: '/assets/gotinha/gotinha-care.svg',
  help: '/assets/gotinha/gotinha-help.svg',
};

const MENU_PRINCIPAL: GotinhaOption[] = [
  { label: 'Onde procurar atendimento?', nextFlow: 'onde-ir' },
  { label: 'Vacinação', nextFlow: 'vacinacao' },
  { label: 'Farmácia e medicamentos', nextFlow: 'farmacia' },
  { label: 'Consultas, exames e fila', nextFlow: 'consultas-fila' },
  { label: 'Unidades e mapa', nextFlow: 'unidades-mapa' },
  { label: 'Saúde mental (CAPS)', nextFlow: 'saude-mental' },
  { label: 'Dengue, Zoonoses e CRA', nextFlow: 'dengue-zoonoses' },
  { label: 'Transparência e gestão', nextFlow: 'gestao-transparencia' },
  { label: 'Falar com a Secretaria', nextFlow: 'ouvidoria-contato' },
];

const VOLTAR_MENU: GotinhaOption[] = [
  { label: 'Voltar ao menu principal', nextFlow: 'inicio' },
  { label: 'Falar com a Secretaria', nextFlow: 'ouvidoria-contato' },
];

export const GOTINHA_FLOWS: Record<string, GotinhaReply> = {
  inicio: {
    id: 'inicio',
    pose: 'wave',
    text: 'Olá! Eu sou o Gotinha, assistente automático da Secretaria Municipal de Saúde de Ubatuba. Como posso ajudar hoje?',
    options: MENU_PRINCIPAL,
  },

  'onde-ir': {
    id: 'onde-ir',
    pose: 'care',
    text: 'Para indicar a unidade ideal do SUS em Ubatuba, escolha o que melhor descreve a situação:',
    options: [
      { label: 'Consulta de rotina / sintomas leves', nextFlow: 'onde-ubs' },
      { label: 'Gripe, virose, dengue ou Covid-19', nextFlow: 'onde-sentinela' },
      { label: 'Urgência (dor forte, febre alta, corte)', nextFlow: 'onde-urgencia' },
      { label: 'Emergência grave / risco de vida', nextFlow: 'emergencia-samu' },
      { label: 'Voltar ao menu principal', nextFlow: 'inicio' },
    ],
  },

  'onde-ubs': {
    id: 'onde-ubs',
    pose: 'happy',
    text: 'Para consultas de rotina, pré-natal, vacinação, curativos e acompanhamento de hipertensão ou diabetes, procure a Unidade Básica de Saúde (UBS) do seu bairro.',
    bullets: [
      'Funcionamento padrão: segunda a sexta-feira, das 7h às 17h.',
      'Leve documento oficial com foto, CPF ou Cartão do SUS.',
    ],
    actions: [
      { label: 'Ver lista das 49 unidades', href: '/unidades', kind: 'primary' },
      { label: 'Abrir mapa de bairros', href: '/unidades/mapa', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'onde-sentinela': {
    id: 'onde-sentinela',
    pose: 'care',
    text: 'Para sintomas de gripe, viroses, dengue ou Covid-19, procure sua UBS ou a Unidade Sentinela (UBS Cícero Gomes), exclusiva para doenças sazonais.',
    bullets: [
      'Endereço: Rua Sebastião Benedito da Rocha, 199 — Silop.',
      'Horário: todos os dias (inclusive finais de semana e feriados), das 8h às 20h.',
      'Telefone: (12) 3833-1406.',
    ],
    actions: [
      { label: 'Detalhes da Unidade Sentinela', href: '/unidades/unidade-sentinela-ubs-cicero-gomes', kind: 'primary' },
      { label: 'Ver no mapa', href: '/unidades/mapa?unidade=unidade-sentinela-ubs-cicero-gomes', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'onde-urgencia': {
    id: 'onde-urgencia',
    pose: 'care',
    text: 'Em quadros agudos que precisam de avaliação rápida, a rede de urgência de Ubatuba conta com:',
    bullets: [
      'UPA 24h Maranduba (Região Sul): Av. do Engenho, 270 — atendimento 24h · (12) 3849-5440.',
      'P.A. Ipiranguinha (12 horas): Rua da Assembleia, 114 — todos os dias, 7h às 19h · (12) 3832-5110.',
      'Santa Casa de Ubatuba (emergências de maior complexidade e maternidade): Rua Conceição, 135 — 24h · (12) 3832-1600.',
    ],
    actions: [
      { label: 'Ligar SAMU 192', href: 'tel:192', kind: 'danger' },
      { label: 'Ver unidades de urgência no mapa', href: '/unidades/mapa', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'emergencia-samu': {
    id: 'emergencia-samu',
    pose: 'care',
    text: 'Em caso de risco de vida, dor no peito, falta de ar intensa, desmaio, sinais de AVC ou acidente grave, ligue imediatamente para o SAMU 192 ou procure a Santa Casa / UPA 24h.',
    bullets: [
      'SAMU 192: atendimento móvel de urgência 24 horas, gratuito.',
      'Santa Casa de Ubatuba: Rua Conceição, 135 — Centro (24h).',
      'UPA 24h Maranduba: Av. do Engenho, 270 — Rio da Prata / Maranduba (24h).',
    ],
    actions: [
      { label: 'Ligar agora para o SAMU 192', href: 'tel:192', kind: 'danger' },
      { label: 'Ver mapa das unidades', href: '/unidades/mapa', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  vacinacao: {
    id: 'vacinacao',
    pose: 'happy',
    text: 'Todas as vacinas do Calendário Nacional do SUS são gratuitas nas salas de vacina das UBSs de Ubatuba!',
    bullets: [
      'Campanha ativa: Vacinação contra a Influenza (Gripe) 2026.',
      'Documentos: documento oficial com foto, Cartão do SUS ou CPF e caderneta de vacinação.',
      'Atendimento nas UBSs de segunda a sexta-feira.',
    ],
    actions: [
      { label: 'Ver calendário de vacinação', href: '/servicos/vacinacao', kind: 'primary' },
      { label: 'Ver campanhas ativas', href: '/campanhas', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  farmacia: {
    id: 'farmacia',
    pose: 'happy',
    text: 'A dispensação gratuita de medicamentos pelo SUS acontece na Farmácia Central, na Farmácia de Alto Custo e nas farmácias das UBSs.',
    bullets: [
      'Farmácia Central (mais de 200 medicamentos): Rua Dona Maria Alves, 882 — Centro · Seg a sex, 7h às 17h · (12) 3834-1096.',
      'Farmácia de Alto Custo (protocolo/retirada): mesmo endereço · (12) 3834-1097.',
      'Leve receita médica válida do SUS, documento com foto e Cartão do SUS.',
    ],
    actions: [
      { label: 'Ver estoque e REMUME na Transparência', href: '/transparencia', kind: 'primary' },
      { label: 'Detalhes da Farmácia Central', href: '/unidades/farmacia-central-e-farmacia-de-alto-custo', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'consultas-fila': {
    id: 'consultas-fila',
    pose: 'happy',
    text: 'Consultas especializadas (CEM), odontologia especializada (CEO), reabilitação (UNIR) e exames são regulados pelo Complexo Regulador a partir do encaminhamento da sua UBS.',
    bullets: [
      'CEM Dr. Affonso de Faria Fraga: Av. Rio Grande do Sul, 710 — Centro · (12) 3834-2317.',
      'CEO (Odontologia Especializada): Av. Rio Grande do Sul, 710 — Centro · (12) 3832-2320.',
      'UNIR (Reabilitação): Rua Coronel Domiciano, 535 — Centro · (12) 3832-4111.',
      'Mantenha seu telefone e endereço atualizados na UBS para receber o aviso do agendamento.',
    ],
    actions: [
      { label: 'Consultar Transparência e Filas', href: '/transparencia', kind: 'primary' },
      { label: 'Ver todos os serviços', href: '/servicos', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'unidades-mapa': {
    id: 'unidades-mapa',
    pose: 'happy',
    text: 'Ubatuba conta com 49 unidades e serviços cadastrados no portal, distribuídos pelas regiões Norte, Central e Sul.',
    bullets: [
      '29 Unidades Básicas de Saúde (UBS) nos bairros.',
      'Urgência: UPA 24h Maranduba, P.A. Ipiranguinha 12h, Unidade Sentinela, SAMU 192 e Santa Casa.',
      'Especialidades, 3 CAPS, Farmácia Central, Vigilância em Saúde e CRA.',
    ],
    actions: [
      { label: 'Abrir mapa interativo de Ubatuba', href: '/unidades/mapa', kind: 'primary' },
      { label: 'Pesquisar unidades por bairro', href: '/unidades', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'saude-mental': {
    id: 'saude-mental',
    pose: 'care',
    text: 'O cuidado em saúde mental pelo SUS em Ubatuba é gratuito e sigiloso na Rede de Atenção Psicossocial (CAPS):',
    bullets: [
      'CAPS I Irineia de Oliveira (Adulto): Rua dos Três Poderes, 51 — Estufa II · (12) 3832-7206.',
      'CAPS-AD / CREAD Paulo Romero (Álcool e Drogas — porta aberta, sem encaminhamento): Rua dos Três Poderes, 121 — Estufa II · (12) 3832-5431.',
      'CAPS IJ (Infantojuvenil): Rua Conceição, 146 — Centro · (12) 3832-6805.',
    ],
    actions: [
      { label: 'Ver unidades de Saúde Mental', href: '/unidades', kind: 'primary' },
      { label: 'Falar com a Secretaria', href: '/contatos', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'dengue-zoonoses': {
    id: 'dengue-zoonoses',
    pose: 'happy',
    text: 'Veja os canais oficiais de combate à dengue, zoonoses e proteção animal em Ubatuba:',
    bullets: [
      'Sintomas de dengue: procure a UBS do bairro ou a Unidade Sentinela (todos os dias, 8h às 20h).',
      'Centro de Zoonoses (vetores e esporotricose): Rua Pedro Lucindo, s/nº — Horto · (12) 3832-5734.',
      'Vigilância Epidemiológica (VIEP): (12) 3834-1051 · Vigilância Sanitária (VISA): (12) 3832-6810.',
      'CRA / Castra Móvel (castração gratuita e maus-tratos): Rua Madame Janina, 28 — Perequê-Açu · (12) 3833-1085.',
    ],
    actions: [
      { label: 'Detalhes do CRA (Bem-Estar Animal)', href: '/unidades/centro-de-referencia-animal-cra', kind: 'primary' },
      { label: 'Ver notícias de Vigilância', href: '/noticias', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'gestao-transparencia': {
    id: 'gestao-transparencia',
    pose: 'happy',
    text: 'Você pode consultar toda a estrutura oficial, chefias e indicadores públicos da Secretaria Municipal de Saúde:',
    bullets: [
      'Secretário Municipal de Saúde: Ailton Félix da Conceição · Secretário Adjunto: Murilo Matheus Moreira Possa.',
      'Organograma em grade interativa com todas as diretorias, setores e PDF para download.',
      'Portal da Transparência da Saúde com atendimentos, filas, farmácia e execução orçamentária.',
    ],
    actions: [
      { label: 'Abrir Portal da Transparência', href: '/transparencia', kind: 'primary' },
      { label: 'Ver Organograma', href: '/secretaria/organograma', kind: 'secondary' },
      { label: 'Ver Chefias', href: '/secretaria/chefias', kind: 'secondary' },
    ],
    options: VOLTAR_MENU,
  },

  'ouvidoria-contato': {
    id: 'ouvidoria-contato',
    pose: 'help',
    text: 'Aqui estão os canais oficiais para falar diretamente com a Secretaria Municipal de Saúde de Ubatuba:',
    bullets: [
      'Sede Administrativa: Av. Rio Grande do Sul, 710 — Centro · Seg a sex, 8h–12h e 13h–17h.',
      'Telefone geral: (12) 3834-2300 · E-mail: saude@ubatuba.sp.gov.br.',
      'Ouvidoria da Saúde (elogios, sugestões, reclamações e denúncias): (12) 3834-2321 · ouvidoria.saude@ubatuba.sp.gov.br.',
    ],
    actions: [
      { label: 'Enviar mensagem pelo formulário', href: '/contatos', kind: 'primary' },
      { label: 'Ligar (12) 3834-2300', href: 'tel:+551238342300', kind: 'secondary' },
      { label: 'Ouvidoria (12) 3834-2321', href: 'tel:+551238342321', kind: 'secondary' },
    ],
    options: [{ label: 'Voltar ao menu principal', nextFlow: 'inicio' }],
  },

  'fora-escopo': {
    id: 'fora-escopo',
    pose: 'help',
    text: 'Hmm, essa dúvida foge do que consigo responder por aqui! Como sou um assistente automático com fluxos pré-cadastrados (sem IA), não faço avaliações médicas nem consulto prontuários ou agendamentos individuais.',
    bullets: [
      'Para atendimento personalizado, entre em contato diretamente com a Secretaria Municipal de Saúde de Ubatuba:',
      'Telefone: (12) 3834-2300 · Ouvidoria: (12) 3834-2321 · E-mail: saude@ubatuba.sp.gov.br.',
    ],
    actions: [
      { label: 'Falar diretamente com a Secretaria', href: '/contatos', kind: 'primary' },
      { label: 'Ligar para a Secretaria', href: 'tel:+551238342300', kind: 'secondary' },
      { label: 'Ouvidoria da Saúde', href: 'tel:+551238342321', kind: 'secondary' },
    ],
    options: [
      { label: 'Ver assuntos que posso responder', nextFlow: 'inicio' },
      { label: 'Onde procurar atendimento?', nextFlow: 'onde-ir' },
    ],
  },
};

const normText = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const RULES: { flow: string; keywords: string[]; weight?: number }[] = [
  {
    flow: 'emergencia-samu',
    weight: 6,
    keywords: ['samu', '192', 'emergencia', 'infarto', 'avc', 'desmaio', 'ambulancia', 'falta de ar', 'socorro', 'risco de vida', 'acidente grave', 'hemorragia', 'dor no peito', 'convulsao'],
  },
  {
    flow: 'fora-escopo',
    weight: 4,
    keywords: [
      'meu exame', 'resultado do exame', 'resultado de exame', 'minha consulta', 'meu agendamento',
      'minha posicao', 'meu prontuario', 'meu cpf', 'meu cartao sus', 'diagnostico',
      'que remedio tomar', 'qual remedio', 'devo tomar', 'posso tomar', 'o que tomar',
      'estou sentindo', 'receitar', 'me receita', 'atestado', 'laudo medico', 'prescricao',
    ],
  },
  {
    flow: 'ouvidoria-contato',
    weight: 1.6,
    keywords: ['ouvidoria', 'reclamacao', 'denuncia', 'elogio', 'sugestao', 'telefone', 'contato', 'email', 'e-mail', 'falar com', 'atendente', 'humano', 'secretaria endereco', 'sede'],
  },
  {
    flow: 'vacinacao',
    weight: 2.2,
    keywords: ['vacina', 'vacinacao', 'imunizacao', 'vacina gripe', 'vacina da gripe', 'influenza', 'caderneta', 'bcg', 'hpv', 'febre amarela', 'sarampo', 'sala de vacina'],
  },
  {
    flow: 'onde-urgencia',
    weight: 2.2,
    keywords: ['upa', 'upa 24h', 'pronto atendimento', 'pa ipiranguinha', 'santa casa', 'hospital', 'urgencia', '24h', '24 horas', 'maternidade'],
  },
  {
    flow: 'onde-sentinela',
    weight: 1.8,
    keywords: ['sentinela', 'gripe', 'virose', 'covid', 'sintoma gripal', 'cicero gomes'],
  },
  {
    flow: 'farmacia',
    weight: 1.8,
    keywords: ['farmacia', 'remedio', 'medicamento', 'alto custo', 'remume', 'estoque', 'receita', 'insulina', 'losartana', 'dipirona'],
  },
  {
    flow: 'consultas-fila',
    weight: 1.8,
    keywords: ['especialidade', 'especialista', 'cem', 'ceo', 'dentista', 'odontologia', 'unir', 'fisioterapia', 'reabilitacao', 'exame', 'fila', 'regulacao', 'encaminhamento', 'cardiologia', 'ortopedia', 'oftalmologia', 'neurologia'],
  },
  {
    flow: 'saude-mental',
    weight: 1.8,
    keywords: ['caps', 'psicologo', 'psiquiatra', 'saude mental', 'ansiedade', 'depressao', 'alcool', 'drogas', 'cread', 'infantojuvenil'],
  },
  {
    flow: 'dengue-zoonoses',
    weight: 1.8,
    keywords: ['dengue', 'zoonoses', 'arbovirose', 'mosquito', 'aedes', 'esporotricose', 'visa', 'vigilancia', 'cra', 'castracao', 'castra movel', 'animal', 'cachorro', 'gato', 'maus tratos'],
  },
  {
    flow: 'gestao-transparencia',
    weight: 1.8,
    keywords: ['transparencia', 'organograma', 'chefia', 'diretor', 'diretora', 'secretario', 'ailton', 'simone', 'arieli', 'orcamento', 'gasto', 'rdqa', 'prestacao de contas', 'tribunal de contas'],
  },
  {
    flow: 'unidades-mapa',
    weight: 0.85,
    keywords: ['ubs', 'posto de saude', 'unidade', 'mapa', 'bairro', 'endereco', 'horario', 'onde fica', 'perto de mim', 'maranduba', 'camburi', 'itagua', 'pereque', 'estufa', 'ipiranguinha', 'tabatinga', 'picinguaba', 'itamambuca', 'praia dura'],
  },
  {
    flow: 'onde-ir',
    weight: 1.1,
    keywords: ['onde ir', 'onde procurar', 'atendimento', 'preciso de medico', 'consulta'],
  },
];

const GREETINGS = new Set(['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'opa', 'e ai', 'menu', 'ajuda', 'inicio', 'comecar']);

function matchesKeyword(paddedQuery: string, kw: string): boolean {
  // Siglas e termos curtos (<= 4 letras) exigem fronteira de palavra para evitar falsos positivos
  if (kw.length <= 4 && !kw.includes(' ')) {
    return paddedQuery.includes(` ${kw} `);
  }
  return paddedQuery.includes(kw);
}

/**
 * Motor determinístico (100% sem IA): identifica a intenção pré-cadastrada por palavras-chave
 * ou encaminha com transparência para o contato direto da Secretaria Municipal de Saúde.
 */
export function matchGotinhaMessage(rawInput: string): GotinhaReply {
  const q = normText(rawInput);
  if (!q) return GOTINHA_FLOWS.inicio;
  if (GREETINGS.has(q)) return GOTINHA_FLOWS.inicio;

  const padded = ` ${q} `;
  let bestFlow: string | null = null;
  let bestScore = 0;

  for (const rule of RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (matchesKeyword(padded, kw)) {
        // Frases mais específicas pontuam mais alto
        score += (kw.includes(' ') ? 2 : 1) * (rule.weight ?? 1);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestFlow = rule.flow;
    }
  }

  if (bestFlow && bestScore > 0) {
    return GOTINHA_FLOWS[bestFlow];
  }
  return GOTINHA_FLOWS['fora-escopo'];
}
