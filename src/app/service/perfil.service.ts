import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  // URL da API para obter e atualizar o perfil do usuário
  private apiUrl = 'http://localhost:8080/usuario/me';

  constructor(private http: HttpClient) {}

  // Método para buscar os dados do perfil do usuário autenticado
  getPerfil(): Observable<any> {
    return this.http.get(this.apiUrl);
  }

  // Método para enviar os dados atualizados do perfil para a API
  atualizarPerfil(dados: any): Observable<any> {
    return this.http.put(this.apiUrl, dados);
  }
}