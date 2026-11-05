// Modelos de dados das telas de gestão de cursos.
import { StatusCurso } from '../home/home.models';

export type { StatusCurso };

/** O que aconteceu com o curso ao longo do tempo (linha do tempo do instrutor). */
export interface EventoHistorico {
  tipo: 'CRIADO' | 'ENVIADO' | 'APROVADO' | 'REJEITADO';
  /** Data e hora no formato ISO. */
  em: string;
  /** Nome de quem fez a ação. */
  por: string;
  /** Motivo, usado quando o curso é rejeitado. */
  motivo?: string;
}

export interface CursoGestao {
  id: string;
  titulo: string;
  descricao: string;
  categoria: string;
  /** Id do usuário que criou o curso (null nos exemplos). */
  autorId: string | null;
  aulas: string[];
  /** Nomes dos arquivos de apoio. */
  materiais: string[];
  status: StatusCurso;
  instrutor: string;
  matriculaInstrutor: string;
  unidade: string;
  /** Data do último envio para a curadoria (ISO), ou null se nunca foi enviado. */
  enviadoEm: string | null;
  historico: EventoHistorico[];
  /** Exemplo da tela: pertence a qualquer professor que entrar. */
  demo?: boolean;
}

/** Campos que o instrutor altera na tela de edição. */
export interface DadosEdicao {
  titulo: string;
  descricao: string;
  categoria: string;
  materiais: string[];
}

export const ROTULO_STATUS: Record<StatusCurso, string> = {
  RASCUNHO: 'Rascunho',
  EM_REVISAO: 'Em revisão',
  PUBLICADO: 'Publicado',
  REJEITADO: 'Rejeitado',
};

/** Classe do chip (styles.css) de cada status. */
export const CLASSE_STATUS: Record<StatusCurso, string> = {
  RASCUNHO: 'chip-neutro',
  EM_REVISAO: 'chip-aviso',
  PUBLICADO: 'chip-sucesso',
  REJEITADO: 'chip-erro',
};

export const CATEGORIAS = [
  // TODO(BE): falta o back-end: não existe rota com as categorias válidas. Esta lista é nossa.
  'Desenvolvimento',
  'Tecnologia',
  'Dados',
  'Gestão',
  'Compliance',
  'Negócios',
  'Atendimento',
  'Marketing',
];

/** Última decisão da curadoria (aprovação ou rejeição) registrada no histórico do curso. */
export function ultimaDecisao(curso: CursoGestao): EventoHistorico | undefined {
  return curso.historico.filter((e) => e.tipo === 'APROVADO' || e.tipo === 'REJEITADO').at(-1);
}
