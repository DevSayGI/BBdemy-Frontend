import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, delay, map, of } from 'rxjs';

import { AprendizadoService } from '../aprendizado/aprendizado.service';
import { API_URL, USE_MOCK_API } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { MockCursosStore } from '../cursos/curso.mock';
import { CursoDoProfessor, CursoEmAndamento, CursoPendente, ResumoAdmin } from './home.models';

/**
 * Dados das Homes. Com USE_MOCK_API = true devolve dados simulados;
 * caso contrário consulta o backend.
 * TODO(BE): confirmar os endpoints abaixo com o time do backend.
 */
@Injectable({ providedIn: 'root' })
export class HomeDataService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly mockCursos = inject(MockCursosStore);

  private readonly aprendizado = inject(AprendizadoService);
  cursosEmAndamento(): Observable<CursoEmAndamento[]> {
    return this.aprendizado.historico().pipe(
      map((cursos) =>
        cursos
          .filter((c) => c.progresso.percentual < 100)
          .map((c) => ({
            id: c.id,
            titulo: c.titulo,
            categoria: c.categoria,
            progresso: c.progresso.percentual,
          })),
      ),
    );
  }

  cursosDoProfessor(): Observable<CursoDoProfessor[]> {
    return USE_MOCK_API
      ? defer(() => simular(this.mockCursos.doInstrutor(this.auth.usuario()?.id ?? '')))
      : this.http.get<CursoDoProfessor[]>(`${API_URL}/instrutores/me/cursos`);
  }

  /**
   * FE-20: saldo de pontos do usuário logado.
   * Back-end: GET /usuario/me  ->  { id, nome, email, matricula, perfil, pontos }
   */
  saldoPontos(): Observable<number> {
    if (USE_MOCK_API) return simular(MOCK_PONTOS);
    return this.http
      .get<{ pontos?: number | null }>(`${API_URL}/usuario/me`)
      .pipe(map((usuario) => (Number.isFinite(usuario?.pontos) ? Number(usuario.pontos) : 0)));
  }

  resumoAdmin(): Observable<ResumoAdmin> {
    return USE_MOCK_API
      ? simular({ cursosAtivos: 142, usuariosAtivos: 8450, cursosPendentes: MOCK_PENDENTES.length })
      : this.http.get<ResumoAdmin>(`${API_URL}/admin/resumo`);
  }

  filaModeracao(): Observable<CursoPendente[]> {
    return USE_MOCK_API
      ? simular(MOCK_PENDENTES)
      : this.http.get<CursoPendente[]>(`${API_URL}/admin/cursos?status=EM_REVISAO`);
  }
}

function simular<T>(dados: T): Observable<T> {
  return of(dados).pipe(delay(300));
}

/** Saldo de pontos do professor de demonstração. */
const MOCK_PONTOS = 1250;

const MOCK_PENDENTES: CursoPendente[] = [
  {
    id: 'r1',
    titulo: 'Segurança de Dados e LGPD no Atendimento',
    instrutor: 'Carlos Lima',
    matriculaInstrutor: 'F987654',
    unidade: 'SECOR/0420',
    dataSubmissao: '2026-09-10',
  },
  {
    id: 'r2',
    titulo: 'Introdução ao Novo Sistema de Crédito',
    instrutor: 'Carla Lima',
    matriculaInstrutor: 'F100002',
    unidade: 'DICRE/0115',
    dataSubmissao: '2026-10-02',
  },
];
