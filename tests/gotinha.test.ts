import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOTINHA_AVATAR, GOTINHA_FLOWS, matchGotinhaMessage } from '../src/lib/gotinha-flows';

describe('Mascote Gotinha — integridade dos fluxos e assets', () => {
  it('todos os avatares de poses existem em public/assets/gotinha/', () => {
    for (const [pose, relPath] of Object.entries(GOTINHA_AVATAR)) {
      const fullPath = path.join(process.cwd(), 'public', relPath.replace(/^\//, ''));
      expect(fs.existsSync(fullPath), `SVG ausente para pose "${pose}": ${fullPath}`).toBe(true);
    }
  });

  it('todas as opções de nextFlow apontam para fluxos existentes e poses válidas', () => {
    for (const [flowId, reply] of Object.entries(GOTINHA_FLOWS)) {
      expect(reply.id).toBe(flowId);
      expect(GOTINHA_AVATAR[reply.pose]).toBeTruthy();
      for (const opt of reply.options ?? []) {
        expect(
          GOTINHA_FLOWS[opt.nextFlow],
          `Fluxo "${flowId}" aponta para nextFlow inexistente "${opt.nextFlow}"`,
        ).toBeDefined();
      }
    }
  });
});

describe('Mascote Gotinha — motor determinístico sem IA', () => {
  it('saudações e vazio retornam o menu inicial', () => {
    expect(matchGotinhaMessage('').id).toBe('inicio');
    expect(matchGotinhaMessage('Oi').id).toBe('inicio');
    expect(matchGotinhaMessage('Bom dia!').id).toBe('inicio');
    expect(matchGotinhaMessage('menu').id).toBe('inicio');
  });

  it('emergências priorizam o fluxo SAMU 192', () => {
    const r1 = matchGotinhaMessage('Acho que estou tendo infarto e dor no peito');
    expect(r1.id).toBe('emergencia-samu');
    expect(r1.pose).toBe('care');
    expect(r1.actions?.some((a) => a.href === 'tel:192')).toBe(true);

    expect(matchGotinhaMessage('preciso do SAMU 192').id).toBe('emergencia-samu');
    expect(matchGotinhaMessage('falta de ar forte').id).toBe('emergencia-samu');
  });

  it('roteia dúvidas pré-cadastradas para os fluxos corretos', () => {
    expect(matchGotinhaMessage('vacina gripe').id).toBe('vacinacao');
    expect(matchGotinhaMessage('farmácia de alto custo').id).toBe('farmacia');
    expect(matchGotinhaMessage('onde fica a farmácia?').id).toBe('farmacia');
    expect(matchGotinhaMessage('onde fica a UPA?').id).toBe('onde-urgencia');
    expect(matchGotinhaMessage('preciso de atendimento no CAPS').id).toBe('saude-mental');
    expect(matchGotinhaMessage('como agendar castração no CRA?').id).toBe('dengue-zoonoses');
    expect(matchGotinhaMessage('quero ver o portal da transparência e organograma').id).toBe('gestao-transparencia');
    expect(matchGotinhaMessage('como funciona a fila de cardiologia no CEM?').id).toBe('consultas-fila');
    expect(matchGotinhaMessage('qual o telefone da ouvidoria?').id).toBe('ouvidoria-contato');
    expect(matchGotinhaMessage('onde fica a UBS Maranduba?').id).toBe('unidades-mapa');
  });

  it('encaminha dúvidas fora do escopo ou clínicas para contato direto com a Secretaria', () => {
    const cases = [
      'qual remédio devo tomar para dor no joelho?',
      'meu exame já ficou pronto?',
      'qual a previsão do tempo em Saturno?',
      'o que é crase na língua portuguesa?',
      'como substituir a placa do carro?',
    ];

    for (const q of cases) {
      const reply = matchGotinhaMessage(q);
      expect(reply.id, `Esperava fora-escopo para "${q}"`).toBe('fora-escopo');
      expect(reply.pose).toBe('help');
      expect(reply.actions?.some((a) => a.href === '/contatos')).toBe(true);
      expect(reply.actions?.some((a) => a.href === 'tel:+551238342300')).toBe(true);
      expect(reply.actions?.some((a) => a.href === 'tel:+551238342321')).toBe(true);
    }
  });
});
