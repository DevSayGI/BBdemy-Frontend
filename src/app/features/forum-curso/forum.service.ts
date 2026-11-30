// =====================================================================
// Fórum do curso — acesso aos dados
// =====================================================================
// Com SIMULACAO_GESTAO.forum = true (segue USE_MOCK_API) tudo é simulado e guardado no navegador
// (localStorage), separado por curso. Com false usa o back-end:
//   GET  /cursos/{id}/forum/topicos                      lista        POST   mesmo caminho   cria
//   (um tópico só é aberto a partir da lista)                         PUT    /topicos/{t}    edita
//   DELETE /cursos/{id}/forum/topicos/{t}                exclui
//   PATCH  /cursos/{id}/forum/topicos/{t}/resolvido        { resolvido }
//   POST /cursos/{id}/forum/topicos/{t}/respostas        { texto }
//   PUT/DELETE /cursos/{id}/forum/topicos/{t}/respostas/{r}          edita / exclui
//   PATCH  /cursos/{id}/forum/topicos/{t}/respostas/{r}/oficial        { oficial }
// As permissões valem no servidor; a tela só esconde o que a pessoa não pode fazer.

import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, defer, delay, map, of, switchMap, throwError } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { SIMULACAO_GESTAO } from '../gestao-cursos/gestao.config';
import { idOriginal } from '../cursos/semelhantes/semelhantes.service';
import { NovaPergunta, Resposta, Topico } from './forum.models';

const CHAVE_FORUM = 'bbdemy.forum';

type Armazem = Record<string, Topico[]>;

function gerarId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Perguntas de exemplo que aparecem na primeira vez que o fórum de um curso é aberto. */
function exemplos(cursoId: string): Topico[] {
  return [
    {
      id: `${cursoId}-t1`,
      cursoId,
      titulo: 'Como preparo o ambiente antes da primeira aula?',
      texto: 'Preciso instalar algo antes de começar? Tentei seguir o material de apoio, mas fiquei na dúvida sobre as versões.',
      autorId: 'exemplo-marina',
      autorNome: 'Marina Duarte',
      autorPerfil: 'ALUNO',
      em: '2026-10-12T14:20:00.000Z',
      resolvido: true,
      respostas: [
        {
          id: `${cursoId}-r1`,
          autorId: 'exemplo-instrutor',
          autorNome: 'Instrutor do curso',
          autorPerfil: 'PROFESSOR',
          texto: 'Use a versão indicada no material de apoio e siga o passo a passo da aula 2. Qualquer erro na instalação, me conte aqui.',
          em: '2026-10-12T16:05:00.000Z',
          oficial: true,
        },
      ],
    },
    {
      id: `${cursoId}-t2`,
      cursoId,
      titulo: 'Posso entregar o exercício final fora do prazo?',
      texto: 'Estou com a agenda cheia nesta semana. Existe alguma tolerância para a entrega do exercício final?',
      autorId: 'exemplo-bruno',
      autorNome: 'Bruno Tavares',
      autorPerfil: 'ALUNO',
      em: '2026-10-15T09:40:00.000Z',
      resolvido: false,
      respostas: [],
    },
  ];
}

