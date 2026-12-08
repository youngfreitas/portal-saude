// Semente oficial da Secretaria Municipal de Saúde de Ubatuba/SP.
// Dados reais levantados no Portal da Prefeitura (ubatuba.sp.gov.br), Diário Oficial (atos de 2026)
// e CNES/DataSUS (CNPJ 46.482.857/0001-96). Campos sem confirmação oficial permanecem nulos e aparecem
// no portal como “Informação pendente de confirmação oficial”.
// Idempotente: pode ser executado novamente para atualizar dados oficiais e remover registros fictícios antigos.
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { and, count, eq, ilike, inArray, or } from 'drizzle-orm';
import * as s from '../src/db/schema';
import { hashPassword, passwordProblem } from '../src/lib/password';
import { slugify } from '../src/lib/slug';

const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://portal:portal@localhost:5432/portal' });
const db = drizzle(pool, { schema: s });

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) { console.log('SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD ausentes: administrador não criado.'); return; }
  const problem = passwordProblem(password);
  if (problem) throw new Error('SEED_ADMIN_PASSWORD fraca: ' + problem);
  const [exists] = await db.select().from(s.users).where(eq(s.users.email, email));
  if (exists) { console.log('Administrador já existe.'); return; }
  await db.insert(s.users).values({ name: process.env.SEED_ADMIN_NAME ?? 'Administrador', email, passwordHash: await hashPassword(password), role: 'administrador' });
  console.log('Administrador criado:', email);
}

async function empty(table: Parameters<typeof db.select>[0] extends never ? never : any) {
  const [{ n }] = await db.select({ n: count() }).from(table);
  return n === 0;
}

async function setSetting(key: string, value: string) {
  await db.insert(s.settings).values({ key, value }).onConflictDoUpdate({
    target: s.settings.key,
    set: { value, updatedAt: new Date() },
  });
}

/** Remove registros fictícios de versões anteriores de demonstração, preservando conteúdo real. */
async function cleanupLegacyDemo() {
  const demoUnitSlugs = [
    'ubs-centro', 'esf-itagua', 'ubs-pereque-acu', 'upa-24h-ubatuba',
    'caps-ubatuba', 'farmacia-municipal', 'vigilancia-em-saude', 'esf-maranduba',
  ];
  await db.delete(s.units).where(or(inArray(s.units.slug, demoUnitSlugs), ilike(s.units.email, '%@exemplo.gov.br')));
  await db.delete(s.people).where(ilike(s.people.email, '%@exemplo.gov.br'));
  await db.delete(s.contactChannels).where(or(ilike(s.contactChannels.email, '%@exemplo.gov.br'), ilike(s.contactChannels.phone, '(12) 0000-%')));
  await db.delete(s.socialPosts).where(ilike(s.socialPosts.url, '%/demo%'));
  await db.delete(s.socialProfiles).where(inArray(s.socialProfiles.url, [
    'https://www.instagram.com/', 'https://www.facebook.com/', 'https://www.youtube.com/',
  ]));
}

async function seedSettings() {
  const official: Record<string, string> = {
    site_name: 'Secretaria Municipal de Saúde de Ubatuba',
    hero_title: 'Saúde pública em Ubatuba, perto de você',
    hero_text: 'Encontre unidades de saúde, serviços, campanhas e comunicados oficiais da Secretaria Municipal de Saúde.',
    prefeitura_url: 'https://www.ubatuba.sp.gov.br',
    demo_mode: '',
    headquarters_address: 'Avenida Rio Grande do Sul, 710 — Centro, Ubatuba/SP',
    main_phone: '(12) 3834-2300',
    main_email: 'saude@ubatuba.sp.gov.br',
    opening_hours: 'Segunda a sexta-feira, das 8h às 12h e das 13h às 17h',
    about_text: 'A Secretaria Municipal de Saúde (SMS) de Ubatuba planeja, dirige, administra, controla e avalia as ações e serviços de saúde do SUS no município, abrangendo Atenção Primária, Atenção Especializada, Urgência e Emergência, Vigilância em Saúde, Assistência Farmacêutica e Proteção e Bem-Estar Animal.',
    mission: 'Garantir acesso universal, integral e gratuito aos serviços de saúde pública em Ubatuba pelo Sistema Único de Saúde (SUS), com foco na prevenção, no cuidado humanizado e na gestão transparente dos recursos públicos.',
    attributions: [
      'Propor, em articulação com o Conselho Municipal de Saúde, as políticas e normas sobre saúde coletiva e ação sanitária;',
      'Dirigir, administrar, controlar e avaliar as ações dos serviços de saúde no Município;',
      'Promover a realização de estudos, pesquisas e levantamentos para identificar necessidades e propor soluções na prestação dos serviços de saúde;',
      'Promover e orientar a elaboração e a execução de planos e programas de saúde definidos em planejamento estratégico com todos os órgãos da Secretaria.',
    ].join('\n'),
    lgpd_controller: 'Prefeitura Municipal da Estância Balneária de Ubatuba — CNPJ 46.482.857/0001-96 (Secretaria Municipal de Saúde)',
    ombudsman_url: '/contatos#ouvidoria',
  };
  for (const [k, val] of Object.entries(official)) await setSetting(k, val);
  // Limpa DPO fictício se tiver sido preenchido por seed de demonstração antigo
  await db.update(s.settings).set({ value: '', updatedAt: new Date() }).where(and(eq(s.settings.key, 'lgpd_dpo_name'), ilike(s.settings.value, '%demonstração%')));
  await db.update(s.settings).set({ value: '', updatedAt: new Date() }).where(and(eq(s.settings.key, 'lgpd_dpo_email'), ilike(s.settings.value, '%@exemplo.gov.br')));
}

