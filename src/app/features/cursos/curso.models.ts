// =====================================================================
// FE-7 · Curso completo — modelos de dados
// =====================================================================

import { CursoApi } from '../catalogo/catalogo.models';
import { StatusCurso } from '../home/home.models';

export type TipoAula = 'VIDEO' | 'TEXTO';
export type TipoMaterial = 'PDF' | 'PLANILHA' | 'APRESENTACAO' | 'LINK';

export interface Aula {
  id: string;
  titulo: string;
  tipo: TipoAula;
  /** Link do vídeo; só faz sentido quando tipo = 'VIDEO'. */
  videoUrl: string | null;
  duracaoMin: number | null;
  modulo?: string;
  resumo?: string;
  conteudos?: { resumo?: string; titulo?: string }[];
}

export interface Material {
  id: string;
  nome: string;
  tipo: TipoMaterial;
  url: string;
  /** null = material do curso todo, não de uma aula específica. */
  aulaId: string | null;
}

/**
 * Curso como esperamos receber em GET /cursos/:id.
 * TODO(BACK): hoje o Curso.java só tem `aulas` como lista de textos e não tem
 * `materiais`, `status` nem `iniciado`. O service aceita os dois formatos para
 * a tela já funcionar com o que existe.
 */
export interface CursoDetalheApi extends Omit<CursoApi, 'aulas'> {
  aulas?: (string | Partial<Aula>)[] | null;
  materiais?: Partial<Material>[] | null;
  status?: StatusCurso | null;
  instrutor?: string | null;
  iniciado?: boolean | null;
}

/** Curso já "limpo", pronto para a tela usar sem ficar checando null. */
export interface CursoDetalhe {
  id: string;
  titulo: string;
  descricao: string;
  categoria: string;
  autorId: string;
  instrutor: string | null;
  avaliacaoMedia: number | null;
  status: StatusCurso;
  aulas: Aula[];
  materiais: Material[];
  /** O aluno logado já iniciou este curso? */
  iniciado: boolean;
}

/** O que o instrutor preenche na tela de criação/edição (FE-8). */
export interface CursoEdicao {
  titulo: string;
  descricao: string;
  categoria: string;
  aulas: Aula[];
  materiais: Material[];
}
