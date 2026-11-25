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
  /** "IA" = personalizada; "FALLBACK" = cursos populares (sem histórico ou IA fora do ar). FE-18. */
  origem?: 'IA' | 'FALLBACK';
  /** Feedback do próprio usuário (FE-17): true = foi útil, false = não ajudou, null = ainda não avaliou. */
  util?: boolean | null;
}