async function seedCategoriesAndServices() {
  if (await empty(s.unitCategories)) {
    const cats = [
      'Unidade Básica de Saúde (UBS)',
      'Estratégia Saúde da Família (ESF)',
      'Pronto atendimento / UPA 24h',
      'Atenção especializada',
      'Saúde mental (CAPS)',
      'Vigilância em Saúde',
      'Farmácia',
      'Outros serviços',
    ];
    await db.insert(s.unitCategories).values(cats.map((name, i) => ({ name, slug: slugify(name), sortOrder: i })));
  }

  if (await empty(s.services)) {
    const list: { name: string; kind: string; summary: string; icon: string }[] = [
      { name: 'Consulta na atenção básica', kind: 'servico', icon: 'stethoscope', summary: 'Atendimento médico e de enfermagem de rotina nas unidades de saúde do município.' },
      { name: 'Vacinação', kind: 'servico', icon: 'syringe', summary: 'Vacinas do Calendário Nacional de Vacinação e campanhas, gratuitas pelo SUS.' },
      { name: 'Pré-natal', kind: 'servico', icon: 'baby', summary: 'Acompanhamento da gestação, com consultas, exames e orientações.' },
      { name: 'Saúde bucal', kind: 'servico', icon: 'smile', summary: 'Atendimento odontológico básico nas UBS e especializado no CEO pelo SUS.' },
      { name: 'Farmácia e medicamentos', kind: 'servico', icon: 'pill', summary: 'Dispensação de medicamentos da rede municipal e de alto custo mediante prescrição.' },
      { name: 'Urgência e emergência', kind: 'servico', icon: 'ambulance', summary: 'Atendimento na UPA 24h Maranduba, PA Ipiranguinha 12h e Santa Casa. Em emergências, ligue para o SAMU 192.' },
      { name: 'Saúde mental', kind: 'servico', icon: 'brain', summary: 'Cuidado em saúde mental no CAPS I Irineia de Oliveira, CAPS-AD Paulo Romero e CAPS IJ.' },
      { name: 'Vigilância epidemiológica', kind: 'servico', icon: 'activity', summary: 'Monitoramento de doenças e agravos, boletins de arboviroses e ações de prevenção.' },
      { name: 'Vigilância sanitária', kind: 'servico', icon: 'clipboard-check', summary: 'Fiscalização, licenciamento e orientação sobre riscos sanitários.' },
      { name: 'Exames e diagnóstico', kind: 'servico', icon: 'microscope', summary: 'Exames laboratoriais e de imagem solicitados pela rede e regulados pelo Complexo Regulador.' },
      { name: 'Tratamento de hipertensão e diabetes', kind: 'tratamento', icon: 'heart-pulse', summary: 'Acompanhamento contínuo de pessoas com doenças crônicas na Atenção Primária.' },
      { name: 'Tratamento de tuberculose', kind: 'tratamento', icon: 'shield-plus', summary: 'Tratamento gratuito pelo SUS, com acompanhamento até a cura.' },
      { name: 'Tratamento de hanseníase', kind: 'tratamento', icon: 'shield-plus', summary: 'Diagnóstico e tratamento gratuitos pelo SUS.' },
      { name: 'Cuidado de IST, HIV/aids e hepatites virais', kind: 'tratamento', icon: 'shield-check', summary: 'Testagem rápida, prevenção e tratamento gratuitos no Ambulatório de Infectologia e nas UBS.' },
    ];
    await db.insert(s.services).values(list.map((x, i) => ({ ...x, slug: slugify(x.name), sortOrder: i })));
  }

  if (await empty(s.vaccines)) {
    const src = 'Calendário Nacional de Vacinação — Ministério da Saúde (Programa Nacional de Imunizações).';
    const v: [string, string][] = [
      ['BCG', 'Ao nascer'], ['Hepatite B', 'Ao nascer'], ['Pentavalente (DTP + Hib + Hepatite B)', '2, 4 e 6 meses'],
      ['Poliomielite inativada (VIP)', '2, 4 e 6 meses'], ['Pneumocócica conjugada', '2 e 4 meses, com reforço aos 12 meses'],
      ['Rotavírus humano', '2 e 4 meses'], ['Meningocócica C', '3 e 5 meses, com reforço aos 12 meses'],
      ['Febre amarela', '9 meses, com reforço aos 4 anos'], ['Tríplice viral (sarampo, caxumba e rubéola)', '12 meses'],
      ['Hepatite A', '15 meses'], ['Varicela', '15 meses e 4 anos'], ['HPV', '9 a 14 anos'],
    ];
    await db.insert(s.vaccines).values(v.map(([name, ageGroup], i) => ({ name, ageGroup, source: src, sortOrder: i })));
  }

  if (await empty(s.campaigns)) {
    const c: { t: string; sum: string; a: string; b: string; st: string; places?: string }[] = [
      { t: 'Janeiro Branco', sum: 'Mês de conscientização sobre a saúde mental e emocional.', a: '2026-01-01', b: '2026-01-31', st: 'encerrada', places: 'UBS da rede municipal, CAPS I Irineia de Oliveira, CAPS-AD Paulo Romero e CAPS IJ.' },
      { t: 'Agosto Dourado', sum: 'Mês de incentivo ao aleitamento materno.', a: '2026-08-01', b: '2026-08-31', st: 'encerrada', places: 'Todas as Unidades Básicas de Saúde (UBS) de Ubatuba.' },
      { t: 'Setembro Amarelo', sum: 'Mês de prevenção ao suicídio e valorização da vida.', a: '2026-09-01', b: '2026-09-30', st: 'encerrada', places: 'Rede de Atenção Psicossocial (CAPS I, CAPS-AD e CAPS IJ) e UBS.' },
      { t: 'Outubro Rosa', sum: 'Mês de conscientização sobre a prevenção e o diagnóstico precoce do câncer de mama.', a: '2026-10-01', b: '2026-10-31', st: 'encerrada', places: 'Todas as UBS da rede municipal e ação Sextou Mais Saúde.' },
      { t: 'Novembro Azul', sum: 'Mês de conscientização sobre a saúde do homem e o diagnóstico precoce do câncer de próstata.', a: '2026-11-01', b: '2026-11-30', st: 'encerrada', places: 'Todas as Unidades Básicas de Saúde (UBS) da rede municipal de Ubatuba.' },
      { t: 'Dezembro Vermelho', sum: 'Mês de mobilização na prevenção do HIV/aids e de outras infecções sexualmente transmissíveis.', a: '2026-12-01', b: '2026-12-31', st: 'ativa', places: 'Ambulatório de Infectologia (Av. Antônio da Silva Balio, 44 — Umuarama) e todas as UBS.' },
    ];
    await db.insert(s.campaigns).values(c.map((x) => ({ title: x.t, slug: slugify(x.t + '-2026'), summary: x.sum, startsOn: x.a, endsOn: x.b, status: x.st, places: x.places, published: true })));
  }
}

type OrgNodeDef = {
  name: string;
  kind: 'secretaria' | 'gabinete' | 'colegiado' | 'departamento' | 'setor';
  description: string;
  people?: { name: string; role: string; duties: string; phone?: string; email?: string }[];
  children?: OrgNodeDef[];
};

