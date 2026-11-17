// =====================================================================
// FE-7 · Curso completo — acesso aos dados
// =====================================================================
// Mesmo padrão do CatalogoDataService: com USE_MOCK_API = true devolve dados
// simulados; com false consulta o back-end de verdade.

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, delay, map, of, throwError } from 'rxjs';

import { API_URL, USE_MOCK_API } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { StatusCurso } from '../home/home.models';
import { MockCursosStore } from './curso.mock';
import { Aula, CursoDetalhe, CursoDetalheApi, CursoEdicao, Material } from './curso.models';

/** Função pura (sem Angular) para poder ser testada isoladamente. */
export function paraCursoDetalhe(curso: CursoDetalheApi): CursoDetalhe {
  const id = typeof curso.id === 'string' ? curso.id : (curso.id?.$oid ?? '');

  return {
    id,
    titulo: curso.titulo?.trim() || 'Curso sem título',
    descricao: curso.descricao?.trim() ?? '',
    categoria: curso.categoria?.trim() || 'Sem categoria',
    autorId: curso.autorId ?? '',
    instrutor: curso.instrutor?.trim() || null,
    avaliacaoMedia: typeof curso.avaliacaoMedia === 'number' ? curso.avaliacaoMedia : null,
    // TODO(BACK): o Curso.java ainda não tem status; o que o GET devolve hoje está publicado.
    status: curso.status ?? 'PUBLICADO',
    aulas: (curso.aulas ?? []).map((aula, i) => paraAula(aula, `${id}-a${i + 1}`)),
    materiais: (curso.materiais ?? []).map((m, i) => paraMaterial(m, `${id}-m${i + 1}`)),
    iniciado: curso.iniciado ?? false,
  };
}

function paraAula(aula: string | Partial<Aula>, idReserva: string): Aula {
  // O back-end atual manda só o título da aula, como texto.
  const dados = typeof aula === 'string' ? { titulo: aula } : aula;
  return {
    id: dados.id || idReserva,
    titulo: dados.titulo?.trim() || 'Aula sem título',
    tipo: dados.tipo ?? (dados.videoUrl ? 'VIDEO' : 'TEXTO'),
    videoUrl: dados.videoUrl || null,
    duracaoMin: dados.duracaoMin ?? null,
    modulo: dados.modulo?.trim() || 'Conteúdo do curso',
    resumo:
      dados.resumo ||
      dados.conteudos
        ?.map((c) => c.resumo)
        .filter(Boolean)
        .join('\n\n') ||
      '',
  };
}

function paraMaterial(material: Partial<Material>, idReserva: string): Material {
  return {
    id: material.id || idReserva,
    nome: material.nome?.trim() || 'Material sem nome',
    tipo: material.tipo ?? 'LINK',
    url: material.url ?? '',
    aulaId: material.aulaId ?? null,
  };
}

@Injectable({ providedIn: 'root' })
export class CursoDataService {
  private readonly http = inject(HttpClient);
  private readonly mock = inject(MockCursosStore);
  private readonly auth = inject(AuthService);

  /** Back-end: GET /cursos/:id */
  obter(id: string): Observable<CursoDetalhe> {
    const origem$: Observable<CursoDetalheApi> = USE_MOCK_API
      ? defer(() => {
          const curso = this.mock.buscar(id);
          return curso ? of(curso) : throwError(() => new HttpErrorResponse({ status: 404 }));
        }).pipe(delay(300))
      : this.http.get<CursoDetalheApi>(`${API_URL}/cursos/${encodeURIComponent(id)}`);

    return origem$.pipe(map(paraCursoDetalhe));
  }

  /** TODO(BACK): confirmar o endpoint de inscrição com o time do back-end. */
  iniciar(id: string): Observable<void> {
    return USE_MOCK_API
      ? defer(() => {
          this.mock.iniciar(id);
          return of(undefined);
        }).pipe(delay(300))
      : this.http.post<void>(`${API_URL}/cursos/${encodeURIComponent(id)}/inscricoes`, null);
  }

  /**
   * FE-8: cria (sem id) ou atualiza (com id) o curso. O `status` diz se é um
   * rascunho ou um envio para aprovação (EM_REVISAO).
   * TODO(BACK): o POST /cursos existe, mas o Curso.java ainda espera `aulas` só
   * como textos e não tem `materiais` nem `status`. O PUT também precisa ser confirmado.
   */
  salvar(dados: CursoEdicao, status: StatusCurso, id: string | null): Observable<CursoDetalhe> {
    const corpo: CursoDetalheApi = { ...dados, status, autorId: this.auth.usuario()?.id ?? null };

    const origem$: Observable<CursoDetalheApi> = USE_MOCK_API
      ? defer(() => of(this.mock.salvar({ ...corpo, id }))).pipe(delay(300))
      : id
        ? this.http.put<CursoDetalheApi>(`${API_URL}/cursos/${encodeURIComponent(id)}`, corpo)
        : this.http.post<CursoDetalheApi>(`${API_URL}/cursos`, corpo);

    return origem$.pipe(map(paraCursoDetalhe));
  }
}
