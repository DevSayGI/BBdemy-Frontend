// =====================================================================
// FE-6 · Pesquisa e filtros — lógica
// =====================================================================
// Tudo aqui é função pura (sem Angular, sem HTTP): recebe a lista de
// cursos + os filtros escolhidos e devolve a lista filtrada. Isso deixa
// a regra fácil de entender e de testar (ver catalogo-filtros.spec.ts).
//
// !! ASSUMIDO: o back-end só tem GET /cursos (lista tudo). Não existe
// TODO(BACK): o back-end só tem GET /cursos (lista tudo). Não existe
// busca/filtro no servidor, então filtramos no navegador. Quando o back
// ganhar query params (ex: /cursos?categoria=X), só o service muda.

import { CursoCatalogo } from '../catalogo.models';

export type Ordenacao = 'padrao' | 'titulo' | 'avaliacao';

export interface FiltrosCatalogo {
  /** Texto digitado na busca. Vazio = sem busca. */
  busca: string;
  /** Categoria escolhida. Vazio = todas. */
  categoria: string;
  /** Nota mínima (0 = qualquer nota). */
  avaliacaoMinima: number;
  ordenacao: Ordenacao;
}

export const FILTROS_PADRAO: FiltrosCatalogo = {
  busca: '',
  categoria: '',
  avaliacaoMinima: 0,
  ordenacao: 'padrao',
};

export const OPCOES_AVALIACAO: { valor: number; rotulo: string }[] = [
  { valor: 0, rotulo: 'Qualquer nota' },
  { valor: 3, rotulo: '3 ★ ou mais' },
  { valor: 4, rotulo: '4 ★ ou mais' },
  { valor: 4.5, rotulo: '4,5 ★ ou mais' },
];

export const OPCOES_ORDENACAO: { valor: Ordenacao; rotulo: string }[] = [
  { valor: 'padrao', rotulo: 'Ordem original' },
  { valor: 'titulo', rotulo: 'Título (A–Z)' },
  { valor: 'avaliacao', rotulo: 'Melhor avaliados' },
];

/** minúsculas + sem acentos: assim "gestao" encontra "Gestão". */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Categorias distintas existentes na lista, em ordem alfabética. */
export function extrairCategorias(cursos: CursoCatalogo[]): string[] {
  return Array.from(new Set(cursos.map((c) => c.categoria))).sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  );
}

/** true se o usuário mexeu em algum filtro (usado p/ mostrar "Limpar"). */
export function temFiltroAtivo(f: FiltrosCatalogo): boolean {
  return (
    normalizarTexto(f.busca) !== '' ||
    f.categoria !== '' ||
    f.avaliacaoMinima > 0 ||
    f.ordenacao !== 'padrao'
  );
}

export function filtrarCursos(cursos: CursoCatalogo[], f: FiltrosCatalogo): CursoCatalogo[] {
  // !! ASSUMIDO: a busca separa o texto em palavras e o curso precisa
  // Regra da busca: separa o texto em palavras e o curso precisa
  // conter TODAS elas (em título, descrição ou categoria). Ex.: "python
  // automacao" acha "Python para Automação".
  const termos = normalizarTexto(f.busca).split(/\s+/).filter(Boolean);

  const filtrados = cursos.filter((curso) => {
    if (f.categoria !== '' && curso.categoria !== f.categoria) return false;

    // Curso sem nota nunca passa quando há nota mínima.
    if (f.avaliacaoMinima > 0 && (curso.avaliacaoMedia ?? 0) < f.avaliacaoMinima) return false;

    if (termos.length > 0) {
      const texto = normalizarTexto(`${curso.titulo} ${curso.descricao} ${curso.categoria}`);
      if (!termos.every((t) => texto.includes(t))) return false;
    }
    return true;
  });

  // `filter` já devolveu um array novo, então ordenar aqui não mexe na lista original.
  switch (f.ordenacao) {
    case 'titulo':
      return filtrados.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
    case 'avaliacao':
      // Sem nota vai para o fim.
      return filtrados.sort((a, b) => (b.avaliacaoMedia ?? -1) - (a.avaliacaoMedia ?? -1));
    default:
      return filtrados; // mantém a ordem que veio da API
  }
}

// ---------------------------------------------------------------------
// Filtros <-> URL (query params). Permite recarregar a página ou mandar
// o link e continuar com a mesma busca. Ex.: /aluno/catalogo?q=python&categoria=Tecnologia
// ---------------------------------------------------------------------

const NOTAS_VALIDAS = OPCOES_AVALIACAO.map((o) => o.valor);
const ORDENS_VALIDAS = OPCOES_ORDENACAO.map((o) => o.valor);

/** Valor `null` faz o Angular REMOVER o parâmetro da URL (filtro no padrão). */
export function filtrosParaQueryParams(f: FiltrosCatalogo): Record<string, string | null> {
  return {
    q: f.busca.trim() || null,
    categoria: f.categoria || null,
    nota: f.avaliacaoMinima > 0 ? String(f.avaliacaoMinima) : null,
    ordem: f.ordenacao !== 'padrao' ? f.ordenacao : null,
  };
}

/** Lê a URL com cuidado: valor inválido digitado na mão vira o padrão. */
export function queryParamsParaFiltros(get: (chave: string) => string | null): FiltrosCatalogo {
  const nota = Number(get('nota'));
  const ordem = get('ordem') as Ordenacao | null;
  return {
    busca: get('q') ?? '',
    categoria: get('categoria') ?? '',
    avaliacaoMinima: NOTAS_VALIDAS.includes(nota) ? nota : 0,
    ordenacao: ordem && ORDENS_VALIDAS.includes(ordem) ? ordem : 'padrao',
  };
}
