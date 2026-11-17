export interface ProgressoCurso {
  cursoId: string;
  percentual: number;
  aulasConcluidas: string[];
  totalAulas: number;
  aulasRestantes: number;
  moduloAtual: string | null;
  proximaAulaId: string | null;
  proximaAulaTitulo: string | null;
  ultimaAulaId: string | null;
  atualizadoEm: string;
}
export interface CursoAprendizado {
  id: string;
  titulo: string;
  categoria: string;
  progresso: ProgressoCurso;
}
export interface Recomendacao {
  id: string;
  titulo: string;
  categoria: string;
  motivo: string;
}
