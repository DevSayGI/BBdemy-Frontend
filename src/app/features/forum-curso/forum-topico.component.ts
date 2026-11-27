import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import {
  RESPOSTA_MINIMA,
  Resposta,
  TEXTO_MAXIMO,
  TEXTO_MINIMO,
  TITULO_MAXIMO,
  TITULO_MINIMO,
  Topico,
} from './forum.models';
import { ForumService } from './forum.service';
import type { AreaForum } from './forum-lista.component';

type Estado = 'carregando' | 'pronto' | 'nao-encontrado' | 'erro';

/**
 * FE-12A · Pergunta e respostas   (rotas /aluno|professor|admin/cursos/:id/forum/:topicoId)
 *
 * Mostra a pergunta, as respostas e o campo para responder. Quem pode o quê:
 *   - quem tem acesso ao fórum (aluno inscrito, instrutor do curso, admin): responder;
 *   - autor: editar e excluir a própria pergunta/resposta e marcar a pergunta como resolvida;
 *   - instrutor e admin: marcar resposta oficial e moderar (resolver e excluir qualquer item).
 * O servidor valida essas permissões; a tela só mostra os botões que a pessoa pode usar.
 */
@Component({
  selector: 'app-forum-topico',
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './forum-topico.component.html',
  styleUrl: './forum-topico.component.css',
})
export class ForumTopicoComponent {
  private readonly forum = inject(ForumService);
  private readonly usuario = inject(AuthService).usuario;
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute).snapshot;

  protected readonly cursoId = this.rota.paramMap.get('id') ?? '';
  protected readonly topicoId = this.rota.paramMap.get('topicoId') ?? '';
  protected readonly area: AreaForum = this.rota.data['area'] ?? 'aluno';
  protected readonly voltarPara = [`/${this.area}/cursos`, this.cursoId, 'forum'];

  protected readonly estado = signal<Estado>('carregando');
  protected readonly topico = signal<Topico | null>(null);
  protected readonly enviando = signal(false);
  protected readonly erroAcao = signal<string | null>(null);
  /** Item que está esperando confirmação de exclusão: "topico" ou "resposta:<id>". */
  protected readonly confirmando = signal<string | null>(null);
  /** Item em edição: "topico" ou "resposta:<id>". */
  protected readonly editando = signal<string | null>(null);

  protected readonly resposta = inject(NonNullableFormBuilder).control('', [Validators.required, Validators.minLength(RESPOSTA_MINIMA), Validators.maxLength(TEXTO_MAXIMO)]);
  protected readonly respostaMinima = RESPOSTA_MINIMA;

  protected readonly edicaoTitulo = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(TITULO_MINIMO), Validators.maxLength(TITULO_MAXIMO)] });
  protected readonly edicaoTexto = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(TEXTO_MINIMO), Validators.maxLength(TEXTO_MAXIMO)] });
  protected readonly edicaoResposta = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(RESPOSTA_MINIMA), Validators.maxLength(TEXTO_MAXIMO)] });
  protected readonly limites = { TITULO_MINIMO, TEXTO_MINIMO, RESPOSTA_MINIMA };

  /** Instrutor e admin moderam o fórum. */
  protected readonly moderador = computed(() => {
    const perfil = this.usuario()?.perfil;
    return perfil === 'PROFESSOR' || perfil === 'ADMIN';
  });

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.estado.set('carregando');
    this.forum.obter(this.cursoId, this.topicoId).subscribe({
      next: (topico) => {
        this.topico.set(topico);
        this.estado.set('pronto');
      },
      error: (erro: unknown) =>
        this.estado.set(erro instanceof HttpErrorResponse && erro.status === 404 ? 'nao-encontrado' : 'erro'),
    });
  }

  /** Pode excluir/resolver quem escreveu ou quem modera. */
  protected podeAlterar(autorId: string): boolean {
    return this.moderador() || this.usuario()?.id === autorId;
  }

  /** Só quem escreveu edita o próprio texto. */
  protected ehAutor(autorId: string): boolean {
    return this.usuario()?.id === autorId;
  }

  protected responder(): void {
    this.erroAcao.set(null);
    if (this.resposta.invalid) {
      this.resposta.markAsTouched();
      return;
    }
    this.enviando.set(true);
    this.forum.responder(this.cursoId, this.topicoId, this.resposta.value).subscribe({
      next: (topico) => {
        this.topico.set(topico);
        this.resposta.reset('');
        this.enviando.set(false);
      },
      error: (e: unknown) => {
        this.enviando.set(false);
        this.erroAcao.set(this.mensagemDeErro(e, 'Não foi possível enviar a resposta. Tente novamente em instantes.'));
      },
    });
  }

  protected alternarResolvido(): void {
    this.atualizar(this.forum.alternarResolvido(this.cursoId, this.topicoId));
  }

  protected marcarOficial(respostaId: string): void {
    this.atualizar(this.forum.marcarOficial(this.cursoId, this.topicoId, respostaId));
  }

  protected pedirConfirmacao(chave: string): void {
    this.confirmando.set(chave);
    this.editando.set(null);
    this.erroAcao.set(null);
  }

  protected cancelar(): void {
    this.confirmando.set(null);
  }

  protected excluirResposta(respostaId: string): void {
    this.confirmando.set(null);
    this.atualizar(this.forum.removerResposta(this.cursoId, this.topicoId, respostaId));
  }

  protected excluirTopico(): void {
    this.confirmando.set(null);
    this.forum.removerTopico(this.cursoId, this.topicoId).subscribe({
      next: () => void this.router.navigate(this.voltarPara),
      error: (e: unknown) => this.erroAcao.set(this.mensagemDeErro(e, 'Não foi possível excluir a pergunta.')),
    });
  }

  // ---- edição ----

  protected editarTopico(t: Topico): void {
    this.edicaoTitulo.setValue(t.titulo);
    this.edicaoTexto.setValue(t.texto);
    this.abrirEdicao('topico');
  }

  protected editarResposta(r: Resposta): void {
    this.edicaoResposta.setValue(r.texto);
    this.abrirEdicao(`resposta:${r.id}`);
  }

  protected cancelarEdicao(): void {
    this.editando.set(null);
    this.erroAcao.set(null);
  }

  protected salvarTopico(): void {
    if (this.edicaoTitulo.invalid || this.edicaoTexto.invalid) {
      this.edicaoTitulo.markAsTouched();
      this.edicaoTexto.markAsTouched();
      return;
    }
    this.atualizar(
      this.forum.editarTopico(this.cursoId, this.topicoId, { titulo: this.edicaoTitulo.value, texto: this.edicaoTexto.value }),
      () => this.editando.set(null),
    );
  }

  protected salvarResposta(respostaId: string): void {
    if (this.edicaoResposta.invalid) {
      this.edicaoResposta.markAsTouched();
      return;
    }
    this.atualizar(
      this.forum.editarResposta(this.cursoId, this.topicoId, respostaId, this.edicaoResposta.value),
      () => this.editando.set(null),
    );
  }

  private abrirEdicao(chave: string): void {
    this.editando.set(chave);
    this.confirmando.set(null);
    this.erroAcao.set(null);
  }

  private atualizar(chamada$: Observable<Topico>, aoConcluir?: () => void): void {
    this.erroAcao.set(null);
    chamada$.subscribe({
      next: (topico) => {
        this.topico.set(topico);
        aoConcluir?.();
      },
      error: (e: unknown) => this.erroAcao.set(this.mensagemDeErro(e, 'Não foi possível concluir a ação. Tente novamente em instantes.')),
    });
  }

  private mensagemDeErro(e: unknown, padrao: string): string {
    if (e instanceof HttpErrorResponse && e.status === 403) return 'Você não tem permissão para esta ação.';
    if (e instanceof Error && e.message.startsWith('Você não tem permissão')) return e.message;
    return padrao;
  }
}
