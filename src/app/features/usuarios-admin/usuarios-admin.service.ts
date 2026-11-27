import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL, USE_MOCK_API } from '../../core/api.config';
import { Perfil } from '../../core/auth/auth.models';
import { MockUsuariosAdminApi } from './mock-usuarios-admin.api';

export interface UsuarioAdministracao {
  id: string;
  nome: string;
  email: string;
  matricula: string | null;
  perfil: Perfil;
  pontos: number | null;
}

export interface NovoUsuario {
  nome: string;
  email: string;
  matricula: string | null;
  senha: string;
}

@Injectable({ providedIn: 'root' })
export class UsuariosAdminService {
  private readonly http = inject(HttpClient);
  private readonly mockApi = inject(MockUsuariosAdminApi);

  listar(): Observable<UsuarioAdministracao[]> {
    return USE_MOCK_API
      ? this.mockApi.listar()
      : this.http.get<UsuarioAdministracao[]>(`${API_URL}/usuario`);
  }

  cadastrar(usuario: NovoUsuario): Observable<UsuarioAdministracao> {
    return USE_MOCK_API
      ? this.mockApi.cadastrar(usuario)
      : this.http.post<UsuarioAdministracao>(`${API_URL}/auth/register`, usuario);
  }

  alterarPerfil(id: string, perfil: Perfil): Observable<UsuarioAdministracao> {
    return USE_MOCK_API
      ? this.mockApi.alterarPerfil(id, perfil)
      : this.http.put<UsuarioAdministracao>(
          `${API_URL}/admin/usuarios/${encodeURIComponent(id)}/perfil`,
          { perfil },
        );
  }
}
