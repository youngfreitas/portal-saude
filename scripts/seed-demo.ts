// Importa imagens locais (demo-images/) e publica notícias/orientações oficiais reais da
// Secretaria Municipal de Saúde de Ubatuba (2025–2026). Rode após `npm run db:seed`: npm run db:seed:demo
// Idempotente: não cria dados fictícios e mantém `demo_mode` desativado.
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import * as s from '../src/db/schema';
import { slugify } from '../src/lib/slug';

const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://portal:portal@localhost:5432/portal' });
const db = drizzle(pool, { schema: s });
const IMG_DIR = path.resolve('demo-images');
const STORAGE = path.resolve(process.env.STORAGE_DIR ?? './storage');
const WIDTHS = [480, 960, 1600];

/** Importa demo-images/<nome>.(jpg|jpeg|png|webp) para a mídia do portal. Sem arquivo → null (o site usa o brasão). */
async function img(name: string, alt: string): Promise<number | null> {
  const file = ['jpg', 'jpeg', 'png', 'webp'].map((e) => path.join(IMG_DIR, `${name}.${e}`)).find(existsSync);
  if (!file) return null;
  const [dup] = await db.select().from(s.media).where(eq(s.media.originalName, `portal:${name}`));
  if (dup) return dup.id;
  const [legacy] = await db.select().from(s.media).where(eq(s.media.originalName, `demo:${name}`));
  if (legacy) {
    await db.update(s.media).set({ originalName: `portal:${name}`, alt }).where(eq(s.media.id, legacy.id));
    return legacy.id;
  }
  const buf = await sharp(file).rotate().toBuffer();
  const meta = await sharp(buf).metadata();
  const id = randomUUID();
  for (const w of WIDTHS) {
    const out = await sharp(buf).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    await mkdir(path.join(STORAGE, 'images'), { recursive: true });
    await writeFile(path.join(STORAGE, 'images', `${id}-${w}.webp`), out);
  }
  const [row] = await db.insert(s.media).values({
    kind: 'image',
    originalName: `portal:${name}`,
    storageKey: `images/${id}`,
    mime: 'image/webp',
    size: buf.length,
    width: meta.width ?? null,
    height: meta.height ?? null,
    alt,
  }).returning({ id: s.media.id });
  return row.id;
}

async function setSetting(key: string, value: string) {
  await db.insert(s.settings).values({ key, value }).onConflictDoUpdate({
    target: s.settings.key,
    set: { value, updatedAt: new Date() },
  });
}

async function cleanupOldDemoPosts() {
  const legacySlugs = [
    slugify('Vacinação contra a gripe segue até o fim do mês em todas as UBS'),
    slugify('Mutirão contra a dengue percorre bairros da região central'),
    slugify('UBS Centro amplia atendimento às quintas-feiras'),
    slugify('Novembro Azul: unidades oferecem orientação sobre a saúde do homem'),
    slugify('Comunicado: atendimento no feriado de 20 de novembro'),
  ];
  await db.delete(s.posts).where(inArray(s.posts.slug, legacySlugs));
}

async function attachHeroAndUnitPhotos() {
  await setSetting('demo_mode', '');
  // Limpa hero_image_id legado para usar a foto estática oficial da praia de Ubatuba (/assets/hero-praia-ubatuba.webp)
  const legacyHero = await db.select({ id: s.media.id }).from(s.media).where(inArray(s.media.originalName, ['demo:hero', 'portal:hero']));
  if (legacyHero.length) {
    await setSetting('hero_image_id', '');
  }

  const unitImages: [string, string, string][] = [
    ['ubs-cicero-gomes', 'unidade-ubs-centro', 'Fachada ilustrativa da UBS Cícero Gomes'],
    ['ubs-itagua', 'unidade-esf-itagua', 'Fachada ilustrativa da UBS Itaguá'],
    ['upa-24h-maranduba-luiz-carlos-alves-pedroso', 'unidade-upa', 'Fachada ilustrativa da UPA 24h Maranduba'],
    ['caps-i-irineia-de-oliveira', 'unidade-caps', 'Fachada ilustrativa do CAPS I Irineia de Oliveira'],
    ['farmacia-central-e-farmacia-de-alto-custo', 'unidade-farmacia', 'Fachada ilustrativa da Farmácia Central de Ubatuba'],
  ];
  for (const [slug, file, alt] of unitImages) {
    const [ex] = await db.select().from(s.units).where(eq(s.units.slug, slug));
    if (!ex || ex.photoId) continue;
    const photoId = await img(file, alt);
    if (photoId) await db.update(s.units).set({ photoId }).where(eq(s.units.id, ex.id));
  }
}