const OFFICIAL_ORG: OrgNodeDef = {
  name: 'Secretaria Municipal de Saúde',
  kind: 'secretaria',
  description: 'Órgão gestor do Sistema Único de Saúde (SUS) em Ubatuba (Lei Municipal nº 4.418/2021 e alterações). Sede: Av. Rio Grande do Sul, 710 — Centro.',
  people: [
    {
      name: 'Ailton Félix da Conceição',
      role: 'Secretário Municipal de Saúde',
      duties: 'Dirige, administra, controla e avalia as políticas e serviços de saúde do Município (Portaria nº 982, de 19/10/2026).',
      phone: '(12) 3834-2300',
      email: 'saude@ubatuba.sp.gov.br',
    },
    {
      name: 'Murilo Matheus Moreira Possa',
      role: 'Secretário Adjunto de Saúde',
      duties: 'Auxilia o Secretário na coordenação técnica e administrativa das diretorias e da rede municipal de saúde (Portaria nº 977, de 19/10/2026).',
      phone: '(12) 3834-2300',
      email: 'saude@ubatuba.sp.gov.br',
    },
  ],
  children: [
    {
      name: 'Gabinete do Secretário de Saúde',
      kind: 'gabinete',
      description: 'Apoio direto ao Secretário Municipal de Saúde, agenda institucional, despachos e articulação entre as diretorias.',
      people: [
        {
          name: 'Euclides Alberto dos Santos',
          role: 'Chefe de Gabinete do Secretário de Saúde',
          duties: 'Coordena o expediente do Gabinete da SMS e o apoio administrativo às diretorias (Portaria nº 714, de 25/06/2026).',
          phone: '(12) 3834-2300',
          email: 'saude@ubatuba.sp.gov.br',
        },
      ],
      children: [
        {
          name: 'Ouvidoria da Saúde',
          kind: 'setor',
          description: 'Canal institucional para elogios, sugestões, solicitações, reclamações e denúncias sobre os serviços do SUS. Tel.: (12) 3834-2321 · ouvidoria.saude@ubatuba.sp.gov.br.',
        },
      ],
    },
    {
      name: 'Conselho Municipal de Saúde (COMUS)',
      kind: 'colegiado',
      description: 'Instância colegiada e paritária de controle social do SUS (32 vagas entre titulares e suplentes: usuários, trabalhadores, gestores e prestadores). Eleição do biênio 2026/2028 em andamento.',
    },
    {
      name: 'Diretoria de Atenção Primária',
      kind: 'departamento',
      description: 'Porta de entrada do SUS no município: coordenação das Unidades Básicas de Saúde (UBS), Estratégia Saúde da Família (ESF), equipes e-Multi e Saúde Bucal.',
      people: [
        {
          name: 'Simone Soares',
          role: 'Diretora de Atenção Primária',
          duties: 'Coordena a rede de Atenção Primária à Saúde, as Unidades Básicas de Saúde (UBS) e as equipes de Saúde da Família (Portaria nº 790, de 27/07/2026).',
          phone: '(12) 3834-2300',
        },
        {
          name: 'Elder Luiz Silva Bezerra',
          role: 'Assessor do Diretor de Atenção Primária',
          duties: 'Assessoria técnica e operacional à Diretoria de Atenção Primária (Portaria nº 716, de 25/06/2026).',
          phone: '(12) 3834-2300',
        },
      ],
      children: [
        {
          name: 'Seção de Saúde da Família',
          kind: 'setor',
          description: 'Coordenação das equipes de Estratégia Saúde da Família (ESF), Agentes Comunitários de Saúde (ACS) e ações territoriais.',
          people: [
            {
              name: 'Vitor Novais Belo Vieira',
              role: 'Chefe da Seção de Saúde da Família',
              duties: 'Coordena as rotinas das equipes de Saúde da Família e o acompanhamento territorial nas UBS (Portaria nº 935, de 25/09/2026).',
            },
          ],
        },
        {
          name: 'Seção de Gestão de Unidade de Saúde',
          kind: 'setor',
          description: 'Apoio operacional e gestão administrativa das Unidades Básicas de Saúde do município.',
          people: [
            {
              name: 'Isabela Oliveira Moura da Mota',
              role: 'Chefe da Seção de Gestão de Unidade de Saúde',
              duties: 'Acompanha a operação e organização administrativa das unidades de saúde da rede municipal (Portaria nº 193, de 12/02/2026).',
            },
          ],
        },
        {
          name: 'Coordenação Médica',
          kind: 'setor',
          description: 'Articulação clínica, protocolos assistenciais e apoio médico da rede municipal.',
          people: [
            {
              name: 'Rogério Carvalho',
              role: 'Coordenador Médico',
              duties: 'Coordena as diretrizes clínicas e o acompanhamento médico na rede municipal (Decreto nº 9.213, de 16/10/2026).',
            },
          ],
        },
      ],
    },
    {
      name: 'Diretoria de Atenção Especializada',
      kind: 'departamento',
      description: 'Coordena a média e alta complexidade ambulatorial, urgência e emergência, regulação, reabilitação (UNIR), infectologia, saúde mental (CAPS) e assistência farmacêutica.',
      people: [
        {
          name: 'Arieli Oliveira Pereira',
          role: 'Diretora de Atenção Especializada',
          duties: 'Dirige os serviços de atenção especializada, regulação, reabilitação, saúde mental e assistência farmacêutica da SMS (Decreto nº 9.213, de 16/10/2026).',
          phone: '(12) 3834-2300',
        },
      ],
      children: [
        {
          name: 'Seção de Gestão de Urgência e Emergência',
          kind: 'setor',
          description: 'Gestão dos fluxos da UPA 24h Maranduba, PA Ipiranguinha 12h, Unidade Sentinela e integração com o SAMU 192 e Santa Casa.',
          people: [
            {
              name: 'Leandro Vieira Dias dos Santos',
              role: 'Chefe da Seção de Gestão de Urgência e Emergência',
              duties: 'Gerencia os serviços municipais de pronto atendimento e a articulação da rede de urgência e emergência (Portaria nº 807, de 03/08/2026).',
            },
          ],
        },
        {
          name: 'Complexo Regulador e Especialidades',
          kind: 'setor',
          description: 'Central de Regulação (CNES 7232608), Centro de Especialidades Médicas Dr. Affonso de Faria Fraga (CEM), CEO, UNIR, Ambulatório de Infectologia e EMAD/EMAP.',
        },
        {
          name: 'Rede de Atenção Psicossocial (CAPS)',
          kind: 'setor',
          description: 'Cuidado em saúde mental no CAPS I Irineia de Oliveira, CAPS-AD / CREAD Paulo Romero e CAPS Infantojuvenil (CAPS IJ).',
        },
        {
          name: 'Assistência Farmacêutica',
          kind: 'setor',
          description: 'Farmácia Central (tel. (12) 3834-1096), Farmácia de Alto Custo (tel. (12) 3834-1097) e dispensação nas unidades de saúde.',
        },
      ],
    },
    {
      name: 'Diretoria de Vigilância em Saúde',
      kind: 'departamento',
      description: 'Integra Vigilância Epidemiológica, Vigilância Sanitária, Vigilância Ambiental, Imunização e Controle de Endemias e Zoonoses (Decreto nº 9.057/2026).',
      people: [
        {
          name: 'Neilton Nogueira de Lima',
          role: 'Diretor de Vigilância em Saúde',
          duties: 'Dirige as ações de vigilância sanitária, epidemiológica, ambiental e controle de vetores (RE 440132 — Decretos nº 9.057/2026 e nº 9.213/2026).',
          phone: '(12) 3832-6810',
        },
      ],
      children: [
        {
          name: 'Vigilância Epidemiológica (VIEP)',
          kind: 'setor',
          description: 'Monitoramento de doenças e agravos de notificação compulsória, boletins de arboviroses e coordenação da imunização. Tel.: (12) 3834-1051.',
          people: [
            {
              name: 'Alyne Christina Bittencourt Ambrogi Coli',
              role: 'Coordenadora de Vigilância Epidemiológica',
              duties: 'Enfermeira (COREN/SP 158149). Coordena a vigilância epidemiológica, investigações e notificações no município (Decretos nº 9.057/2026 e nº 9.213/2026).',
              phone: '(12) 3834-1051',
            },
          ],
        },
        {
          name: 'Vigilância Sanitária',
          kind: 'setor',
          description: 'Fiscalização sanitária, licenciamento e análise físico-funcional de edificações (Decreto nº 9.057/2026). Autoridades sanitárias: Alessandra de Souza Guimarães Lobato (Enfermeira), Ana Carolina Alves Viana (Fiscal), Clovis Duarte de Araújo (Químico), Fernanda Akiko Orito (Fiscal), Fernando Antônio Almeida Veneziani (Cirurgião-Dentista), Irineu Carlos Vieira das Chagas (Fiscal), Joana Pedro Gonçalves (Médica Veterinária), Joyce Karoline Pereira Coimbra (Farmacêutica), Luan Henrique de Oliveira (Engenheiro Civil), Márcia Regina Rangel Araújo (Médica Veterinária) e Mônica Domaradzki Moreira (Fiscal).',
        },
        {
          name: 'Vigilância Ambiental',
          kind: 'setor',
          description: 'Monitoramento da qualidade da água e fatores ambientais de risco à saúde pública.',
          people: [
            {
              name: 'Wellington Aparecido Lira',
              role: 'Coordenador de Vigilância Ambiental',
              duties: 'Coordena as ações de vigilância ambiental em saúde no município (RE 913578 — Decreto nº 9.213, de 16/10/2026).',
              phone: '(12) 3832-6810',
            },
          ],
        },
        {
          name: 'Controle de Endemias e Zoonoses',
          kind: 'setor',
          description: 'Combate a arboviroses (dengue, chikungunya e zika), controle de vetores e monitoramento de zoonoses. Centro de Zoonoses: (12) 3832-5734.',
          people: [
            {
              name: 'Jorge Luiz da Silva Dantas',
              role: 'Coordenador de Controle de Endemias',
              duties: 'Coordena as equipes de agentes de combate a endemias e controle de vetores (RE 915570 — Decreto nº 9.213, de 16/10/2026).',
              phone: '(12) 3832-5734',
            },
          ],
        },
      ],
    },
    {
      name: 'Diretoria de Planejamento Estratégico',
      kind: 'departamento',
      description: 'Elaboração de planos municipais de saúde, relatórios quadrimestrais de prestação de contas (RDQA/RAG), inclusão digital e educação permanente.',
      people: [
        {
          name: 'Sílvia Maria Tenório da Silva',
          role: 'Diretora de Planejamento Estratégico',
          duties: 'Coordena o planejamento estratégico, os indicadores de saúde e a prestação de contas quadrimestral da SMS (Portaria nº 314/2026 e Decreto nº 9.213/2026).',
          phone: '(12) 3834-2300',
        },
      ],
      children: [
        {
          name: 'Núcleo de Educação Permanente (NEP)',
          kind: 'setor',
          description: 'Formação continuada, capacitações e integração ensino-serviço para os profissionais do SUS municipal.',
          people: [
            {
              name: 'Elisabete Cabral Matos',
              role: 'Responsável pelo Núcleo de Educação Permanente',
              duties: 'Coordena as ações de educação permanente em saúde da SMS (Decreto nº 9.213, de 16/10/2026).',
            },
          ],
        },
        {
          name: 'Seção de Planejamento e Inclusão Digital da Saúde',
          kind: 'setor',
          description: 'Informatização de fluxos, sistemas de informação do SUS e apoio ao planejamento digital da rede.',
          people: [
            {
              name: 'Ricardo José Ribeiro',
              role: 'Chefe da Seção de Planejamento e Inclusão Digital da Saúde',
              duties: 'Coordena iniciativas de tecnologia, informatização e sistemas de saúde na SMS (Portaria nº 297, de 27/02/2026).',
            },
          ],
        },
      ],
    },
    {
      name: 'Diretoria de Gestão e Orçamento',
      kind: 'departamento',
      description: 'Execução orçamentária e financeira do Fundo Municipal de Saúde, gestão de contratos, transporte sanitário e manutenção predial.',
      people: [
        {
          name: 'Fábio Rodrigues do Prado',
          role: 'Diretor de Gestão e Orçamento',
          duties: 'Dirige o planejamento orçamentário, financeiro e administrativo da Secretaria Municipal de Saúde (Portaria nº 715, de 25/06/2026).',
          phone: '(12) 3834-2300',
        },
        {
          name: 'Matheus Teodoro Gomes',
          role: 'Assessor do Diretor de Gestão e Orçamento',
          duties: 'Assessoria técnica e administrativa à Diretoria de Gestão e Orçamento (Portaria nº 440, de 16/04/2026).',
          phone: '(12) 3834-2300',
        },
      ],
      children: [
        {
          name: 'Seção de Gestão e Convênios',
          kind: 'setor',
          description: 'Acompanhamento de convênios, parcerias e termos de fomento da Secretaria Municipal de Saúde. Chefia atualmente sem titular designado (exoneração publicada na Portaria nº 987, de 20/10/2026).',
        },
        {
          name: 'Seção de Logística e Transportes — SUS',
          kind: 'setor',
          description: 'Gestão da frota de ambulâncias, vans, micro-ônibus e transporte sanitário para atendimentos dentro e fora do município.',
          people: [
            {
              name: 'Junior Borsois Torres de Castro',
              role: 'Chefe da Seção de Logística e Transportes — SUS',
              duties: 'Coordena a logística de transporte de pacientes e a frota vinculada à SMS (Portaria nº 778, de 21/07/2026).',
            },
          ],
        },
        {
          name: 'Seção de Manutenção e Zeladoria da SMS',
          kind: 'setor',
          description: 'Manutenção predial, infraestrutura e conservação das unidades de saúde da rede municipal.',
          people: [
            {
              name: 'Robson Barcelos',
              role: 'Chefe da Seção de Manutenção e Zeladoria da SMS',
              duties: 'Coordena serviços de manutenção, reparos e zeladoria das unidades da SMS (Portaria nº 042, de 30/01/2026).',
            },
          ],
        },
      ],
    },
    {
      name: 'Diretoria de Proteção e Bem-Estar Animal',
      kind: 'departamento',
      description: 'Políticas municipais de proteção e bem-estar animal, Centro de Referência Animal (CRA), castrações gratuitas e Castra Móvel.',
      people: [
        {
          name: 'Elisângela Mendes Leite',
          role: 'Diretora de Proteção e Bem-Estar Animal',
          duties: 'Coordena as ações de proteção animal, controle populacional e o Centro de Referência Animal (Portaria nº 6, de 06/01/2026).',
          phone: '(12) 3833-1085',
        },
      ],
      children: [
        {
          name: 'Centro de Referência Animal e Castra Móvel',
          kind: 'setor',
          description: 'Atendimento veterinário básico, programa de castração de cães e gatos e atendimento a denúncias de maus-tratos. Rua Madame Janina, 28 — Perequê-Açu · Tel.: (12) 3833-1085.',
        },
      ],
    },
  ],
};

