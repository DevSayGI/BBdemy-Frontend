export type Perfil = 'ALUNO' | 'PROFESSOR' | 'ADMIN';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  matricula?: string;
  perfil: Perfil;
  pontos?: number;
  area?: string | null;
  interesses?: string[];
  categoriasFavoritas?: string[];
}

export interface LoginRequest {
  /** E-mail ou matrícula. */
  login: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  usuario: Usuario;
}

export interface TokenResponse {
  accessToken: string;
  tipo: string;
  expiraEmSegundos: number;
}

export interface Sessao {
  token: string;
  usuario: Usuario;
}

export const HOME_POR_PERFIL: Record<Perfil, string> = {
  ALUNO: '/aluno',
  PROFESSOR: '/professor',
  ADMIN: '/admin',
};
