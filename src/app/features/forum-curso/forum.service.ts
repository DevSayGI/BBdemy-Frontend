// =====================================================================
// Fórum do curso — acesso aos dados
// =====================================================================
// TODO(BE): falta o back-end: não existe nada de fórum (nem tópicos, nem respostas). Tudo é
// simulado e guardado no navegador (localStorage), separado por curso. Rotas sugeridas:
//   GET  /cursos/{id}/forum/topicos            POST /cursos/{id}/forum/topicos
//   GET  /cursos/{id}/forum/topicos/{topico}   DELETE no mesmo caminho
//   POST /cursos/{id}/forum/topicos/{topico}/respostas   (e DELETE de uma resposta)
//   PATCH em uma resposta para marcar como oficial; PATCH no tópico para resolver/reabrir
// Quando elas existirem, a troca acontece só neste arquivo.

import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, defer, delay, map, of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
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
  private readonly auth = inject(AuthService);
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  /** Perguntas do curso, com atividade mais recente primeiro. */
  listar(cursoId: string): Observable<Topico[]> {
    const atividade = (t: Topico) => t.respostas.at(-1)?.em ?? t.em;
    const lista = [...this.topicos(cursoId)].sort((a, b) => atividade(b).localeCompare(atividade(a)));
    return of(lista).pipe(delay(250));
  }

  obter(cursoId: string, topicoId: string): Observable<Topico> {
    return defer(() => {
      const topico = this.topicos(cursoId).find((t) => t.id === topicoId);
      if (!topico) return throwError(() => naoEncontrado(`${cursoId}/${topicoId}`));
      return of(topico).pipe(delay(200));
    });
  }

  criar(cursoId: string, dados: NovaPergunta): Observable<Topico> {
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
    return this.alterar(cursoId, topicoId, (t) => {
      this.exigir(this.ehModerador() || t.autorId === this.usuarioLogado().id);
      return { ...t, resolvido: !t.resolvido };
    });
  }

  /** Só o instrutor marca uma resposta como oficial (isso também resolve a pergunta). */
  marcarOficial(cursoId: string, topicoId: string, respostaId: string): Observable<Topico> {
    return this.alterar(cursoId, topicoId, (t) => {
      this.exigir(this.ehModerador());
      const jaEra = t.respostas.find((r) => r.id === respostaId)?.oficial ?? false;
      const respostas = t.respostas.map((r) => ({ ...r, oficial: r.id === respostaId ? !jaEra : false }));
      return { ...t, respostas, resolvido: respostas.some((r) => r.oficial) || t.resolvido };
    });
  }

  removerResposta(cursoId: string, topicoId: string, respostaId: string): Observable<Topico> {
    return this.alterar(cursoId, topicoId, (t) => {
      const resposta = t.respostas.find((r) => r.id === respostaId);
      this.exigir(!!resposta && (this.ehModerador() || resposta.autorId === this.usuarioLogado().id));
      return { ...t, respostas: t.respostas.filter((r) => r.id !== respostaId) };
    });
  }

  removerTopico(cursoId: string, topicoId: string): Observable<void> {
    return defer(() => {
      const topico = this.topicos(cursoId).find((t) => t.id === topicoId);
      this.exigir(!!topico && (this.ehModerador() || topico.autorId === this.usuarioLogado().id));
      this.gravar(cursoId, this.topicos(cursoId).filter((t) => t.id !== topicoId));
      return of(undefined).pipe(delay(200));
    });
  }

  // ---------------------------------------------------------------
  // Internos
  // ---------------------------------------------------------------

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
  private topicos(cursoId: string): Topico[] {
    const tudo = this.lerTudo();
    if (tudo[cursoId]) return tudo[cursoId];
    const inicial = exemplos(cursoId);
    this.gravar(cursoId, inicial);
    return inicial;
  }

  private gravar(cursoId: string, lista: Topico[]): void {
    if (!this.noNavegador) return;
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
