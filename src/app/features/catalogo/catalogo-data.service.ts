// =====================================================================
// FE-5 · Catálogo de cursos — acesso aos dados
// =====================================================================
// Mesmo padrão do HomeDataService da Home: com USE_MOCK_API = true
// devolve dados simulados; com false consulta o back-end de verdade.
// Com USE_MOCK_API = true devolve dados simulados; com false consulta o
// back-end de verdade (GET /cursos).

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, map, of } from 'rxjs';

import { API_URL, USE_MOCK_API } from '../../core/api.config';
import { CURSOS_MOCK } from './catalogo.mock';
import { CursoApi, CursoCatalogo } from './catalogo.models';

/**
 * Converte um curso "cru" da API para o formato limpo da tela,
 * tratando os campos que podem vir nulos. É uma função pura (sem
 * Angular) para poder ser testada isoladamente.
 */
export function paraCursoCatalogo(curso: CursoApi): CursoCatalogo {
  // `id` pode chegar como texto ou como {"$oid": "..."} (ver CursoApi).
  const id = typeof curso.id === 'string' ? curso.id : (curso.id?.$oid ?? '');

  return {
    id,
    // !! ASSUMIDO: textos de "reserva" para curso incompleto, em vez de
    // deixar a tela quebrada ou com campo vazio.
    // Textos de reserva para curso incompleto, em vez de deixar a tela
    // quebrada ou com campo vazio.
    titulo: curso.titulo?.trim() || 'Curso sem título',
    descricao: curso.descricao?.trim() ?? '',
    categoria: curso.categoria?.trim() || 'Sem categoria',
    totalAulas: curso.aulas?.length ?? 0,
    avaliacaoMedia: typeof curso.avaliacaoMedia === 'number' ? curso.avaliacaoMedia : null,
  };
}

@Injectable({ providedIn: 'root' })
export class CatalogoDataService {
  private readonly http = inject(HttpClient);

  /**
   * Lista todos os cursos do catálogo.
   *
   * Back-end: GET /cursos (CursoResource.java) — devolve a lista completa,
   * sem paginação e sem filtros. Por isso a busca e os filtros do FE-6 são
   * feitos no navegador, depois que a lista chegou.
   */
  listar(): Observable<CursoCatalogo[]> {
    const origem$: Observable<CursoApi[]> = USE_MOCK_API
      ? of(CURSOS_MOCK).pipe(delay(300)) // delay só para simular a rede
      : this.http.get<CursoApi[]>(`${API_URL}/cursos`);

    return origem$.pipe(map((cursos) => cursos.map(paraCursoCatalogo)));
  }
}
