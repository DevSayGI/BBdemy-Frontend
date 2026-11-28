import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { API_URL, USE_MOCK_API } from '../../core/api.config';
import { Perfil } from '../../core/auth/auth.models';
import { MockPerfilApi } from './mock-perfil.api';

export const PERFIL_MOCK = new InjectionToken<boolean>('PERFIL_MOCK', {
  providedIn: 'root',
  factory: () => USE_MOCK_API,
});

export interface PerfilUsuario {
  id: string;
  nome: string;
  email: string;
  matricula: string | null;
  perfil: Perfil;
  pontos: number;
  area: string | null;
  interesses: string[];
  categoriasFavoritas: string[];
}

export interface AtualizarPerfilRequest {
  nome: string;
  area: string;
  interesses: string[];
  categoriasFavoritas: string[];
}

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly mockApi = inject(MockPerfilApi);
  private readonly apiUrl = `${API_URL}/usuario/me`;
  readonly demonstracao = inject(PERFIL_MOCK);

  getPerfil(): Observable<PerfilUsuario> {
    return this.demonstracao
      ? this.mockApi.getPerfil()
      : this.http.get<PerfilUsuario>(this.apiUrl).pipe(timeout({ first: 15_000 }));
  }

  atualizarPerfil(dados: AtualizarPerfilRequest): Observable<PerfilUsuario> {
    return this.demonstracao
      ? this.mockApi.atualizarPerfil(dados)
      : this.http.put<PerfilUsuario>(this.apiUrl, dados);
  }
}
