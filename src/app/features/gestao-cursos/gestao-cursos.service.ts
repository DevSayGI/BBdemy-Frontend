// =====================================================================
// Gestão de cursos — ÚNICO ponto de acesso aos dados das telas de edição, curadoria e status
// =====================================================================
// Os modos real e simulado são selecionados em gestao.config.ts.

import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, catchError, delay, forkJoin, map, of, switchMap, throwError } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { CursoDetalhe } from '../cursos/curso.models';
import { SIMULACAO_GESTAO } from './gestao.config';
import { ALIAS_DE_ID, CURSOS_EXEMPLO } from './gestao.exemplos';
import { CursoGestao, DadosEdicao, EventoHistorico, StatusCurso, ultimaDecisao } from './gestao.models';

const CHAVE_CURSOS = 'bbdemy.gestao-cursos';

/** Curso como o back devolve em GET /cursos (CursoCatalogoDTO). */
interface CursoDoBack {
  id: string;
  titulo: string;
  resumo: string | null;
  autorId: string | null;
  categoria: string | null;
  avaliacaoMedia: number | null;
}

interface CursoDoProfessorDoBack {
  id: string;
  titulo: string;
  status: StatusCurso;
  categoria: string | null;
  enviadoEm: string | null;
  avaliacaoMedia: number | null;
}

/** Curso como o back devolve em GET /cursos/{id} (CursoDetalheResponse). */
interface CursoDetalheDoBack {
  id: string;
  titulo: string;
  descricao: string | null;
  autorId: string | null;
  categoria: string | null;
  status: StatusCurso;
  instrutor: string | null;
  aulas: { titulo: string | null }[] | null;
  materiais: { id: string | null; nome: string | null; tipo: string | null; url: string | null; aulaId: string | null }[] | null;
  enviadoEm: string | null;
  historico?: EventoHistorico[] | null;
}

interface CursoPendenteDoBack {
  id: string;
  titulo: string;
  instrutor: string;
  matriculaInstrutor: string;
  unidade: string;
  dataSubmissao: string | null;
  dataDecisao: string | null;
  decisaoPor?: string | null;
  motivoRejeicao: string | null;
}

