// =====================================================================
// FE-19 · Cursos semelhantes — acesso aos dados
// =====================================================================
// Back-end: GET /cursos/:id para ler os dados e POST /cursos/semelhantes para comparar.
// Com USE_MOCK_API = true a comparação é feita aqui, pelas palavras dos cursos simulados.

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, delay, map, of, switchMap } from 'rxjs';

import { API_URL, USE_MOCK_API } from '../../../core/api.config';
import { MockCursosStore } from '../curso.mock';
import { CursoDetalheApi } from '../curso.models';

export interface CursoSemelhante {
  id: string;
  titulo: string;
  categoria: string;
  instrutor: string | null;
  /** RASCUNHO | EM_REVISAO | PUBLICADO | REJEITADO. */
  status: string;
  /** 0 a 100. */
  similaridade: number;
  criteriosEmComum: string[];
}

interface CursoSemelhanteDoBack {
  id: string;
  titulo: string;
  categoria: string | null;
  status: string;
  autorId: string | null;
  instrutor: string | null;
  /** O backend retorna um valor entre 0 e 1. */
  similaridade: number;
  criteriosEmComum: string[];
}

export function paraCursoSemelhante(curso: CursoSemelhanteDoBack): CursoSemelhante {
  return {
    id: curso.id,
    titulo: curso.titulo,
    categoria: curso.categoria ?? 'Sem categoria',
    instrutor: curso.instrutor,
    status: curso.status,
    similaridade: Math.round(curso.similaridade * 100),
    criteriosEmComum: curso.criteriosEmComum ?? [],
  };
}

export const LIMITE_SEMELHANCA_DEMO = 30;
/** A partir daqui o alerta chama o curso de "possível duplicado". */
export const LIMITE_DUPLICADO = 90;

/**
 * Na demonstração, os cursos das Homes (c1, p1…) são cópias dos cursos do catálogo (m1…) com outro id.
 * Para a comparação, a cópia e o original são o MESMO curso e não podem aparecer como "semelhantes".
 */
const ORIGINAL_DA_COPIA: Record<string, string> = {
  c1: 'm1',
  c2: 'm2',
  c3: 'm3',
  p1: 'm1',
  p2: 'm7',
  p3: 'm8',
};

/** Id do curso original (a cópia da Home e o original do catálogo são o mesmo curso). */
export function idOriginal(id: string): string {
  return ORIGINAL_DA_COPIA[id] ?? id;
}

export function ehMesmoCurso(idA: string, idB: string): boolean {
  return idOriginal(idA) === idOriginal(idB);
}
export const MAXIMO_SEMELHANTES = 5;

const IGNORADAS = new Set([
  'para', 'com', 'sem', 'uma', 'uns', 'umas', 'dos', 'das', 'que', 'por', 'como', 'mais', 'sobre',
  'entre', 'curso', 'aula', 'aulas', 'introducao', 'basico', 'avancado', 'nos', 'nas',
]);

function palavras(curso: CursoDetalheApi): Set<string> {
  const aulas = (curso.aulas ?? []).map((a) => (typeof a === 'string' ? a : (a.titulo ?? '')));
  const texto = [curso.titulo, curso.categoria, curso.descricao, ...aulas]
    .filter(Boolean)
    .join(' ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
  return new Set(texto.split(/[^a-z0-9]+/).filter((p) => p.length >= 3 && !IGNORADAS.has(p)));
}

/** Semelhança de 0 a 100 entre dois cursos (palavras em comum + mesma categoria). Função pura. */
export function similaridadeEntreCursos(a: CursoDetalheApi, b: CursoDetalheApi): number {
  const pa = palavras(a);
  const pb = palavras(b);
  const comuns = [...pa].filter((p) => pb.has(p)).length;
  const todas = new Set([...pa, ...pb]).size;
  const jaccard = todas === 0 ? 0 : comuns / todas;
  const mesmaCategoria =
    !!a.categoria && a.categoria.trim().toLowerCase() === (b.categoria ?? '').trim().toLowerCase();
  return Math.round(Math.min(1, jaccard + (mesmaCategoria ? 0.25 : 0)) * 100);
}

@Injectable({ providedIn: 'root' })
export class SemelhantesService {
  private readonly http = inject(HttpClient);
  private readonly mock = inject(MockCursosStore);

  listar(cursoId: string, modo: 'instrutor' | 'curador' = 'instrutor'): Observable<CursoSemelhante[]> {
    if (!USE_MOCK_API) {
      if (modo === 'curador') {
        return this.http
          .get<CursoSemelhanteDoBack[]>(
            `${API_URL}/cursos/${encodeURIComponent(cursoId)}/semelhantes`,
          )
          .pipe(map((lista) => lista.map(paraCursoSemelhante)));
      }

      const urlCurso = `${API_URL}/cursos/${encodeURIComponent(cursoId)}`;
      return this.http.get<CursoDetalheApi>(urlCurso).pipe(
        switchMap((curso) =>
          this.http
            .post<CursoSemelhanteDoBack[]>(`${API_URL}/cursos/semelhantes`, {
              cursoId,
              titulo: curso.titulo,
              descricao: curso.descricao,
              categoria: curso.categoria,
            })
            .pipe(map((lista) => lista.map(paraCursoSemelhante))),
        ),
      );
    }
    return defer(() => {
      const curso = this.mock.buscar(cursoId);
      if (!curso) return of([]);
      const lista = this.mock
        .paraComparacao()
        // Nem o próprio curso, nem a cópia/original dele (ver ORIGINAL_DA_COPIA), nem as demais cópias das Homes.
        .filter((c) => !ehMesmoCurso(cursoId, c.id as string) && !/^[cp]\d+$/.test(c.id as string))
        .map(
          (c): CursoSemelhante => ({
            id: c.id as string,
            titulo: c.titulo || 'Curso sem título',
            categoria: c.categoria || 'Sem categoria',
            instrutor: c.instrutor ?? null,
            status: c.status ?? 'PUBLICADO',
            similaridade: similaridadeEntreCursos(curso, c),
            criteriosEmComum: [],
          }),
        )
        .filter((c) => c.similaridade >= LIMITE_SEMELHANCA_DEMO)
        .sort((x, y) => y.similaridade - x.similaridade)
        .slice(0, MAXIMO_SEMELHANTES);
      return of(lista).pipe(delay(300));
    });
  }
}