async function officialPosts() {
  const items = [
    {
      t: 'UBS, PA, UPA, Sentinela e Santa Casa: saiba onde procurar atendimento em Ubatuba',
      sub: 'Guia oficial da Secretaria Municipal de Saúde orienta a população sobre qual unidade procurar em cada situação.',
      cat: 'Comunicado',
      img: 'noticia-ubs',
      date: '2025-12-16T12:00:00Z',
      feat: 2,
      notice: true,
      links: [{ label: 'Publicação oficial no Portal da Prefeitura', url: 'https://www.ubatuba.sp.gov.br/noticias/legado/diferencasaude' }],
      body: '<p>A Secretaria Municipal de Saúde orienta os moradores sobre o local adequado para cada necessidade de atendimento pelo SUS em Ubatuba:</p><ul><li><strong>Unidades Básicas de Saúde (UBS):</strong> porta de entrada para consultas de rotina, vacinação, pré-natal, curativos e acompanhamento de hipertensão e diabetes (segunda a sexta, das 7h às 17h).</li><li><strong>Unidade Sentinela (UBS Cícero Gomes):</strong> atendimento exclusivo para sintomas gripais, viroses, dengue e Covid-19, todos os dias da semana, das 8h às 20h.</li><li><strong>P.A. Ipiranguinha:</strong> pronto atendimento 12 horas para quadros agudos de menor gravidade (todos os dias, das 7h às 19h, na Rua da Assembleia, 114).</li><li><strong>UPA 24h Maranduba:</strong> atendimento de urgência 24 horas na região sul (Av. do Engenho, 270), com exames básicos, observação e tomografia 24h.</li><li><strong>Santa Casa de Ubatuba:</strong> referência hospitalar 24 horas para emergências graves, maternidade e internações (Rua Conceição, 135 — Centro). Em risco de vida, ligue para o SAMU <strong>192</strong>.</li></ul>',
    },
    {
      t: 'Prefeitura entrega reformas das UBSs Camburi, Praia Dura e Saco da Ribeira e nova base do SAMU',
      sub: 'Pacote de entregas de outubro de 2026 amplia consultórios, salas de vacina, acessibilidade e farmácias nos bairros.',
      cat: 'Atenção Básica',
      img: 'noticia-vacinacao',
      date: '2026-10-27T17:00:00Z',
      feat: 1,
      notice: false,
      links: [
        { label: 'Entrega dos três equipamentos na região sul', url: 'https://www.ubatuba.sp.gov.br/noticias/legado/inauguracoessaude27102026' },
        { label: 'Entrega da reforma da UBS Camburi', url: 'https://www.ubatuba.sp.gov.br/noticias/legado/ubscamburi23102026' },
      ],
      body: '<p>Em outubro de 2026, a Prefeitura de Ubatuba concluiu a reforma e ampliação das Unidades Básicas de Saúde de <strong>Camburi</strong> (Estrada Municipal, 1.100), <strong>Praia Dura</strong> (Estrada Yoshio Tozak, 599) e <strong>Saco da Ribeira</strong> (Rua Plínio França, 263), além da entrega da nova base do <strong>SAMU</strong> na região sul.</p><p>As obras incluíram renovação de consultórios, salas de vacina e curativos, banheiros com acessibilidade e novas áreas de farmácia para dispensação de medicamentos à população.</p>',
    },
    {
      t: 'Saúde apresenta balanço do 2º quadrimestre de 2026 com mais de 685 mil atendimentos',
      sub: 'Investimentos na pasta somam R$ 194,3 milhões empenhados entre janeiro e agosto (47,47% da receita própria).',
      cat: 'Notícia',
      img: 'noticia-novembro-azul',
      date: '2026-10-02T14:00:00Z',
      feat: 0,
      notice: false,
      links: [{ label: 'Balanço completo no Portal da Prefeitura', url: 'https://www.ubatuba.sp.gov.br/noticias/legado/audpublsaudeset26' }],
      body: '<p>Em audiência pública realizada na Câmara Municipal, a Secretaria Municipal de Saúde apresentou o relatório do 2º quadrimestre de 2026: foram registrados <strong>685.850 procedimentos e atendimentos</strong> na Atenção Primária (incluindo 162.683 visitas domiciliares), mais de 205 mil procedimentos laboratoriais e 32.515 doses de vacinas aplicadas.</p><p>No período, também foi mantido o programa <strong>Sextou Mais Saúde</strong>, com horário estendido até as 21h nas últimas sextas-feiras do mês para consultas, prevenção e imunização.</p>',
    },
    {
      t: 'Plano Municipal de Contingência reforça combate à dengue e outras arboviroses',
      sub: 'Decreto nº 9.213/2026 organiza as Salas de Situação e Comando da Vigilância em Saúde e Controle de Endemias.',
      cat: 'Vigilância',
      img: 'noticia-dengue',
      date: '2026-10-16T15:00:00Z',
      feat: 0,
      notice: false,
      links: [{ label: 'Boletins de Arboviroses — Vigilância em Saúde', url: 'https://www.ubatuba.sp.gov.br/vigilancia-em-saude' }],
      body: '<p>A Prefeitura de Ubatuba publicou o <strong>Decreto nº 9.213/2026</strong>, instituindo o Plano Municipal de Contingência para Enfrentamento das Arboviroses (dengue, chikungunya, zika e febre do Oropouche), integrando as equipes de Vigilância Epidemiológica, Vigilância Ambiental, Controle de Endemias, Atenção Básica e Santa Casa.</p><p>Os boletins epidemiológicos semanais são publicados pela Diretoria de Vigilância em Saúde. Em caso de sintomas de dengue ou viroses, procure a UBS do seu bairro ou a Unidade Sentinela (UBS Cícero Gomes).</p>',
    },
  ];

  for (const p of items) {
    const slug = slugify(p.t);
    const coverId = p.img ? await img(p.img, p.t) : null;
    const [ex] = await db.select().from(s.posts).where(eq(s.posts.slug, slug));
    const vals = {
      title: p.t,
      subtitle: p.sub,
      slug,
      body: p.body,
      category: p.cat,
      authorName: 'Secretaria Municipal de Saúde',
      sector: 'Secretaria Municipal de Saúde de Ubatuba',
      status: 'publicado',
      publishAt: new Date(p.date),
      featured: p.feat,
      isNotice: p.notice,
      links: p.links,
    };
    if (ex) await db.update(s.posts).set({ ...vals, coverId: coverId ?? ex.coverId }).where(eq(s.posts.id, ex.id));
    else await db.insert(s.posts).values({ ...vals, coverId });
  }
}