@Injectable({ providedIn: 'root' })
export class ForumService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  /** Perguntas do curso, com atividade mais recente primeiro. */
  listar(cursoId: string): Observable<Topico[]> {
    if (!SIMULACAO_GESTAO.forum) return this.http.get<Topico[]>(this.base(cursoId));
    const atividade = (t: Topico) => t.respostas.at(-1)?.em ?? t.em;
    const lista = [...this.topicos(cursoId)].sort((a, b) => atividade(b).localeCompare(atividade(a)));
    return of(lista).pipe(delay(250));
  }

  obter(cursoId: string, topicoId: string): Observable<Topico> {
    // O back tem a lista do curso, mas não "um tópico só": abre o tópico a partir da lista.
    if (!SIMULACAO_GESTAO.forum) {
      return this.http.get<Topico[]>(this.base(cursoId)).pipe(
        map((lista) => {
          const topico = lista.find((t) => t.id === topicoId);
          if (!topico) throw naoEncontrado(`${cursoId}/${topicoId}`);
          return topico;
        }),
      );
    }
    return defer(() => {
      const topico = this.topicos(cursoId).find((t) => t.id === topicoId);
      if (!topico) return throwError(() => naoEncontrado(`${cursoId}/${topicoId}`));
      return of(topico).pipe(delay(200));
    });
  }

  criar(cursoId: string, dados: NovaPergunta): Observable<Topico> {
    if (!SIMULACAO_GESTAO.forum) {
      return this.http.post<Topico>(this.base(cursoId), { titulo: dados.titulo.trim(), texto: dados.texto.trim() });
    }
    return defer(() => {
      const eu = this.usuarioLogado();
      const topico: Topico = {
        id: gerarId(),
        cursoId,
        titulo: dados.titulo.trim(),
        texto: dados.texto.trim(),
        autorId: eu.id,
        autorNome: eu.nome,
        autorPerfil: eu.perfil,
        em: new Date().toISOString(),
        resolvido: false,
        respostas: [],
      };
      this.gravar(cursoId, [topico, ...this.topicos(cursoId)]);
      return of(topico).pipe(delay(250));
    });
  }

  responder(cursoId: string, topicoId: string, texto: string): Observable<Topico> {
    if (!SIMULACAO_GESTAO.forum) {
      return this.http.post<Topico>(`${this.topico(cursoId, topicoId)}/respostas`, { texto: texto.trim() });
    }
    return this.alterar(cursoId, topicoId, (t) => {
      const eu = this.usuarioLogado();
      const resposta: Resposta = {
        id: gerarId(),
        autorId: eu.id,
        autorNome: eu.nome,
        autorPerfil: eu.perfil,
        texto: texto.trim(),
        em: new Date().toISOString(),
        oficial: false,
      };
      return { ...t, respostas: [...t.respostas, resposta] };
    });
  }

  /** Marca a pergunta como resolvida ou a reabre. Quem pode: o autor da pergunta ou o instrutor. */
  alternarResolvido(cursoId: string, topicoId: string): Observable<Topico> {
    if (!SIMULACAO_GESTAO.forum) {
      return this.obter(cursoId, topicoId).pipe(
        switchMap((t) => this.http.patch<Topico>(`${this.topico(cursoId, topicoId)}/resolvido`, { resolvido: !t.resolvido })),
      );
    }
    return this.alterar(cursoId, topicoId, (t) => {
      this.exigir(this.ehModerador() || t.autorId === this.usuarioLogado().id);
      return { ...t, resolvido: !t.resolvido };
    });
  }

  /** Só o instrutor marca uma resposta como oficial (isso também resolve a pergunta). */
  marcarOficial(cursoId: string, topicoId: string, respostaId: string): Observable<Topico> {
    if (!SIMULACAO_GESTAO.forum) {
      return this.obter(cursoId, topicoId).pipe(
        switchMap((t) => {
          const jaEra = t.respostas.find((r) => r.id === respostaId)?.oficial ?? false;
          return this.http.patch<Topico>(`${this.resposta(cursoId, topicoId, respostaId)}/oficial`, { oficial: !jaEra });
        }),
      );
    }
    return this.alterar(cursoId, topicoId, (t) => {
      this.exigir(this.ehModerador());
      const jaEra = t.respostas.find((r) => r.id === respostaId)?.oficial ?? false;
      const respostas = t.respostas.map((r) => ({ ...r, oficial: r.id === respostaId ? !jaEra : false }));
      return { ...t, respostas, resolvido: respostas.some((r) => r.oficial) || t.resolvido };
    });
  }

  removerResposta(cursoId: string, topicoId: string, respostaId: string): Observable<Topico> {
    if (!SIMULACAO_GESTAO.forum) return this.http.delete<Topico>(this.resposta(cursoId, topicoId, respostaId));
    return this.alterar(cursoId, topicoId, (t) => {
      const resposta = t.respostas.find((r) => r.id === respostaId);
      this.exigir(!!resposta && (this.ehModerador() || resposta.autorId === this.usuarioLogado().id));
      return { ...t, respostas: t.respostas.filter((r) => r.id !== respostaId) };
    });
  }

  removerTopico(cursoId: string, topicoId: string): Observable<void> {
    if (!SIMULACAO_GESTAO.forum) return this.http.delete<void>(this.topico(cursoId, topicoId));
    return defer(() => {
      const topico = this.topicos(cursoId).find((t) => t.id === topicoId);
      this.exigir(!!topico && (this.ehModerador() || topico.autorId === this.usuarioLogado().id));
      this.gravar(cursoId, this.topicos(cursoId).filter((t) => t.id !== topicoId));
      return of(undefined).pipe(delay(200));
    });
  }

  /** Edita título e texto da pergunta. Só quem escreveu pode editar. */
  editarTopico(cursoId: string, topicoId: string, dados: NovaPergunta): Observable<Topico> {
    const corpo = { titulo: dados.titulo.trim(), texto: dados.texto.trim() };
    if (!SIMULACAO_GESTAO.forum) return this.http.put<Topico>(this.topico(cursoId, topicoId), corpo);
    return this.alterar(cursoId, topicoId, (t) => {
      this.exigir(t.autorId === this.usuarioLogado().id);
      return { ...t, ...corpo, editadoEm: new Date().toISOString() };
    });
  }

  /** Edita o texto de uma resposta. Só quem escreveu pode editar. */
  editarResposta(cursoId: string, topicoId: string, respostaId: string, texto: string): Observable<Topico> {
    if (!SIMULACAO_GESTAO.forum) {
      return this.http.put<Topico>(this.resposta(cursoId, topicoId, respostaId), { texto: texto.trim() });
    }
    return this.alterar(cursoId, topicoId, (t) => {
      const resposta = t.respostas.find((r) => r.id === respostaId);
      this.exigir(!!resposta && resposta.autorId === this.usuarioLogado().id);
      return {
        ...t,
        respostas: t.respostas.map((r) => (r.id === respostaId ? { ...r, texto: texto.trim(), editadoEm: new Date().toISOString() } : r)),
      };
    });
  }

  // ---------------------------------------------------------------
  // Internos
  // ---------------------------------------------------------------

  private base(cursoId: string): string {
    return `${API_URL}/cursos/${encodeURIComponent(cursoId)}/forum/topicos`;
  }
  private topico(cursoId: string, topicoId: string): string {
    return `${this.base(cursoId)}/${encodeURIComponent(topicoId)}`;
  }
  private resposta(cursoId: string, topicoId: string, respostaId: string): string {
    return `${this.topico(cursoId, topicoId)}/respostas/${encodeURIComponent(respostaId)}`;
  }

  private alterar(cursoId: string, topicoId: string, mudar: (t: Topico) => Topico): Observable<Topico> {
    return this.obter(cursoId, topicoId).pipe(
      map((atual) => {
        const novo = mudar(atual);
        this.gravar(cursoId, this.topicos(cursoId).map((t) => (t.id === topicoId ? novo : t)));
        return novo;
      }),
    );
  }

  private usuarioLogado() {
    const eu = this.auth.usuario();
    if (!eu) throw new Error('Sessão não identificada.');
    return eu;
  }

  /** Instrutor e admin podem moderar o fórum (resolver, marcar resposta oficial e excluir). */
  private ehModerador(): boolean {
    const perfil = this.auth.usuario()?.perfil;
    return perfil === 'PROFESSOR' || perfil === 'ADMIN';
  }

  private exigir(condicao: boolean): void {
    if (!condicao) throw new Error('Você não tem permissão para esta ação.');
  }

  private lerTudo(): Armazem {
    if (!this.noNavegador) return {};
    try {
      return JSON.parse(localStorage.getItem(CHAVE_FORUM) ?? '{}') as Armazem;
    } catch {
      return {};
    }
  }

  /** Tópicos de um curso. Na primeira vez que o fórum é aberto, entram as perguntas de exemplo. */
  private topicos(cursoIdOriginal: string): Topico[] {
    // Na demonstração, a cópia do curso na Home do professor e o curso do catálogo dividem o mesmo fórum.
    const cursoId = idOriginal(cursoIdOriginal);
    const tudo = this.lerTudo();
    if (tudo[cursoId]) return tudo[cursoId];
    const inicial = exemplos(cursoId);
    this.gravar(cursoId, inicial);
    return inicial;
  }

  private gravar(cursoIdOriginal: string, lista: Topico[]): void {
    if (!this.noNavegador) return;
    const cursoId = idOriginal(cursoIdOriginal);
    try {
      localStorage.setItem(CHAVE_FORUM, JSON.stringify({ ...this.lerTudo(), [cursoId]: lista }));
    } catch {
      /* storage indisponível: a alteração vale só até recarregar a página */
    }
  }
}

function naoEncontrado(url: string): HttpErrorResponse {
  return new HttpErrorResponse({ status: 404, statusText: 'Not Found', url });
}
