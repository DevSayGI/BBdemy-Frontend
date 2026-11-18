import { paraCursoDetalhe } from './curso-data.service';

describe('paraCursoDetalhe (FE-7)', () => {
  it('aceita o formato atual do back-end, com aulas só como texto', () => {
    const curso = paraCursoDetalhe({ id: '1', titulo: 'Curso', aulas: ['Introdução'] });
    expect(curso.aulas).toEqual([
      {
        id: '1-a1',
        titulo: 'Introdução',
        tipo: 'TEXTO',
        videoUrl: null,
        duracaoMin: null,
        modulo: 'Conteúdo do curso',
        resumo: '',
      },
    ]);
    expect(curso.materiais).toEqual([]);
    expect(curso.status).toBe('PUBLICADO');
    expect(curso.iniciado).toBe(false);
  });

  it('aceita aulas completas e deduz vídeo pelo link', () => {
    const curso = paraCursoDetalhe({
      id: '1',
      aulas: [{ id: 'a', titulo: 'Vídeo', videoUrl: 'https://example.com/v', duracaoMin: 5 }],
    });
    expect(curso.aulas[0].tipo).toBe('VIDEO');
    expect(curso.aulas[0].id).toBe('a');
  });

  it('trata id em {$oid} e campos nulos com textos de reserva', () => {
    const curso = paraCursoDetalhe({
      id: { $oid: 'abc' },
      titulo: null,
      categoria: '  ',
      aulas: null,
      avaliacaoMedia: null,
    });
    expect(curso.id).toBe('abc');
    expect(curso.titulo).toBe('Curso sem título');
    expect(curso.categoria).toBe('Sem categoria');
    expect(curso.aulas).toEqual([]);
    expect(curso.avaliacaoMedia).toBeNull();
  });
});
