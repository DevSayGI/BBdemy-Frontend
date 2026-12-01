import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, PLATFORM_ID, inject } from '@angular/core';
import { Observable, catchError, defer, delay, forkJoin, map, of, throwError } from 'rxjs';
import { API_URL, USE_MOCK_API } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { CatalogoDataService } from '../catalogo/catalogo-data.service';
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
  private readonly catalogo = inject(CatalogoDataService);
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
  avaliarCurso(cursoId: string, nota: number): Observable<void> {
    if (this.demonstracao)
      return defer(() => {
        this.salvarAvaliacoes({ ...this.lerAvaliacoes(), [cursoId]: nota });
        return of(undefined).pipe(delay(250));
      });
    return this.http
      .post<unknown>(`${API_URL}/cursos/${encodeURIComponent(cursoId)}/avaliacoes`, { nota })
      .pipe(map(() => undefined));
  }
  cursoAvaliado(cursoId: string): Observable<boolean> {
    if (!this.demonstracao)
      return this.http
        .get<{ avaliado: boolean }>(
          `${API_URL}/cursos/${encodeURIComponent(cursoId)}/avaliacoes/minha`,
        )
        .pipe(map((resposta) => resposta.avaliado));
    return defer(() => of(Boolean(this.lerAvaliacoes()[cursoId])));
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
      // Para demonstrar o fallback (FE-18): localStorage.setItem('bbdemy.mock.ia-indisponivel', '1')
      if (this.lerFlag('bbdemy.mock.ia-indisponivel'))
        return throwError(() => new Error('Serviço de recomendação indisponível'));
      const inscritos = this.inscritos(this.ler());
      const titulosIniciados = new Set(inscritos.map((c) => c.titulo));
      const categorias = new Set(inscritos.map((c) => c.categoria));
      const votos = this.lerVotos();
      const personalizada = inscritos.length > 0;
      // Os ids c1/p1 são cópias dos cursos do catálogo usadas pelas Homes do mock.
      const cursos = this.mock
        .listar()
        .filter((c) => !/^[cp]\d+$/.test(c.id as string) && !titulosIniciados.has(c.titulo));
      return of(
        cursos
          .sort((a, b) => Number(categorias.has(b.categoria)) - Number(categorias.has(a.categoria)))
          .slice(0, 3)
          .map(
            (c): Recomendacao => ({
              id: c.id as string,
              titulo: c.titulo || '',
              categoria: c.categoria || '',
              motivo: !personalizada
                ? 'Um dos cursos mais procurados da plataforma.'
                : categorias.has(c.categoria)
                  ? `Porque você está aprendendo sobre ${c.categoria}.`
                  : 'Uma nova área para ampliar seus conhecimentos.',
              origem: personalizada ? 'IA' : 'FALLBACK',
              util: votos[c.id as string] ?? null,
            }),
          ),
      );
    });
  }

  /**
   * FE-17: registra se a recomendação foi útil (true) ou não (false).
   * Back-end: POST /alunos/me/recomendacoes/:cursoId/feedback  { util, origem }
   */
  avaliarRecomendacao(recomendacao: Recomendacao, util: boolean): Observable<void> {
    if (!this.demonstracao)
      return this.http
        .post<unknown>(
          `${API_URL}/alunos/me/recomendacoes/${encodeURIComponent(recomendacao.id)}/feedback`,
          { util, origem: recomendacao.origem ?? null },
        )
        .pipe(map(() => undefined));
    return defer(() => {
      this.salvarVotos({ ...this.lerVotos(), [recomendacao.id]: util });
      return of(undefined).pipe(delay(250));
    });
  }

  /**
   * FE-18: alternativa quando não há recomendação personalizada (IA fora do ar ou erro na chamada):
   * os cursos mais bem avaliados do catálogo em que o aluno ainda não está.
   */
  destaques(limite = 3): Observable<Recomendacao[]> {
    return forkJoin({
      catalogo: this.catalogo.listar(),
      meus: this.historico().pipe(catchError(() => of([] as CursoAprendizado[]))),
    }).pipe(
      map(({ catalogo, meus }) => {
        const ids = new Set(meus.map((c) => c.id));
        const titulos = new Set(meus.map((c) => c.titulo));
        const votos: Record<string, boolean> = this.demonstracao ? this.lerVotos() : {};
        return catalogo
          .filter((c) => !ids.has(c.id) && !titulos.has(c.titulo))
          .sort((a, b) => (b.avaliacaoMedia ?? 0) - (a.avaliacaoMedia ?? 0))
          .slice(0, limite)
          .map(
            (c): Recomendacao => ({
              id: c.id,
              titulo: c.titulo,
              categoria: c.categoria,
              motivo: 'Curso em destaque no catálogo da plataforma.',
              origem: 'FALLBACK',
              util: votos[c.id] ?? null,
            }),
          );
      }),
    );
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

  // ---- feedback das recomendações (modo demonstração) ----
  private lerFlag(chave: string): boolean {
    try {
      return this.browser && localStorage.getItem(chave) === '1';
    } catch {
      return false;
    }
  }
  private chaveVotos(): string {
    return `bbdemy.recomendacoes.feedback.v1.${this.auth.usuario()?.id ?? 'anonimo'}`;
  }
  private lerVotos(): Record<string, boolean> {
    try {
      const valor = this.browser ? JSON.parse(localStorage.getItem(this.chaveVotos()) ?? '{}') : {};
      return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
    } catch {
      return {};
    }
  }
  private salvarVotos(votos: Record<string, boolean>): void {
    try {
      if (this.browser) localStorage.setItem(this.chaveVotos(), JSON.stringify(votos));
    } catch {
      /* sem storage: o voto vale só até recarregar a página */
    }
  }
  private chaveAvaliacoes(): string {
    return `bbdemy.avaliacoes.v1.${this.auth.usuario()?.id ?? 'anonimo'}`;
  }
  private lerAvaliacoes(): Record<string, number> {
    try {
      const valor = this.browser ? JSON.parse(localStorage.getItem(this.chaveAvaliacoes()) ?? '{}') : {};
      return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
    } catch {
      return {};
    }
  }
  private salvarAvaliacoes(avaliacoes: Record<string, number>): void {
    try {
      if (this.browser) localStorage.setItem(this.chaveAvaliacoes(), JSON.stringify(avaliacoes));
    } catch {
      /* sem storage: a avaliação vale só até recarregar a página */
    }
  }
}