async function seedOrgAndPeople() {
  // Substitui estrutura genérica antiga (se existir) pela estrutura oficial de Ubatuba
  const existing = await db.select().from(s.orgUnits);
  const hasLegacyGeneric = existing.some((o) => o.name === 'Departamento de Atenção Básica' || o.name === 'Departamento Administrativo e Financeiro');
  if (hasLegacyGeneric) {
    await db.delete(s.people);
    await db.delete(s.orgUnits);
  }

  const upsertNode = async (node: OrgNodeDef, parentId: number | null, sortOrder: number) => {
    const [ex] = await db.select().from(s.orgUnits).where(eq(s.orgUnits.name, node.name));
    let id: number;
    if (ex) {
      id = ex.id;
      await db.update(s.orgUnits).set({ parentId, kind: node.kind, description: node.description, sortOrder }).where(eq(s.orgUnits.id, id));
    } else {
      id = (await db.insert(s.orgUnits).values({ name: node.name, parentId, kind: node.kind, description: node.description, sortOrder }).returning({ id: s.orgUnits.id }))[0].id;
    }

    if (node.people) {
      for (const [pi, p] of node.people.entries()) {
        const [pex] = await db.select().from(s.people).where(and(eq(s.people.name, p.name), eq(s.people.orgUnitId, id)));
        const vals = {
          orgUnitId: id,
          name: p.name,
          role: p.role,
          duties: p.duties,
          email: p.email ?? null,
          phone: p.phone ?? null,
          sortOrder: pi,
          active: true,
        };
        if (pex) await db.update(s.people).set(vals).where(eq(s.people.id, pex.id));
        else await db.insert(s.people).values(vals);
      }
    }

    if (node.children) {
      for (const [ci, child] of node.children.entries()) {
        await upsertNode(child, id, ci);
      }
    }
  };

  await upsertNode(OFFICIAL_ORG, null, 0);
}

