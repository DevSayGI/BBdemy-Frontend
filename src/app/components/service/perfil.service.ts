import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private apiUrl = 'http://localhost:8080/usuario/me';

  constructor(private http: HttpClient) {}

  getPerfil(): Observable<any> {
    return this.http.get(this.apiUrl);
  }

  atualizarPerfil(dados: any): Observable<any> {
    return this.http.put(this.apiUrl, dados);
  }
}