@Injectable({ providedIn: 'root' })
export class GestaoCursosService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  // ---------------------------------------------------------------
  // Leitura
  // ---------------------------------------------------------------

  /** Cursos do instrutor logado, de qualquer status. */
  meusCursos(): Observable<CursoGestao[]> {
    if (!SIMULACAO_GESTAO.revisao) {
      return this.http
        .get<CursoDoProfessorDoBack[]>(`${API_URL}/instrutores/me/cursos`)
        .pipe(map((lista) => lista.map((curso) => this.cursoDoProfessorParaGestao(curso))));
    }

    return this.publicadosDoBack().pipe(
      map((doBack) => {
        const locais = this.lerLocais().filter((c) => this.ehMeu(c));
        const idsLocais = new Set(locais.map((c) => c.id));
        const meusDoBack = doBack.filter((c) => this.ehMeu(c) && !idsLocais.has(c.id));
        return [...locais, ...meusDoBack];
      }),
    );
  }

  /** Busca um curso pelo id (aceita o id da fila do admin, que pode ser um apelido). */
  obter(id: string): Observable<CursoGestao> {
    const idReal = ALIAS_DE_ID[id] ?? id;
    if (SIMULACAO_GESTAO.revisao) {
      const local = this.lerLocais().find((c) => c.id === idReal);
      if (local) return of(local).pipe(delay(200));
      return throwError(
        () => new HttpErrorResponse({ status: 404, statusText: 'Not Found', url: `${API_URL}/cursos/${idReal}` }),
      );
    }

    return this.http.get<CursoDetalheDoBack>(`${API_URL}/cursos/${encodeURIComponent(idReal)}`).pipe(
      map((curso) => this.detalheDoBackParaGestao(curso)),
    );
  }

  /** Cursos esperando a curadoria, do mais antigo para o mais novo. */
  filaDeRevisao(): Observable<CursoGestao[]> {
    if (!SIMULACAO_GESTAO.revisao) {
      return this.listarDoBack('EM_REVISAO').pipe(
        map((lista) =>
          lista
            .map((curso) => this.pendenteDoBackParaGestao(curso, 'EM_REVISAO'))
            .sort((a, b) => (a.enviadoEm ?? '').localeCompare(b.enviadoEm ?? '')),
        ),
      );
    }

    const fila = this.lerLocais()
      .filter((c) => c.status === 'EM_REVISAO')
      .sort((a, b) => (a.enviadoEm ?? '').localeCompare(b.enviadoEm ?? ''));
    return of(fila).pipe(delay(300));
  }

  /** Cursos que já passaram pela curadoria (aprovados ou rejeitados), os mais recentes primeiro. */
  avaliados(): Observable<CursoGestao[]> {
    if (!SIMULACAO_GESTAO.revisao) {
      return forkJoin({
        publicados: this.listarDoBack('PUBLICADO'),
        rejeitados: this.listarDoBack('REJEITADO'),
      }).pipe(
        map(({ publicados, rejeitados }) =>
          [
            ...publicados.map((curso) => this.pendenteDoBackParaGestao(curso, 'PUBLICADO')),
            ...rejeitados.map((curso) => this.pendenteDoBackParaGestao(curso, 'REJEITADO')),
          ].sort((a, b) => (ultimaDecisao(b)?.em ?? '').localeCompare(ultimaDecisao(a)?.em ?? '')),
        ),
      );
    }

    const quando = (c: CursoGestao) => ultimaDecisao(c)?.em ?? '';
    const lista = this.lerLocais()
      .filter((c) => quando(c) !== '')
      .sort((a, b) => quando(b).localeCompare(quando(a)));
    return of(lista).pipe(delay(300));
  }

  /** Registra o envio feito pelo formulário principal, que salva pelo CursoDataService. */
  registrarEnvio(curso: CursoDetalhe): void {
    const anterior = this.lerLocais().find((item) => item.id === curso.id);
    const evento = this.evento('ENVIADO', this.auth.usuario()?.nome ?? curso.instrutor ?? 'Instrutor');

    this.salvar({
      id: curso.id,
      titulo: curso.titulo,
      descricao: curso.descricao,
      categoria: curso.categoria,
      autorId: curso.autorId || null,
      aulas: curso.aulas.map((aula) => aula.titulo),
      materiais: curso.materiais.map((material) => material.nome),
      status: 'EM_REVISAO',
      instrutor: curso.instrutor ?? anterior?.instrutor ?? '',
      matriculaInstrutor: anterior?.matriculaInstrutor ?? this.auth.usuario()?.matricula ?? '',
      unidade: anterior?.unidade ?? '—',
      enviadoEm: evento.em,
      historico: [...(anterior?.historico ?? []), evento],
      ...(anterior?.demo ? { demo: true } : {}),
    });
  }

  // ---------------------------------------------------------------
  // Ações
  // ---------------------------------------------------------------

  /** O instrutor envia as alterações e o curso volta para a fila de curadoria. */
  enviarAlteracoes(id: string, dados: DadosEdicao): Observable<CursoGestao> {
    if (!SIMULACAO_GESTAO.revisao) {
      const url = `${API_URL}/cursos/${encodeURIComponent(id)}`;
      return this.http.get<CursoDetalheDoBack>(url).pipe(
        switchMap((curso) => {
          const materiais = dados.materiais.map((nome) => curso.materiais?.find((material) => material.nome === nome) ?? { nome });
          return this.http.put<CursoDetalheDoBack>(url, {
            titulo: dados.titulo,
            descricao: dados.descricao,
            categoria: dados.categoria,
            autorId: curso.autorId,
            status: 'EM_REVISAO',
            aulas: null,
            materiais,
          });
        }),
        map((curso) => this.detalheDoBackParaGestao(curso)),
      );
    }

    return this.obter(id).pipe(
      map((curso) => {
        const eu = this.auth.usuario();
        const atualizado: CursoGestao = {
          ...curso,
          ...dados,
          status: 'EM_REVISAO',
          instrutor: eu?.nome ?? curso.instrutor,
          // TODO(BE): falta o back-end: matrícula e unidade do instrutor (o login só devolve o e-mail).
          matriculaInstrutor: eu?.matricula ?? curso.matriculaInstrutor,
          enviadoEm: new Date().toISOString(),
          historico: [...curso.historico, this.evento('ENVIADO', eu?.nome ?? curso.instrutor)],
        };
        this.salvar(atualizado);
        return atualizado;
      }),
    );
  }

  /** A curadoria aprova o curso (ele passa a PUBLICADO). */
  aprovar(id: string): Observable<CursoGestao> {
    return this.decidir(id, 'PUBLICADO', this.evento('APROVADO', this.nomeDoUsuario()));
  }

  /** A curadoria rejeita o curso, com o motivo que o instrutor vai ler. */
  rejeitar(id: string, motivo: string): Observable<CursoGestao> {
    return this.decidir(id, 'REJEITADO', { ...this.evento('REJEITADO', this.nomeDoUsuario()), motivo: motivo.trim() });
  }

  // ---------------------------------------------------------------
  // Internos
  // ---------------------------------------------------------------

  private decidir(id: string, status: 'PUBLICADO' | 'REJEITADO', evento: EventoHistorico): Observable<CursoGestao> {
    if (!SIMULACAO_GESTAO.revisao) {
      const acao = status === 'PUBLICADO' ? 'aprovar' : 'rejeitar';
      const corpo = status === 'REJEITADO' ? { motivo: evento.motivo } : null;
      return this.http
        .post<unknown>(`${API_URL}/cursos/${encodeURIComponent(id)}/${acao}`, corpo)
        .pipe(switchMap(() => this.obter(id)));
    }

    return this.obter(id).pipe(
      map((curso) => {
        if (curso.status !== 'EM_REVISAO') {
          throw new Error('Só é possível avaliar cursos que estão em revisão.');
        }
        const atualizado: CursoGestao = { ...curso, status, historico: [...curso.historico, evento] };
        this.salvar(atualizado);
        return atualizado;
      }),
    );
  }

  private nomeDoUsuario(): string {
    return this.auth.usuario()?.nome ?? 'Curadoria';
  }

  private evento(tipo: EventoHistorico['tipo'], por: string): EventoHistorico {
    return { tipo, em: new Date().toISOString(), por };
  }

  /** O curso é do instrutor logado? (Os exemplos "demo" valem para qualquer professor.) */
  private ehMeu(curso: CursoGestao): boolean {
    const eu = this.auth.usuario();
    return !!eu && (!!curso.demo || curso.autorId === eu.id);
  }

  /** Cursos publicados que o back devolve. Se o back falhar, as telas seguem só com os dados locais. */
  private publicadosDoBack(): Observable<CursoGestao[]> {
    if (SIMULACAO_GESTAO.cursos) return of([]);
    // O back devolve 12 por página; pedimos o máximo permitido (100).
    return this.http.get<CursoDoBack[]>(`${API_URL}/cursos`, { params: { page: 0, size: 100 } }).pipe(
      map((lista) => lista.map((c) => this.doBackParaGestao(c))),
      catchError(() => of([])),
    );
  }

  private doBackParaGestao(c: CursoDoBack): CursoGestao {
    return {
      id: c.id,
      titulo: c.titulo,
      // TODO(BE): falta o back-end: a lista só traz um resumo, sem descrição completa, aulas nem materiais.
      descricao: c.resumo ?? '',
      categoria: c.categoria ?? 'Sem categoria',
      autorId: c.autorId,
      aulas: [],
      materiais: [],
      status: 'PUBLICADO',
      // TODO(BE): falta o back-end: nome e matrícula do autor (o curso só traz o autorId).
      instrutor: '',
      matriculaInstrutor: '',
      unidade: '—',
      enviadoEm: null,
      historico: [],
    };
  }

  private cursoDoProfessorParaGestao(c: CursoDoProfessorDoBack): CursoGestao {
    const enviadoEm = c.enviadoEm ?? null;
    const usuario = this.auth.usuario();
    return {
      id: c.id,
      titulo: c.titulo,
      descricao: '',
      categoria: c.categoria ?? 'Sem categoria',
      autorId: usuario?.id ?? null,
      aulas: [],
      materiais: [],
      status: c.status,
      instrutor: usuario?.nome ?? '',
      matriculaInstrutor: usuario?.matricula ?? '',
      unidade: '—',
      enviadoEm,
      historico: enviadoEm
        ? [{ tipo: 'ENVIADO', em: enviadoEm, por: usuario?.nome ?? 'Instrutor' }]
        : [],
    };
  }

  private detalheDoBackParaGestao(c: CursoDetalheDoBack): CursoGestao {
    const enviadoEm = c.enviadoEm ?? null;
    const historico = c.historico?.length
      ? c.historico
      : enviadoEm
        ? [{ tipo: 'ENVIADO' as const, em: enviadoEm, por: c.instrutor ?? 'Instrutor' }]
        : [];
    return {
      id: c.id,
      titulo: c.titulo,
      descricao: c.descricao ?? '',
      categoria: c.categoria ?? 'Sem categoria',
      autorId: c.autorId,
      aulas: c.aulas?.map((aula) => aula.titulo ?? '') ?? [],
      materiais: c.materiais?.map((material) => material.nome ?? '') ?? [],
      status: c.status,
      instrutor: c.instrutor ?? '',
      matriculaInstrutor: '',
      unidade: '—',
      enviadoEm,
      historico,
    };
  }

  private listarDoBack(status: StatusCurso): Observable<CursoPendenteDoBack[]> {
    return this.http.get<CursoPendenteDoBack[]>(`${API_URL}/admin/cursos`, { params: { status } });
  }

  private pendenteDoBackParaGestao(c: CursoPendenteDoBack, status: StatusCurso): CursoGestao {
    const historico: EventoHistorico[] = c.dataSubmissao
      ? [{ tipo: 'ENVIADO', em: c.dataSubmissao, por: c.instrutor || 'Instrutor' }]
      : [];
    if (c.dataDecisao && (status === 'PUBLICADO' || status === 'REJEITADO')) {
      historico.push({
        tipo: status === 'PUBLICADO' ? 'APROVADO' : 'REJEITADO',
        em: c.dataDecisao,
        por: c.decisaoPor ?? 'Curadoria',
        ...(status === 'REJEITADO' && c.motivoRejeicao ? { motivo: c.motivoRejeicao } : {}),
      });
    }
    return {
      id: c.id,
      titulo: c.titulo,
      descricao: '',
      categoria: 'Sem categoria',
      autorId: null,
      aulas: [],
      materiais: [],
      status,
      instrutor: c.instrutor,
      matriculaInstrutor: c.matriculaInstrutor,
      unidade: c.unidade,
      enviadoEm: c.dataSubmissao,
      historico,
    };
  }

  // ---- armazenamento local (simulação) ----

  private lerLocais(): CursoGestao[] {
    if (!this.noNavegador) return structuredClone(CURSOS_EXEMPLO);
    try {
      const bruto = localStorage.getItem(CHAVE_CURSOS);
      if (bruto) return JSON.parse(bruto) as CursoGestao[];
    } catch {
      /* dado corrompido: recomeça pelos exemplos */
    }
    const inicial = structuredClone(CURSOS_EXEMPLO);
    this.gravar(inicial);
    return inicial;
  }

  private salvar(curso: CursoGestao): void {
    const lista = this.lerLocais();
    const indice = lista.findIndex((c) => c.id === curso.id);
    if (indice >= 0) lista[indice] = curso;
    else lista.push(curso);
    this.gravar(lista);
  }

  private gravar(lista: CursoGestao[]): void {
    if (!this.noNavegador) return;
    try {
      localStorage.setItem(CHAVE_CURSOS, JSON.stringify(lista));
    } catch {
      /* storage indisponível: a alteração vale só até recarregar a página */
    }
  }
}

/** Erro padrão para "curso não encontrado", usado pelas telas. */
export function ehNaoEncontrado(erro: unknown): boolean {
  return erro instanceof HttpErrorResponse && erro.status === 404;
}

