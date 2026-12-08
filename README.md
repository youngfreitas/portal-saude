# Portal da Secretaria Municipal de Saúde de Ubatuba

Portal público + painel administrativo (CMS) em **Next.js 15 (App Router) + React 19 + TypeScript**, banco **PostgreSQL** (Drizzle ORM) e identidade visual do **Saúde Ubatuba Design System**.

## Rodando localmente

```bash
cp .env.example .env            # ajuste DATABASE_URL e SEED_ADMIN_*
npm install                     # copia os ícones Lucide para public/icons
npm run db:migrate              # aplica drizzle/*.sql
npm run db:seed                 # estrutura inicial + primeiro administrador
npm run dev                     # ou: npm run build && npm start
```

Painel: `/admin` (login com `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`; troque a senha em *Usuários*).

## Conteúdo oficial x pendente

Os dados pré-carregados por `npm run db:seed` são **dados oficiais reais** da Secretaria Municipal de Saúde de Ubatuba (49 unidades/serviços, endereços, telefones, horários, CNES, organograma, chefias e canais oficiais de contato, levantados no Portal da Prefeitura, Diário Oficial de 2026 e CNES/DataSUS). Campos ainda sem confirmação oficial (como gerentes individuais de UBS, encarregado LGPD ou coordenadas de mapa não verificadas) permanecem vazios e aparecem no portal como **“Informação pendente de confirmação oficial”**. O mapa só exibe unidades cuja coordenada foi marcada como *verificada* no painel.

## Imagens e notícias oficiais
`npm run db:seed:demo` importa as imagens locais de `demo-images/` (veja [`docs/PROMPTS-IMAGENS.md`](docs/PROMPTS-IMAGENS.md)) e publica notícias e orientações oficiais de 2025–2026 da Secretaria Municipal de Saúde de Ubatuba, sem criar dados fictícios e com `demo_mode` desativado.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm test` | testes unitários (Vitest) |
| `npx playwright test` | fluxos e acessibilidade (axe) — requer `npm run build && npm start`; use `E2E_CHROMIUM=/caminho/do/chromium` se necessário |
| `npm run db:generate` | gera nova migração a partir de `src/db/schema.ts` |

## Variáveis de ambiente
Veja `.env.example` (banco, `SITE_URL`, admin inicial, armazenamento, SMTP opcional, Turnstile opcional, webhook de erros opcional).

## Mais
- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) · [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) · [`docs/LGPD.md`](docs/LGPD.md)

## Rodar no GitHub (Codespaces), sem instalar nada
1. No repositório: **Code → Codespaces → Create codespace on `claude/happy-babbage-iwmdzy`**.
2. Aguarde: o ambiente instala dependências, sobe o PostgreSQL, aplica migrações e a semente, e inicia `npm run dev`.
3. Abra a porta **3000** (aba *Ports*). Painel em `/admin` — login `admin@example.com` / `Troque-esta-senha-123` (**troque a senha em Usuários**; valores definidos em `.devcontainer/devcontainer.json`).
