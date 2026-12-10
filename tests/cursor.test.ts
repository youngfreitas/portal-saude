import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const CURSOR_DIR = path.join(ROOT, 'public', 'assets', 'cursor');
const CURSOR_FILES = [
  'syringe-default.svg',
  'syringe-pointer.svg',
  'syringe-inject.svg',
] as const;

describe('Cursor de vacina — integridade dos SVGs', () => {
  it('todos os 3 arquivos SVG existem em public/assets/cursor/ com dimensões explícitas 32×32', () => {
    const contents = new Map<string, string>();

    for (const file of CURSOR_FILES) {
      const fullPath = path.join(CURSOR_DIR, file);
      expect(fs.existsSync(fullPath), `SVG ausente: ${fullPath}`).toBe(true);

      const svg = fs.readFileSync(fullPath, 'utf8');
      expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(svg).toContain('width="32"');
      expect(svg).toContain('height="32"');
      expect(svg).toContain('viewBox="0 0 32 32"');
      expect(svg).toContain('#ffffff');
      contents.set(file, svg.trim());
    }

    expect(new Set(contents.values()).size).toBe(CURSOR_FILES.length);
  });
});

describe('Cursor de vacina — regras CSS e integração no portal público', () => {
  const cursorCssPath = path.join(ROOT, 'src', 'styles', 'cursor.css');
  const rootLayoutPath = path.join(ROOT, 'src', 'app', 'layout.tsx');
  const publicLayoutPath = path.join(ROOT, 'src', 'app', '(public)', 'layout.tsx');
  const consentGatePath = path.join(ROOT, 'src', 'components', 'consent', 'ConsentGate.tsx');

  it('src/styles/cursor.css existe e limita o cursor personalizado a desktop público', () => {
    expect(fs.existsSync(cursorCssPath), 'src/styles/cursor.css ausente').toBe(true);
    const css = fs.readFileSync(cursorCssPath, 'utf8');

    // Desktop-only media query
    expect(css).toContain('@media (hover: hover) and (pointer: fine)');

    // Referencia os 3 SVGs locais com hotspot 2 2 e fallback nativo
    expect(css).toContain("url('/assets/cursor/syringe-default.svg') 2 2, auto");
    expect(css).toContain("url('/assets/cursor/syringe-pointer.svg') 2 2, pointer");
    expect(css).toContain("url('/assets/cursor/syringe-inject.svg') 2 2, pointer");

    // Escopo isolado ao portal público (não afeta /admin)
    expect(css).toContain('html:has(main[data-site="public"])');

    // Estado de clique/injeção :active
    expect(css).toContain(':active');
    expect(css).toContain('var(--su-cursor-inject)');

    // Preserva cursores funcionais nativos (inclusive durante :active)
    expect(css).toMatch(/textarea[\s\S]*cursor:\s*text/);
    expect(css).toMatch(/\.umap-stage[\s\S]*cursor:\s*grab/);
    expect(css).toMatch(/\.umap-stage\.is-panning[\s\S]*cursor:\s*grabbing/);
    expect(css).toMatch(/:disabled[\s\S]*:active[\s\S]*cursor:\s*not-allowed/);
  });

  it('src/app/layout.tsx importa @/styles/cursor.css por último', () => {
    const layout = fs.readFileSync(rootLayoutPath, 'utf8');
    const adminIdx = layout.indexOf("import '@/styles/admin.css'");
    const cursorIdx = layout.indexOf("import '@/styles/cursor.css'");
    expect(adminIdx).toBeGreaterThan(-1);
    expect(cursorIdx).toBeGreaterThan(adminIdx);
  });

  it('src/app/(public)/layout.tsx marca o main com data-site="public"', () => {
    const publicLayout = fs.readFileSync(publicLayoutPath, 'utf8');
    expect(publicLayout).toContain('id="conteudo"');
    expect(publicLayout).toContain('data-site="public"');
  });

  it('ConsentGate não fixa cursor: pointer inline e não sobrescreve className customizado como su-btn', () => {
    const consentGate = fs.readFileSync(consentGatePath, 'utf8');
    expect(consentGate).not.toContain("cursor: 'pointer'");
    expect(consentGate).toContain("className={className || 'su-cookie-prefs'}");
  });
});