type UnitDef = {
  name: string;
  cat: string;
  neighborhood: string;
  address: string;
  cep?: string;
  phone?: string;
  email?: string;
  hours: string;
  manager?: string;
  description: string;
  services: string[];
};

async function seedUnits() {
  const cats = await db.select().from(s.unitCategories);
  const cat = (frag: string) => cats.find((c) => c.name.toLowerCase().includes(frag.toLowerCase()))?.id ?? null;
  const svc = await db.select().from(s.services);
  const sv = (...names: string[]) => svc.filter((x) => names.some((n) => x.name.toLowerCase().includes(n.toLowerCase()))).map((x) => x.id);

  const ubsHours = 'Segunda a sexta-feira, das 7h às 17h';
  const ubsSvc = ['consulta', 'vacina', 'pré-natal', 'hipertensão'];
  const ubsSvcBucal = [...ubsSvc, 'bucal'];
  const ubsSvcFarm = [...ubsSvc, 'farmácia'];

  const list: UnitDef[] = [
    // Atenção Primária — Unidades Básicas de Saúde (UBS)
    { name: 'UBS Almada', cat: 'UBS', neighborhood: 'Almada', address: 'Rua Praia da Almada, s/n — Almada', hours: ubsHours, description: 'Unidade Básica de Saúde da região norte de Ubatuba com atendimento de atenção primária pelo SUS.', services: ubsSvc },
    { name: 'UBS Araribá', cat: 'UBS', neighborhood: 'Araribá', address: 'Rua Estrada do Araribá, s/n — Araribá', phone: '(12) 3849-8579', hours: ubsHours, description: 'Unidade Básica de Saúde com atendimento de atenção primária na região do Araribá.', services: ubsSvc },
    { name: 'UBS Camburi', cat: 'UBS', neighborhood: 'Camburi', address: 'Rua Estrada Municipal, 1.100 — Camburi', hours: ubsHours, description: 'Unidade Básica de Saúde da região norte. Reforma e ampliação entregues em outubro de 2026, com novo consultório, sala de vacina, curativos e farmácia.', services: ubsSvcFarm },
    { name: 'UBS Cícero Gomes', cat: 'UBS', neighborhood: 'Silop', address: 'Rua Sebastião Benedito da Rocha, 199 — Silop', cep: '11690-600', phone: '(12) 3833-1406', hours: ubsHours, description: 'Unidade Básica de Saúde central (CNES 6825494; também referenciada no CNES na Rua Baptista de Oliveira, 199 — tel. (12) 3833-9863). Conta com Equipe de Saúde Bucal e abriga a Unidade Sentinela.', services: ubsSvcBucal },
    { name: 'UBS Corcovado', cat: 'UBS', neighborhood: 'Corcovado', address: 'Estrada Folha Seca, 187 — Associação de Bairro, Corcovado', phone: '(12) 3848-1637', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2070057) para atendimento de atenção primária na região do Corcovado e Folha Seca.', services: ubsSvc },
    { name: 'UBS Estufa I', cat: 'UBS', neighborhood: 'Estufa I', address: 'Rua Olaria, 276 — Estufa I', phone: '(12) 3833-4515', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 6825516) com atendimento de atenção primária no bairro Estufa I.', services: ubsSvc },
    { name: 'UBS Estufa II', cat: 'UBS', neighborhood: 'Estufa II', address: 'Rua Italgino Manoel Oliveira, 22 — Estufa II', phone: '(12) 3833-2550', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 6825532) com atendimento de atenção primária no bairro Estufa II.', services: ubsSvc },
    { name: 'UBS Estufa II-A', cat: 'UBS', neighborhood: 'Estufa II', address: 'Rua Bangu, 374 — Estufa II', phone: '(12) 3832-3691', hours: ubsHours, description: 'Unidade Básica de Saúde com atendimento de atenção primária na região da Estufa II.', services: ubsSvc },
    { name: 'UBS Fortaleza', cat: 'UBS', neighborhood: 'Fortaleza', address: 'Rua Hamilton Prado, 85 — Fortaleza', phone: '(12) 3848-1558', hours: ubsHours, description: 'Unidade Básica de Saúde com atendimento de atenção primária na região da Praia da Fortaleza.', services: ubsSvc },
    { name: 'UBS Horto', cat: 'UBS', neighborhood: 'Horto', address: 'Rodovia Oswaldo Cruz, 6702 — Horto', phone: '(12) 3836-4015', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2702819) para atendimento de atenção primária na região do Horto Florestal.', services: ubsSvc },
    { name: 'UBS Ipiranguinha', cat: 'UBS', neighborhood: 'Ipiranguinha', address: 'Rua da Assembleia, 114 — Ipiranguinha', phone: '(12) 3836-2652', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2702568) com equipe de Estratégia Saúde da Família no bairro Ipiranguinha.', services: ubsSvcFarm },
    { name: 'UBS Itaguá', cat: 'UBS', neighborhood: 'Itaguá', address: 'Rua Castro Alves, 905 — Itaguá', phone: '(12) 3833-8602', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2070065) com equipe de Estratégia Saúde da Família para os moradores do Itaguá.', services: ubsSvc },
    { name: 'UBS Itamambuca', cat: 'UBS', neighborhood: 'Itamambuca', address: 'Rua Quarenta, 20 — Itamambuca', phone: '(12) 3845-3140', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2069962) com atendimento de atenção primária na região de Itamambuca.', services: ubsSvc },
    { name: 'UBS Jardim Carolina', cat: 'UBS', neighborhood: 'Jardim Carolina', address: 'Rua das Violetas, 172 — Jardim Carolina', phone: '(12) 3833-8497', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 6825508) com atendimento de atenção primária no bairro Jardim Carolina.', services: ubsSvc },
    { name: 'UBS Lagoinha', cat: 'UBS', neighborhood: 'Lagoinha', address: 'Rua Colonial, 570 — Lagoinha', phone: '(12) 3833-3099', hours: ubsHours, description: 'Unidade Básica de Saúde com atendimento de atenção primária na região da Lagoinha.', services: ubsSvc },
    { name: 'UBS Marafunda', cat: 'UBS', neighborhood: 'Marafunda', address: 'Rua José de Oliveira, 15 — Marafunda', phone: '(12) 3832-6549', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2702584) com atendimento de atenção primária na região do Marafunda.', services: ubsSvc },
    { name: 'UBS Perequê-Açu (Benedito José de Amorim)', cat: 'UBS', neighborhood: 'Perequê-Açu', address: 'Avenida Padre Manoel da Nóbrega, 1218 — Perequê-Açu', phone: '(12) 3833-4152', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2069911) com atendimento de atenção primária no bairro Perequê-Açu.', services: ubsSvc },
    { name: 'UBS Perequê-Mirim', cat: 'UBS', neighborhood: 'Perequê-Mirim', address: 'Rua Benedito Henrique, s/n — Perequê-Mirim', phone: '(12) 3842-3500', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2070014) com atendimento de atenção primária no Perequê-Mirim.', services: ubsSvc },
    { name: 'UBS Picinguaba', cat: 'UBS', neighborhood: 'Picinguaba', address: 'Rua Estrada da Picinguaba, 08 — Picinguaba', phone: '(12) 3836-9103', hours: ubsHours, description: 'Unidade Básica de Saúde com atendimento de atenção primária na região de Picinguaba.', services: ubsSvc },
    { name: 'UBS Praia Dura', cat: 'UBS', neighborhood: 'Praia Dura', address: 'Estrada Yoshio Tozak, 599 — Praia Dura', phone: '(12) 3848-1561', hours: ubsHours, description: 'Unidade Básica de Saúde da região sul. Reforma e ampliação entregues em outubro de 2026, com consultórios, salas de vacina e curativo, acessibilidade e farmácia.', services: ubsSvcFarm },
    { name: 'UBS Puruba', cat: 'UBS', neighborhood: 'Puruba', address: 'Estrada Principal, s/nº — Puruba', phone: '(12) 5704-8740', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2070049) com atendimento de atenção primária na região do Puruba.', services: ubsSvc },
    { name: 'UBS Rio Escuro', cat: 'UBS', neighborhood: 'Rio Escuro', address: 'Rua Avestruz, 35 — Rio Escuro', phone: '(12) 3833-7117', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2070030) com atendimento de atenção primária e equipe de saúde bucal no Rio Escuro.', services: ubsSvcBucal },
    { name: 'UBS Saco da Ribeira', cat: 'UBS', neighborhood: 'Saco da Ribeira', address: 'Rua Plínio França, 263 — Saco da Ribeira', phone: '(12) 3842-3535', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2069970) no Saco da Ribeira. Reforma e revitalização entregues em outubro de 2026.', services: ubsSvc },
    { name: 'UBS Sertão da Quina e Maranduba', cat: 'UBS', neighborhood: 'Maranduba', address: 'Rua Antônio Cruz de Amorim, 999 — Maranduba', phone: '(12) 3849-5700', hours: ubsHours, description: 'Unidade Básica de Saúde que atende as regiões do Sertão da Quina e Maranduba (CNES 2069954 e 4050754).', services: ubsSvc },
    { name: 'UBS Sesmaria', cat: 'UBS', neighborhood: 'Sesmaria', address: 'Rua Mercury, 86 — Sesmaria', phone: '(12) 3832-6454', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 6825540) com equipe de Estratégia Saúde da Família no bairro Sesmaria.', services: ubsSvc },
    { name: 'UBS Sumaré', cat: 'UBS', neighborhood: 'Silop', address: 'Rua Baptista de Oliveira, 199 — Silop', cep: '11690-600', phone: '(12) 3833-9863', hours: 'Segunda a sexta-feira, das 8h às 17h', description: 'Unidade Básica de Saúde cadastrada no CNES (6825478), localizada no mesmo endereço da UBS Cícero Gomes.', services: ubsSvc },
    { name: 'UBS Tabatinga', cat: 'UBS', neighborhood: 'Tabatinga', address: 'Rodovia SP-55, km 81 — Tabatinga', phone: '(12) 3849-9117', hours: ubsHours, description: 'Unidade Básica de Saúde com atendimento de atenção primária no extremo sul de Ubatuba (Tabatinga).', services: ubsSvc },
    { name: 'UBS Taquaral', cat: 'UBS', neighborhood: 'Perequê-Açu', address: 'Avenida Padre Manoel da Nóbrega, 1218 — Perequê-Açu', phone: '(12) 3833-8601', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2070022) para atendimento de atenção primária da população do Taquaral.', services: ubsSvc },
    { name: 'UBS Ubatumirim', cat: 'UBS', neighborhood: 'Ubatumirim', address: 'Rua Estrada do Posto Grande, 3205 — Ubatumirim', phone: '(12) 3845-6001', hours: ubsHours, description: 'Unidade Básica de Saúde (CNES 2069997 — Sertão do Ubatumirim) com atendimento de atenção primária na região norte.', services: ubsSvc },

    // Urgência, Emergência e Hospitalar
    { name: 'UPA 24h Maranduba (Luiz Carlos Alves Pedroso)', cat: 'Pronto', neighborhood: 'Maranduba', address: 'Avenida do Engenho, 270 — Rio da Prata / Maranduba', cep: '11681-220', phone: '(12) 3849-5440', hours: 'Atendimento 24 horas, todos os dias', description: 'Unidade de Pronto Atendimento 24h da região sul (CNES 4985826). Atendimento de urgência e emergência, observação, exames básicos, tomografia 24h e atendimento odontológico diurno.', services: ['urgência', 'exames', 'bucal'] },
    { name: 'P.A. Ipiranguinha (12 horas)', cat: 'Pronto', neighborhood: 'Ipiranguinha', address: 'Rua da Assembleia, 114 — Ipiranguinha', phone: '(12) 3832-5110', hours: 'Todos os dias, das 7h às 19h', description: 'Pronto Atendimento 12 horas indicado para quadros agudos de menor gravidade que exigem avaliação imediata sem configurar emergência hospitalar.', services: ['urgência'] },
    { name: 'Unidade Sentinela (UBS Cícero Gomes)', cat: 'Pronto', neighborhood: 'Silop', address: 'Rua Sebastião Benedito da Rocha, 199 — Silop', cep: '11690-600', phone: '(12) 3833-1406', hours: 'Todos os dias (segunda a segunda, inclusive finais de semana e feriados), das 8h às 20h', description: 'Unidade exclusiva para pacientes com sintomas de doenças sazonais, como viroses, gripe, dengue e Covid-19.', services: ['urgência', 'consulta'] },
    { name: 'SAMU 192 — Ubatuba', cat: 'Pronto', neighborhood: 'Perequê-Mirim', address: 'Base Região Sul — Perequê-Mirim (cobertura em todo o município)', phone: '192', hours: 'Atendimento 24 horas, todos os dias', description: 'Serviço de Atendimento Móvel de Urgência (3 unidades básicas — CNES 7233159, 4777174 e 7232888; 1 unidade avançada USA 03 — CNES 7233043; e SIV 05 — CNES 7233140). Nova base na região sul entregue em outubro de 2026.', services: ['urgência'] },
    { name: 'Santa Casa de Ubatuba (Conveniada SUS)', cat: 'Pronto', neighborhood: 'Centro', address: 'Rua Conceição, 135 — Centro', phone: '(12) 3832-1600', hours: 'Atendimento 24 horas, todos os dias', manager: 'Tiago Roberto Polvo (Provedor) · Dr. Sérgio Vogel (Diretor Técnico)', description: 'Instituição filantrópica conveniada ao SUS (CNES 2702193), único hospital geral de Ubatuba. Referência 24 horas para emergências de maior complexidade, maternidade, cirurgias e internação.', services: ['urgência', 'exames'] },

    // Atenção Especializada, Regulação e Reabilitação
    { name: 'Centro de Especialidades Médicas Dr. Affonso de Faria Fraga (CEM)', cat: 'especializada', neighborhood: 'Centro', address: 'Avenida Rio Grande do Sul, 710 — Centro', phone: '(12) 3834-2317', hours: ubsHours, description: 'Consultas médicas especializadas (CNES 2073285) agendadas mediante encaminhamento da Atenção Primária pelo Complexo Regulador.', services: ['exames'] },
    { name: 'Centro de Especialidades Odontológicas (CEO)', cat: 'especializada', neighborhood: 'Centro', address: 'Avenida Rio Grande do Sul, 710 — Centro', phone: '(12) 3832-2320', hours: ubsHours, description: 'Atendimento odontológico especializado (CNES 6825222 — Centro Odontológico Municipal de Ubatuba) por encaminhamento das UBS.', services: ['bucal'] },
    { name: 'UNIR — Unidade de Reabilitação de Ubatuba', cat: 'especializada', neighborhood: 'Centro', address: 'Rua Coronel Domiciano, 535 — Centro', phone: '(12) 3832-4111', hours: ubsHours, description: 'Serviço municipal de reabilitação multiprofissional e fisioterapia (CNES 2702592).', services: ['exames'] },
    { name: 'Ambulatório de Infectologia', cat: 'especializada', neighborhood: 'Umuarama', address: 'Avenida Antônio da Silva Balio, 44 — Umuarama', phone: '(12) 3832-5353', hours: ubsHours, description: 'Atendimento especializado, testagem rápida, prevenção e acompanhamento de IST, HIV/aids, hepatites virais, tuberculose e hanseníase.', services: ['ist', 'tuberculose', 'hanseníase'] },
    { name: 'Central de Regulação / Complexo Regulador', cat: 'especializada', neighborhood: 'Centro', address: 'Avenida Rio Grande do Sul, 710 — Centro', phone: '(12) 3834-2300', email: 'saude@ubatuba.sp.gov.br', hours: 'Segunda a sexta-feira, das 8h às 12h e das 13h às 17h', description: 'Regulação de consultas especializadas, exames de média e alta complexidade e filas do SUS (CNES 7232608).', services: ['exames'] },
    { name: 'EMAD e EMAP — Atenção Domiciliar', cat: 'especializada', neighborhood: 'Centro', address: 'Avenida Rio Grande do Sul, 710 — Centro (sede administrativa SMS)', phone: '(12) 3834-2300', hours: 'Segunda a sexta-feira, das 8h às 17h', description: 'Equipe Multiprofissional de Atenção Domiciliar (EMAD — CNES 4841344) e Equipe Multiprofissional de Apoio (EMAP — CNES 8520518) para cuidados continuados em domicílio.', services: ['consulta'] },

    // Saúde Mental — CAPS
    { name: 'CAPS I Irineia de Oliveira', cat: 'CAPS', neighborhood: 'Estufa II', address: 'Rua dos Três Poderes, 51 — Estufa II (em frente ao Fórum)', cep: '11689-418', phone: '(12) 3832-7206', hours: 'Segunda a sexta-feira, das 8h às 17h', description: 'Centro de Atenção Psicossocial Adulto (CNES 2765594). Acolhimento, psiquiatria, psicologia, assistência social, enfermagem e oficinas terapêuticas.', services: ['saúde mental'] },
    { name: 'CAPS-AD / CREAD Paulo Romero', cat: 'CAPS', neighborhood: 'Estufa II', address: 'Rua dos Três Poderes, 121 — Estufa II (em frente ao Fórum)', phone: '(12) 3832-5431', hours: 'Segunda a sexta-feira, das 8h às 17h', description: 'Centro de Atenção Psicossocial Álcool e Drogas (porta aberta — não exige encaminhamento prévio). Atendimento multidisciplinar a adolescentes, adultos e familiares.', services: ['saúde mental'] },
    { name: 'CAPS IJ — Infantojuvenil', cat: 'CAPS', neighborhood: 'Centro', address: 'Rua Conceição, 146 — Centro', phone: '(12) 3832-6805', hours: ubsHours, description: 'Centro de Atenção Psicossocial Infantojuvenil voltado ao cuidado em saúde mental de crianças e adolescentes.', services: ['saúde mental'] },

    // Assistência Farmacêutica
    { name: 'Farmácia Central e Farmácia de Alto Custo', cat: 'Farmácia', neighborhood: 'Centro', address: 'Rua Dona Maria Alves, 882 — Centro (em frente ao Paço Municipal)', phone: '(12) 3834-1096', hours: ubsHours, description: 'Dispensação gratuita de mais de 200 medicamentos da rede municipal mediante receita do SUS e atendimento da Farmácia de Alto Custo (tel. (12) 3834-1097).', services: ['farmácia'] },

    // Vigilância em Saúde
    { name: 'Vigilância em Saúde (Diretoria / VISA)', cat: 'Vigilância', neighborhood: 'Centro', address: 'Rua Cunhambebe, 521 — Centro', phone: '(12) 3832-6810', hours: 'Segunda a sexta-feira, das 8h às 17h', manager: 'Neilton Nogueira de Lima', description: 'Diretoria de Vigilância em Saúde: coordena Vigilância Sanitária, Vigilância Epidemiológica, Vigilância Ambiental e ações de fiscalização.', services: ['vigilância sanitária', 'vigilância epidemiológica'] },
    { name: 'VIEP — Vigilância Epidemiológica', cat: 'Vigilância', neighborhood: 'Centro', address: 'Rua Dona Maria Alves, 865 — Centro', cep: '11690-156', phone: '(12) 3834-1051', hours: 'Segunda a sexta-feira, das 8h às 17h', manager: 'Alyne Christina Bittencourt Ambrogi Coli', description: 'Vigilância Epidemiológica municipal: monitoramento de doenças e agravos de notificação, investigação epidemiológica e coordenação da imunização.', services: ['vigilância epidemiológica', 'vacina'] },
    { name: 'Centro de Zoonoses', cat: 'Vigilância', neighborhood: 'Horto', address: 'Rua Pedro Lucindo, s/nº — Horto', phone: '(12) 3832-5734', hours: ubsHours, manager: 'Jorge Luiz da Silva Dantas', description: 'Controle de zoonoses, monitoramento de esporotricose e combate a vetores de arboviroses (dengue, chikungunya e zika).', services: ['vigilância epidemiológica'] },

    // Outros serviços
    { name: 'Secretaria Municipal de Saúde — Sede Administrativa', cat: 'Outros', neighborhood: 'Centro', address: 'Avenida Rio Grande do Sul, 710 — Centro', phone: '(12) 3834-2300', email: 'saude@ubatuba.sp.gov.br', hours: 'Segunda a sexta-feira, das 8h às 12h e das 13h às 17h', manager: 'Ailton Félix da Conceição', description: 'Sede administrativa da Secretaria Municipal de Saúde de Ubatuba (CNES 7235909) e atendimento da Ouvidoria da Saúde (tel. (12) 3834-2321).', services: [] },
    { name: 'Centro de Referência Animal (CRA)', cat: 'Outros', neighborhood: 'Perequê-Açu', address: 'Rua Madame Janina, 28 — Perequê-Açu', phone: '(12) 3833-1085', hours: 'Segunda a sexta-feira, das 8h às 17h', manager: 'Elisângela Mendes Leite', description: 'Proteção e bem-estar animal da SMS: consultas, programa de castrações gratuitas de cães e gatos, Castra Móvel e atendimento a denúncias de maus-tratos.', services: [] },
  ];

  for (const u of list) {
    const slug = slugify(u.name);
    const [ex] = await db.select().from(s.units).where(eq(s.units.slug, slug));
    const base = {
      name: u.name,
      slug,
      categoryId: cat(u.cat),
      neighborhood: u.neighborhood,
      address: u.address,
      cep: u.cep ?? null,
      phone: u.phone ?? null,
      email: u.email ?? null,
      hours: u.hours,
      manager: u.manager ?? null,
      description: u.description,
      lat: null,
      lng: null,
      coordsVerified: false,
      active: true,
    };
    let id: number;
    if (ex) {
      id = ex.id;
      await db.update(s.units).set({
        ...base,
        // Preserva coordenadas/foto já confirmadas manualmente no painel admin
        lat: ex.coordsVerified ? ex.lat : null,
        lng: ex.coordsVerified ? ex.lng : null,
        coordsVerified: ex.coordsVerified,
        photoId: ex.photoId,
        updatedAt: new Date(),
      }).where(eq(s.units.id, id));
    } else {
      id = (await db.insert(s.units).values(base).returning({ id: s.units.id }))[0].id;
    }

    const serviceIds = sv(...u.services);
    await db.delete(s.unitServices).where(eq(s.unitServices.unitId, id));
    if (serviceIds.length) {
      await db.insert(s.unitServices).values(serviceIds.map((serviceId) => ({ unitId: id, serviceId })));
    }
  }
}

