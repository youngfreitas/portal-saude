import { imageSrc } from './media';

const POST_COVERS: Record<string, string> = {
  'ubs-pa-upa-sentinela-e-santa-casa-saiba-onde-procurar-atendimento-em-ubatuba': '/assets/covers/news-onde-procurar.webp',
  'prefeitura-entrega-reformas-das-ubss-camburi-praia-dura-e-saco-da-ribeira-e-nova-base-do-samu': '/assets/covers/news-reformas-ubs.webp',
  'saude-apresenta-balanco-do-2-quadrimestre-de-2026-com-mais-de-685-mil-atendimentos': '/assets/covers/news-balanco-saude.webp',
  'plano-municipal-de-contingencia-reforca-combate-a-dengue-e-outras-arboviroses': '/assets/covers/news-combate-dengue.webp',
};

const CAMPAIGN_COVERS: Record<string, string> = {
  'janeiro-branco-2026': '/assets/covers/camp-janeiro-branco.webp',
  'agosto-dourado-2026': '/assets/covers/camp-agosto-dourado.webp',
  'setembro-amarelo-2026': '/assets/covers/camp-setembro-amarelo.webp',
  'outubro-rosa-2026': '/assets/covers/camp-outubro-rosa.webp',
  'novembro-azul-2026': '/assets/covers/camp-novembro-azul.webp',
  'dezembro-vermelho-2026': '/assets/covers/camp-dezembro-vermelho.webp',
  'vacinacao-contra-a-gripe-2026': '/assets/covers/camp-gripe.webp',
};

export function postCoverSrc(
  post: { coverId?: number | null; slug: string; category?: string | null },
  width: 480 | 960 | 1600 = 960,
): string {
  const uploaded = imageSrc(post.coverId, width);
  if (uploaded) return uploaded;
  if (POST_COVERS[post.slug]) return POST_COVERS[post.slug];
  const cat = (post.category ?? '').toLowerCase();
  if (cat.includes('vigil')) return '/assets/covers/news-combate-dengue.webp';
  if (cat.includes('atenção') || cat.includes('atencao')) return '/assets/covers/news-reformas-ubs.webp';
  if (cat.includes('comunicado')) return '/assets/covers/news-onde-procurar.webp';
  return '/assets/covers/news-balanco-saude.webp';
}

export function campaignCoverSrc(
  c: { coverId?: number | null; slug: string; isVaccination?: boolean | null },
  width: 480 | 960 | 1600 = 960,
): string {
  const uploaded = imageSrc(c.coverId, width);
  if (uploaded) return uploaded;
  if (CAMPAIGN_COVERS[c.slug]) return CAMPAIGN_COVERS[c.slug];
  const s = c.slug.toLowerCase();
  if (c.isVaccination || s.includes('vacin') || s.includes('gripe') || s.includes('influenza')) return '/assets/covers/camp-gripe.webp';
  if (s.includes('branco')) return '/assets/covers/camp-janeiro-branco.webp';
  if (s.includes('dourado')) return '/assets/covers/camp-agosto-dourado.webp';
  if (s.includes('amarelo')) return '/assets/covers/camp-setembro-amarelo.webp';
  if (s.includes('rosa')) return '/assets/covers/camp-outubro-rosa.webp';
  if (s.includes('azul')) return '/assets/covers/camp-novembro-azul.webp';
  if (s.includes('vermelho')) return '/assets/covers/camp-dezembro-vermelho.webp';
  return '/assets/covers/news-onde-procurar.webp';
}
