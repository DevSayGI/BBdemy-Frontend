import { CursoCatalogo } from '../catalogo.models';
import { paraCursoCatalogo } from '../catalogo-data.service';
import {
  FILTROS_PADRAO,
  extrairCategorias,
  filtrarCursos,
  filtrosParaQueryParams,
  queryParamsParaFiltros,
  temFiltroAtivo,
} from './catalogo-filtros';

const curso = (p: Partial<CursoCatalogo>): CursoCatalogo => ({
  id: 'x',
  titulo: 'Curso',
  descricao: '',
  categoria: 'Geral',
  totalAulas: 1,
  avaliacaoMedia: null,
  ...p,
});

const CURSOS: CursoCatalogo[] = [
  curso({ id: '1', titulo: 'Python para Automação', categoria: 'Tecnologia', avaliacaoMedia: 4.5 }),
  curso({ id: '2', titulo: 'Gestão Ágil de Projetos', categoria: 'Gestão', avaliacaoMedia: 4.0 }),
  curso({ id: '3', titulo: 'Excel Avançado', categoria: 'Dados', avaliacaoMedia: 3.2 }),
  curso({ id: '4', titulo: 'Sistema de Crédito', categoria: 'Negócios', avaliacaoMedia: null }),
];
const ids = (l: CursoCatalogo[]) => l.map((c) => c.id);

describe('filtrarCursos (FE-6)', () => {
  it('sem filtros devolve tudo na ordem original', () => {
    expect(ids(filtrarCursos(CURSOS, FILTROS_PADRAO))).toEqual(['1', '2', '3', '4']);
  });

  it('busca ignora acentos e maiúsculas', () => {
    expect(ids(filtrarCursos(CURSOS, { ...FILTROS_PADRAO, busca: 'GESTAO agil' }))).toEqual(['2']);
    expect(ids(filtrarCursos(CURSOS, { ...FILTROS_PADRAO, busca: 'automacao' }))).toEqual(['1']);
  });

  it('busca exige todas as palavras', () => {
    expect(filtrarCursos(CURSOS, { ...FILTROS_PADRAO, busca: 'python gestao' })).toEqual([]);
  });

  it('busca também olha descrição e categoria', () => {
    const lista = [curso({ id: 'a', titulo: 'X', descricao: 'aprenda scrum', categoria: 'Gestão' })];
    expect(filtrarCursos(lista, { ...FILTROS_PADRAO, busca: 'scrum' }).length).toBe(1);
    expect(filtrarCursos(lista, { ...FILTROS_PADRAO, busca: 'gestao' }).length).toBe(1);
  });

  it('filtra por categoria exata', () => {
    expect(ids(filtrarCursos(CURSOS, { ...FILTROS_PADRAO, categoria: 'Dados' }))).toEqual(['3']);
  });

  it('nota mínima exclui curso sem avaliação', () => {
    expect(ids(filtrarCursos(CURSOS, { ...FILTROS_PADRAO, avaliacaoMinima: 4 }))).toEqual(['1', '2']);
  });

  it('combina filtros (E lógico)', () => {
    const f = { ...FILTROS_PADRAO, busca: 'a', categoria: 'Gestão', avaliacaoMinima: 4 };
    expect(ids(filtrarCursos(CURSOS, f))).toEqual(['2']);
  });

  it('ordena por título e por avaliação (sem nota por último) sem alterar a lista original', () => {
    expect(ids(filtrarCursos(CURSOS, { ...FILTROS_PADRAO, ordenacao: 'titulo' }))).toEqual(['3', '2', '1', '4']);
    expect(ids(filtrarCursos(CURSOS, { ...FILTROS_PADRAO, ordenacao: 'avaliacao' }))).toEqual(['1', '2', '3', '4']);
    expect(ids(CURSOS)).toEqual(['1', '2', '3', '4']);
  });
});

describe('utilitários de filtro', () => {
  it('extrairCategorias devolve únicas e ordenadas', () => {
    expect(extrairCategorias([...CURSOS, curso({ categoria: 'Dados' })])).toEqual(['Dados', 'Gestão', 'Negócios', 'Tecnologia']);
  });

  it('temFiltroAtivo', () => {
    expect(temFiltroAtivo(FILTROS_PADRAO)).toBe(false);
    expect(temFiltroAtivo({ ...FILTROS_PADRAO, busca: '  ' })).toBe(false);
    expect(temFiltroAtivo({ ...FILTROS_PADRAO, categoria: 'Dados' })).toBe(true);
  });

  it('ida e volta com a URL', () => {
    const f = { busca: 'python', categoria: 'Tecnologia', avaliacaoMinima: 4, ordenacao: 'titulo' as const };
    const params = filtrosParaQueryParams(f);
    expect(queryParamsParaFiltros((k) => params[k] ?? null)).toEqual(f);
  });

  it('filtros no padrão somem da URL e valores inválidos viram padrão', () => {
    expect(filtrosParaQueryParams(FILTROS_PADRAO)).toEqual({ q: null, categoria: null, nota: null, ordem: null });
    const lido = queryParamsParaFiltros((k) => ({ nota: '9', ordem: 'hack' })[k as 'nota'] ?? null);
    expect(lido).toEqual(FILTROS_PADRAO);
  });
});

describe('paraCursoCatalogo (FE-5)', () => {
  it('trata campos nulos vindos do back', () => {
    expect(paraCursoCatalogo({ id: 'a', titulo: null, aulas: null, avaliacaoMedia: null, categoria: null })).toEqual({
      id: 'a',
      titulo: 'Curso sem título',
      descricao: '',
      categoria: 'Sem categoria',
      totalAulas: 0,
      avaliacaoMedia: null,
    });
  });

  it('aceita id como {$oid} e conta as aulas', () => {
    const c = paraCursoCatalogo({ id: { $oid: 'abc' }, titulo: 'T', aulas: ['1', '2'], avaliacaoMedia: 4.2 });
    expect(c.id).toBe('abc');
    expect(c.totalAulas).toBe(2);
    expect(c.avaliacaoMedia).toBe(4.2);
  });
});
