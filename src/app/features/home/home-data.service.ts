import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, delay, of } from 'rxjs';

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

  cursosEmAndamento(): Observable<CursoEmAndamento[]> {
    return USE_MOCK_API
      ? simular(MOCK_EM_ANDAMENTO)
      : this.http.get<CursoEmAndamento[]>(`${API_URL}/alunos/me/cursos?status=EM_ANDAMENTO`);
  }

  cursosDoProfessor(): Observable<CursoDoProfessor[]> {
    return USE_MOCK_API
      ? defer(() => simular(this.mockCursos.doInstrutor(this.auth.usuario()?.id ?? '')))
      :this.http.get<CursoDoProfessor[]>(`${API_URL}/instrutores/me/cursos`);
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

const MOCK_EM_ANDAMENTO: CursoEmAndamento[] = [
  {
    id: 'c1',
    titulo: 'Python para Automação',
    categoria: 'Tecnologia',
    progresso: 60,
    avaliacaoMedia: 4.5,
    totalAvaliacoes: 128,
  },
  {
    id: 'c2',
    titulo: 'LGPD no Atendimento',
    categoria: 'Compliance',
    progresso: 35,
    avaliacaoMedia: 4.7,
    totalAvaliacoes: 96,
  },
  {
    id: 'c3',
    titulo: 'Gestão Ágil de Projetos',
    categoria: 'Gestão',
    progresso: 90,
    avaliacaoMedia: 4.5,
    totalAvaliacoes: 54,
  },
];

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
