// =====================================================================
// Gestão de cursos — ÚNICO ponto de acesso aos dados das telas de edição, curadoria e status
// =====================================================================
// O que o back-end tem hoje: só GET /cursos (cursos PUBLICADOS, paginados, sem aulas) e
// POST /cursos. Todo o resto (editar, enviar para revisão, aprovar, rejeitar) é simulado
// aqui, guardado no navegador (localStorage). Quando o back criar essas rotas, a troca
// acontece só neste arquivo; as telas continuam iguais.

import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, catchError, delay, map, of } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { SIMULACAO_GESTAO } from './gestao.config';
import { ALIAS_DE_ID, CURSOS_EXEMPLO } from './gestao.exemplos';
import { CursoGestao, DadosEdicao, EventoHistorico, ultimaDecisao } from './gestao.models';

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
    const local = this.lerLocais().find((c) => c.id === idReal);
    if (local) return of(local).pipe(delay(200));

    // TODO(BE): falta o back-end: GET /cursos/{id}. Hoje procuramos o curso na lista de publicados.
    return this.publicadosDoBack().pipe(
      map((lista) => {
        const achado = lista.find((c) => c.id === idReal);
        if (!achado) {
          throw new HttpErrorResponse({ status: 404, statusText: 'Not Found', url: `${API_URL}/cursos/${id}` });
        }
        return achado;
      }),
    );
  }

  /** Cursos esperando a curadoria, do mais antigo para o mais novo. */
  filaDeRevisao(): Observable<CursoGestao[]> {
    // TODO(BE): falta o back-end: listar cursos por status (ex.: GET /cursos?status=EM_REVISAO, só admin).
    const fila = this.lerLocais()
      .filter((c) => c.status === 'EM_REVISAO')
      .sort((a, b) => (a.enviadoEm ?? '').localeCompare(b.enviadoEm ?? ''));
    return of(fila).pipe(delay(300));
  }

  /** Cursos que já passaram pela curadoria (aprovados ou rejeitados), os mais recentes primeiro. */
  avaliados(): Observable<CursoGestao[]> {
    const quando = (c: CursoGestao) => ultimaDecisao(c)?.em ?? '';
    const lista = this.lerLocais()
      .filter((c) => quando(c) !== '')
      .sort((a, b) => quando(b).localeCompare(quando(a)));
    return of(lista).pipe(delay(300));
  }

  // ---------------------------------------------------------------
  // Ações
  // ---------------------------------------------------------------

  /**
   * O instrutor envia as alterações do curso e ele volta para a fila de curadoria.
   * TODO(BE): falta o back-end: PUT /cursos/{id} (editar) e uma rota para enviar à revisão
   * (ex.: POST /cursos/{id}/enviar-revisao). Hoje o curso é gravado no navegador.
   */
  enviarAlteracoes(id: string, dados: DadosEdicao): Observable<CursoGestao> {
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
    // TODO(BE): falta o back-end: aprovar curso (ex.: POST /cursos/{id}/aprovar, só ADMIN).
    return this.decidir(id, 'PUBLICADO', this.evento('APROVADO', this.nomeDoUsuario()));
  }

  /** A curadoria rejeita o curso, com o motivo que o instrutor vai ler. */
  rejeitar(id: string, motivo: string): Observable<CursoGestao> {
    // TODO(BE): falta o back-end: rejeitar curso com motivo (ex.: POST /cursos/{id}/rejeitar, só ADMIN).
    return this.decidir(id, 'REJEITADO', { ...this.evento('REJEITADO', this.nomeDoUsuario()), motivo: motivo.trim() });
  }

  // ---------------------------------------------------------------
  // Internos
  // ---------------------------------------------------------------

  private decidir(id: string, status: 'PUBLICADO' | 'REJEITADO', evento: EventoHistorico): Observable<CursoGestao> {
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

