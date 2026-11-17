import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, PLATFORM_ID, inject } from '@angular/core';
import { Observable, defer, of, throwError } from 'rxjs';
import { API_URL, USE_MOCK_API } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { MockCursosStore } from '../cursos/curso.mock';
import { paraCursoDetalhe } from '../cursos/curso-data.service';
import { CursoDetalhe } from '../cursos/curso.models';
import { CursoAprendizado, ProgressoCurso, Recomendacao } from './aprendizado.models';

export const APRENDIZADO_MOCK = new InjectionToken<boolean>('APRENDIZADO_MOCK', {
  providedIn: 'root',
  factory: () => USE_MOCK_API,
});

export function calcularProgresso(curso: CursoDetalhe, anterior?: ProgressoCurso): ProgressoCurso {
  const concluidas = [...new Set(anterior?.aulasConcluidas ?? [])].filter((id) =>
    curso.aulas.some((a) => a.id === id),
  );
  const proxima = curso.aulas.find((a) => !concluidas.includes(a.id));
  return {
    cursoId: curso.id,
    percentual: curso.aulas.length ? Math.round((concluidas.length / curso.aulas.length) * 100) : 0,
    aulasConcluidas: concluidas,
    totalAulas: curso.aulas.length,
    aulasRestantes: curso.aulas.length - concluidas.length,
    moduloAtual: proxima?.modulo ?? null,
    proximaAulaId: proxima?.id ?? null,
    proximaAulaTitulo: proxima?.titulo ?? null,
    ultimaAulaId: anterior?.ultimaAulaId ?? null,
    atualizadoEm: anterior?.atualizadoEm ?? '',
  };
}

@Injectable({ providedIn: 'root' })
export class AprendizadoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly mock = inject(MockCursosStore);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly memoria = new Map<string, Record<string, ProgressoCurso>>();
  readonly demonstracao = inject(APRENDIZADO_MOCK);
  private url(id: string): string {
    return `${API_URL}/alunos/me/cursos/${encodeURIComponent(id)}`;
  }

  progresso(curso: CursoDetalhe): Observable<ProgressoCurso> {
    return this.demonstracao
      ? defer(() => of(calcularProgresso(curso, this.ler()[curso.id])))
      : this.http.get<ProgressoCurso>(`${this.url(curso.id)}/progresso`);
  }
  registrar(curso: CursoDetalhe, aulaId: string, concluir = false): Observable<ProgressoCurso> {
    if (!this.demonstracao)
      return this.http.put<ProgressoCurso>(`${this.url(curso.id)}/progresso`, {
        aulaId,
        concluida: concluir,
      });
    return defer(() => {
      if (!curso.aulas.some((a) => a.id === aulaId))
        return throwError(() => new Error('Aula inválida'));
      const registros = this.ler();
      const anterior = calcularProgresso(curso, registros[curso.id]);
      const progresso = calcularProgresso(curso, {
        ...anterior,
        aulasConcluidas: concluir
          ? [...anterior.aulasConcluidas, aulaId]
          : anterior.aulasConcluidas,
        ultimaAulaId: aulaId,
        atualizadoEm: new Date().toISOString(),
      });
      this.salvar({ ...registros, [curso.id]: progresso });
      return of(progresso);
    });
  }
  historico(): Observable<CursoAprendizado[]> {
    if (!this.demonstracao) return this.http.get<CursoAprendizado[]>(`${API_URL}/alunos/me/cursos`);
    return defer(() => {
      const registros = this.ler();
      return of(
        this.inscritos(registros)
          .map((c) => ({
            id: c.id as string,
            titulo: c.titulo || '',
            categoria: c.categoria || '',
            progresso: calcularProgresso(paraCursoDetalhe(c), registros[c.id as string]),
          }))
          .sort((a, b) => b.progresso.atualizadoEm.localeCompare(a.progresso.atualizadoEm)),
      );
    });
  }
  recomendacoes(): Observable<Recomendacao[]> {
    if (!this.demonstracao)
      return this.http.get<Recomendacao[]>(`${API_URL}/alunos/me/recomendacoes`);
    return defer(() => {
      const inscritos = this.inscritos(this.ler());
      const titulosIniciados = new Set(inscritos.map((c) => c.titulo));
      const categorias = new Set(inscritos.map((c) => c.categoria));
      // Os ids c1/p1 são cópias dos cursos do catálogo usadas pelas Homes do mock.
      const cursos = this.mock
        .listar()
        .filter((c) => !/^[cp]\d+$/.test(c.id as string) && !titulosIniciados.has(c.titulo));
      return of(
        cursos
          .sort((a, b) => Number(categorias.has(b.categoria)) - Number(categorias.has(a.categoria)))
          .slice(0, 3)
          .map((c) => ({
            id: c.id as string,
            titulo: c.titulo || '',
            categoria: c.categoria || '',
            motivo: categorias.has(c.categoria)
              ? `Porque você está aprendendo sobre ${c.categoria}.`
              : 'Uma nova área para ampliar seus conhecimentos.',
          })),
      );
    });
  }
  /** Cursos em que o aluno se inscreveu ou já abriu alguma aula. */
  private inscritos(registros: Record<string, ProgressoCurso>) {
    return this.mock.listar().filter((c) => c.iniciado || registros[c.id as string]);
  }

  private chave(): string {
    return `bbdemy.aprendizado.v1.${this.auth.usuario()?.id ?? 'anonimo'}`;
  }
  private ler(): Record<string, ProgressoCurso> {
    const chave = this.chave();
    if (this.memoria.has(chave)) return this.memoria.get(chave)!;
    try {
      const valor = this.browser ? JSON.parse(localStorage.getItem(chave) ?? '{}') : {};
      const dados = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
      this.memoria.set(chave, dados);
      return dados;
    } catch {
      return {};
    }
  }
  private salvar(dados: Record<string, ProgressoCurso>): void {
    this.memoria.set(this.chave(), dados);
    try {
      if (this.browser) localStorage.setItem(this.chave(), JSON.stringify(dados));
    } catch {
      /* memória preservada */
    }
  }
}
