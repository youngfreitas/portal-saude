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
