import { Suspense } from 'react';
import { desc, asc } from 'drizzle-orm';
import { db } from '@/db';
import { socialProfiles } from '@/db/schema';
import { getSettings } from '@/lib/settings';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { CookieManager } from '@/components/consent/CookieManager';
import { SplashScreen } from '@/components/site/SplashScreen';
import { NavigationProgress } from '@/components/site/NavigationProgress';
import { BackToTop } from '@/components/site/BackToTop';
import { FloatingContact } from '@/components/site/FloatingContact';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [s, socials] = await Promise.all([getSettings(), db.select().from(socialProfiles).orderBy(asc(socialProfiles.sortOrder), desc(socialProfiles.id))]);
  return (
    <>
      <SplashScreen />
      <Suspense fallback={null}><NavigationProgress /></Suspense>
      <a href="#conteudo" className="su-skip">Ir para o conteúdo</a>
      {s.demo_mode === '1' && <div className="su-demo" role="note"><span>Ambiente de demonstração</span> · os dados exibidos são fictícios e servem apenas para apresentação.</div>}
      <Header prefeituraUrl={s.prefeitura_url} ombudsmanUrl={s.ombudsman_url} />
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <Footer s={s} socials={socials} />
      <FloatingContact phone={s.main_phone} ombudsmanUrl={s.ombudsman_url} />
      <BackToTop />
      <CookieManager />
    </>
  );
}