async function seedContactsAndSocial() {
  const channels: { group: string; name: string; description?: string; phone?: string; email?: string; url?: string; hours?: string; sortOrder: number }[] = [
    { group: 'canal', name: 'SAMU — urgência e emergência', description: 'Serviço de Atendimento Móvel de Urgência, 24 horas.', phone: '192', hours: '24 horas, todos os dias', sortOrder: 0 },
    { group: 'canal', name: 'Disque Saúde — Ministério da Saúde', description: 'Informações e orientações oficiais sobre o SUS.', phone: '136', sortOrder: 1 },
    { group: 'canal', name: 'Ouvidoria da Saúde', description: 'Elogios, sugestões, solicitações, reclamações e denúncias sobre os serviços do SUS em Ubatuba. Av. Rio Grande do Sul, 710 — Centro.', phone: '(12) 3834-2321', email: 'ouvidoria.saude@ubatuba.sp.gov.br', hours: 'Seg. a sex., 8h às 12h e 13h às 17h', sortOrder: 2 },
    { group: 'canal', name: 'Ouvidoria Geral e e-SIC (LAI)', description: 'Canal geral da Prefeitura de Ubatuba e pedidos de acesso à informação pública (Rua Dona Maria Alves, 865 — Centro).', phone: '(12) 3834-1022', email: 'ouvidoria@ubatuba.sp.gov.br', url: 'https://www.ubatuba.sp.gov.br/contato', hours: 'Seg. a sex., 9h às 15h', sortOrder: 3 },
    { group: 'canal', name: 'Portal da Prefeitura de Ubatuba', description: 'Notícias, serviços públicos, Diário Oficial e Carta de Serviços.', phone: '(12) 3834-1000', url: 'https://www.ubatuba.sp.gov.br', hours: 'Paço Municipal: seg. a sex., 9h às 17h', sortOrder: 4 },
    { group: 'canal', name: 'Portal da Transparência de Ubatuba', description: 'Prestação de contas, receitas, despesas, contratos e licitações municipais.', url: 'https://www.ubatuba.sp.gov.br/portais-de-transparencia', sortOrder: 5 },
    { group: 'setor', name: 'Secretaria Municipal de Saúde (Sede)', description: 'Avenida Rio Grande do Sul, 710 — Centro.', phone: '(12) 3834-2300', email: 'saude@ubatuba.sp.gov.br', hours: 'Seg. a sex., 8h às 12h e 13h às 17h', sortOrder: 10 },
    { group: 'setor', name: 'Vigilância em Saúde (Diretoria / VISA)', description: 'Rua Cunhambebe, 521 — Centro.', phone: '(12) 3832-6810', hours: 'Seg. a sex., 8h às 17h', sortOrder: 11 },
    { group: 'setor', name: 'Vigilância Epidemiológica (VIEP)', description: 'Rua Dona Maria Alves, 865 — Centro.', phone: '(12) 3834-1051', hours: 'Seg. a sex., 8h às 17h', sortOrder: 12 },
    { group: 'setor', name: 'Farmácia Central', description: 'Rua Dona Maria Alves, 882 — Centro (em frente ao Paço Municipal).', phone: '(12) 3834-1096', hours: 'Seg. a sex., 7h às 17h', sortOrder: 13 },
    { group: 'setor', name: 'Farmácia de Alto Custo', description: 'Rua Dona Maria Alves, 882 — Centro (protocolo e retirada de medicamentos de alto custo).', phone: '(12) 3834-1097', hours: 'Seg. a sex., 7h às 17h', sortOrder: 14 },
    { group: 'setor', name: 'Centro de Zoonoses', description: 'Rua Pedro Lucindo, s/nº — Horto.', phone: '(12) 3832-5734', hours: 'Seg. a sex., 7h às 17h', sortOrder: 15 },
    { group: 'setor', name: 'Centro de Referência Animal (CRA)', description: 'Rua Madame Janina, 28 — Perequê-Açu.', phone: '(12) 3833-1085', hours: 'Seg. a sex., 8h às 17h', sortOrder: 16 },
  ];

  // Remove entrada antiga "Lei de Acesso à Informação (LAI)" sem dados se já houver o canal unificado
  await db.delete(s.contactChannels).where(and(eq(s.contactChannels.name, 'Lei de Acesso à Informação (LAI)'), eq(s.contactChannels.group, 'canal')));

  for (const ch of channels) {
    const [ex] = await db.select().from(s.contactChannels).where(and(eq(s.contactChannels.group, ch.group), eq(s.contactChannels.name, ch.name)));
    const vals = {
      group: ch.group,
      name: ch.name,
      description: ch.description ?? null,
      phone: ch.phone ?? null,
      email: ch.email ?? null,
      url: ch.url ?? null,
      hours: ch.hours ?? null,
      sortOrder: ch.sortOrder,
    };
    if (ex) await db.update(s.contactChannels).set(vals).where(eq(s.contactChannels.id, ex.id));
    else await db.insert(s.contactChannels).values(vals);
  }

  // Perfil oficial verificado da Prefeitura de Ubatuba no YouTube
  const ytUrl = 'https://www.youtube.com/@PrefeituradeUbatubaOficial';
  const [exYt] = await db.select().from(s.socialProfiles).where(eq(s.socialProfiles.url, ytUrl));
  if (!exYt) {
    await db.insert(s.socialProfiles).values({
      network: 'youtube',
      label: 'Prefeitura de Ubatuba (YouTube Oficial)',
      url: ytUrl,
      sortOrder: 0,
    });
  }
}

async function main() {
  await seedAdmin();
  await cleanupLegacyDemo();
  await seedSettings();
  await seedCategoriesAndServices();
  await seedOrgAndPeople();
  await seedUnits();
  await seedContactsAndSocial();
  console.log('Semente oficial da Secretaria Municipal de Saúde de Ubatuba concluída.');
}

main().then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
