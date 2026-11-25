import { similaridadeEntreCursos } from './semelhantes.service';

describe('FE-19 · similaridade entre cursos (modo demonstração)', () => {
  const excel = {
    titulo: 'Excel Avançado para Análises',
    categoria: 'Dados',
    descricao: 'Tabelas dinâmicas e painéis.',
  };

  it('curso idêntico tem 100% de semelhança', () => {
    expect(similaridadeEntreCursos(excel, { ...excel })).toBe(100);
  });

  it('cursos de assuntos diferentes ficam abaixo do limite de alerta', () => {
    const outro = { titulo: 'LGPD no Atendimento', categoria: 'Compliance', descricao: 'Proteção de dados.' };
    expect(similaridadeEntreCursos(excel, outro)).toBeLessThan(30);
  });

  it('mesma categoria aumenta a semelhança', () => {
    const mesma = { titulo: 'Power BI na prática', categoria: 'Dados', descricao: 'Relatórios.' };
    const outra = { ...mesma, categoria: 'Gestão' };
    expect(similaridadeEntreCursos(excel, mesma)).toBeGreaterThan(similaridadeEntreCursos(excel, outra));
  });
});