async function officialCampaignDetails() {
  const info: Record<string, { img: string | null; status: string; objectives: string; audience: string; guidance: string; places: string }> = {
    'outubro-rosa-2026': {
      img: 'campanha-outubro-rosa',
      status: 'encerrada',
      objectives: 'Ampliar o acesso à mamografia, à coleta de preventivo e às consultas de rotina para diagnóstico precoce do câncer de mama.',
      audience: 'Mulheres conforme faixa etária e orientação clínica das equipes da Atenção Primária.',
      guidance: 'Procure a UBS do seu bairro ou acompanhe a programação mensal do Sextou Mais Saúde.',
      places: 'Todas as Unidades Básicas de Saúde (UBS) da rede municipal de Ubatuba.',
    },
    'novembro-azul-2026': {
      img: 'campanha-novembro-azul',
      status: 'encerrada',
      objectives: 'Conscientizar sobre a saúde integral do homem e a prevenção e diagnóstico precoce do câncer de próstata.',
      audience: 'Homens a partir dos 50 anos (ou 45 anos com histórico familiar).',
      guidance: 'Converse com a equipe da UBS mais próxima para avaliação e solicitação de exames.',
      places: 'Todas as Unidades Básicas de Saúde (UBS) de Ubatuba.',
    },
    'dezembro-vermelho-2026': {
      img: 'campanha-dezembro-vermelho',
      status: 'ativa',
      objectives: 'Ampliar a testagem rápida, a prevenção combinada e o acompanhamento de pessoas vivendo com HIV/aids e outras IST.',
      audience: 'População em geral, com atendimento gratuito e sigiloso pelo SUS.',
      guidance: 'Testes rápidos e preservativos são gratuitos no Ambulatório de Infectologia e nas UBS.',
      places: 'Ambulatório de Infectologia (Av. Antônio da Silva Balio, 44 — Umuarama) e todas as UBS.',
    },
  };
  for (const [slug, c] of Object.entries(info)) {
    const [ex] = await db.select().from(s.campaigns).where(eq(s.campaigns.slug, slug));
    if (!ex) continue;
    const coverId = c.img ? await img(c.img, `Arte da campanha ${ex.title}`) : null;
    await db.update(s.campaigns).set({
      status: c.status,
      objectives: c.objectives,
      audience: c.audience,
      guidance: c.guidance,
      places: c.places,
      coverId: coverId ?? ex.coverId,
      published: true,
    }).where(eq(s.campaigns.id, ex.id));
  }

  const vacSlug = 'vacinacao-contra-a-gripe-2026';
  const [exVac] = await db.select().from(s.campaigns).where(eq(s.campaigns.slug, vacSlug));
  const vacCoverId = await img('campanha-gripe', 'Campanha de vacinação contra a influenza em Ubatuba');
  const vacVals = {
    title: 'Vacinação contra a Influenza (Gripe) 2026',
    slug: vacSlug,
    summary: 'Vacinação gratuita pelo SUS nas salas de vacina das Unidades Básicas de Saúde de Ubatuba.',
    objectives: 'Proteger a população contra a influenza e reduzir internações e complicações respiratórias.',
    audience: 'Grupos prioritários e público definido pelo Ministério da Saúde e pela Vigilância Epidemiológica.',
    startsOn: '2026-04-01',
    endsOn: '2026-12-31',
    guidance: 'Leve documento oficial com foto, cartão do SUS ou CPF e a caderneta de vacinação.',
    places: 'Salas de vacina das Unidades Básicas de Saúde (UBS), de segunda a sexta-feira.',
    status: 'ativa',
    isVaccination: true,
    published: true,
  };
  if (exVac) await db.update(s.campaigns).set({ ...vacVals, coverId: vacCoverId ?? exVac.coverId }).where(eq(s.campaigns.id, exVac.id));
  else await db.insert(s.campaigns).values({ ...vacVals, coverId: vacCoverId });
}

async function main() {
  await cleanupOldDemoPosts();
  await attachHeroAndUnitPhotos();
  await officialPosts();
  await officialCampaignDetails();
  const found = await db.select({ n: s.media.originalName }).from(s.media).where(inArray(s.media.kind, ['image']));
  console.log(`Conteúdo editorial e imagens oficiais prontos. Imagens importadas: ${found.filter((f) => f.n.startsWith('portal:')).length}.`);
}

main().then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
