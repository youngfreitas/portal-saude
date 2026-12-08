import type { Metadata } from 'next';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { unitCategories, units } from '@/db/schema';
import { Alert, Icon, PageHead } from '@/components/ds';
import { UnitsMap, type MapUnit } from '@/components/site/UnitsMap';

export const metadata: Metadata = {
  title: 'Mapa das Unidades de Saúde',
  description: 'Explore no mapa interativo de bairros de Ubatuba todas as unidades de saúde da rede municipal.',
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [rows, cats] = await Promise.all([
    db
      .select({ u: units, cat: unitCategories.name })
      .from(units)
      .leftJoin(unitCategories, eq(unitCategories.id, units.categoryId))
      .where(eq(units.active, true))
      .orderBy(asc(units.name)),
    db.select({ id: unitCategories.id, name: unitCategories.name }).from(unitCategories).orderBy(asc(unitCategories.sortOrder)),
  ]);

  const all: MapUnit[] = rows.map(({ u, cat }) => ({
    id: u.id,
    slug: u.slug,
    name: u.name,
    address: u.address,
    category: cat,
    categoryId: u.categoryId,
    neighborhood: u.neighborhood,
    phone: u.phone,
    hours: u.hours,
  }));

  return (
    <>
      <PageHead
        title="Mapa das unidades"
        trail={[{ label: 'Início', href: '/' }, { label: 'Unidades de Saúde', href: '/unidades' }, { label: 'Mapa' }]}
        lead="Explore todas as unidades de saúde distribuídas pelos bairros de Ubatuba. Filtre por categoria ou região, clique nos agrupamentos para aproximar e consulte endereço, telefone e horários."
      />
      <div className="su-container" style={{ paddingTop: 'var(--space-8)' }}>
        {all.length ? (
          <UnitsMap all={all} categories={cats} initialSlug={sp.unidade} />
        ) : (
          <Alert tone="info" icon={<Icon name="info" />} title="Nenhuma unidade cadastrada">
            Consulte a <a href="/unidades">lista de unidades</a> para endereços e horários.
          </Alert>
        )}
      </div>
    </>
  );
}
