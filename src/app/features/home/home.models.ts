export interface CursoEmAndamento {
  id: string;
  titulo: string;
  categoria: string;
  progresso: number; // 0–100
  avaliacaoMedia?: number;
  totalAvaliacoes?: number;
}

export type StatusCurso = 'RASCUNHO' | 'EM_REVISAO' | 'PUBLICADO' | 'REJEITADO';

export interface CursoDoProfessor {
  id: string;
  titulo: string;
  status: StatusCurso;
  alunosInscritos: number;
  avaliacaoMedia: number | null;
}

export interface CursoPendente {
  id: string;
  titulo: string;
  instrutor: string;
  matriculaInstrutor: string;
  unidade: string;
  dataSubmissao: string; // ISO
}

export interface ResumoAdmin {
  cursosAtivos: number;
  usuariosAtivos: number;
  cursosPendentes: number;
}
