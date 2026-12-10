import type { Metadata } from 'next';
import { count, eq } from 'drizzle-orm';
import { db } from '@/db';
import { units } from '@/db/schema';
import { PageHead } from '@/components/ds';
import { TransparencyPortal } from '@/components/site/TransparencyPortal';

export const metadata: Metadata = {
  title: 'Transparência da Saúde',
  description:
    'Painel de Transparência da Secretaria Municipal de Saúde de Ubatuba: atendimentos da Atenção Primária, Especialidades, Regulação e Filas, Estoque de Medicamentos e Execução Orçamentária no padrão TCE-SP e ATRICON/PNTP.',
};

export default async function Page() {
  const [{ nUnits }] = await db.select({ nUnits: count() }).from(units).where(eq(units.active, true));
  return (
    <>
      <PageHead
        title="Transparência da Saúde"
        trail={[{ label: 'Início', href: '/' }, { label: 'Transparência da Saúde' }]}
        lead="Acompanhe atendimentos da Atenção Primária, Especialidades, fila única de Regulação, estoque da Farmácia Municipal, Urgência, Vigilância e execução orçamentária em dados abertos (padrão TCE-SP e ATRICON/PNTP)."
      />
      <div className="su-container" style={{ paddingTop: 'var(--space-8)' }}>
        <TransparencyPortal activeUnitsCount={nUnits} />
      </div>
    </>
  );
}
