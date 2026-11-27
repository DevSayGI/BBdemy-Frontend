import { Perfil } from '../../core/auth/auth.models';

export interface Resposta {
  id: string;
  autorId: string;
  autorNome: string;
  autorPerfil: Perfil;
  texto: string;
  /** Data e hora no formato ISO. */
  em: string;
  /** Resposta oficial do instrutor (marca a pergunta como resolvida). */
  oficial: boolean;
  /** Preenchido quando o autor edita a resposta (ISO). */
  editadoEm?: string | null;
}

export interface Topico {
  id: string;
  cursoId: string;
  titulo: string;
  texto: string;
  autorId: string;
  autorNome: string;
  autorPerfil: Perfil;
  em: string;
  resolvido: boolean;
  respostas: Resposta[];
  /** Preenchido quando o autor edita a pergunta (ISO). */
  editadoEm?: string | null;
}

export interface NovaPergunta {
  titulo: string;
  texto: string;
}

export const TITULO_MINIMO = 5;
export const TITULO_MAXIMO = 120;
export const TEXTO_MINIMO = 10;
export const TEXTO_MAXIMO = 2000;
export const RESPOSTA_MINIMA = 3;
