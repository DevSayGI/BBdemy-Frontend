import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { RESPOSTA_MINIMA, TEXTO_MAXIMO, Topico } from './forum.models';
import { ForumService } from './forum.service';

type Estado = 'carregando' | 'pronto' | 'nao-encontrado' | 'erro';

/**
 * FE-12A · Pergunta e respostas   (rotas .../cursos/:id/forum/:topicoId)
 *
 * Mostra a pergunta, as respostas e o campo para responder. Quem pode o quê:
 *   - qualquer pessoa logada: responder;
 *   - autor da pergunta: marcar como resolvida e excluir a própria pergunta/resposta;
 *   - instrutor e admin: marcar resposta oficial e moderar (resolver e excluir qualquer item).
 * TODO(BE): falta o back-end: o servidor é quem deve validar essas permissões.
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
  protected readonly area: 'aluno' | 'professor' = this.rota.data['area'] ?? 'aluno';
  protected readonly voltarPara = [`/${this.area}/cursos`, this.cursoId, 'forum'];

  protected readonly estado = signal<Estado>('carregando');
  protected readonly topico = signal<Topico | null>(null);
  protected readonly enviando = signal(false);
  protected readonly erroAcao = signal<string | null>(null);
  /** Item que está esperando confirmação de exclusão: "topico" ou "resposta:<id>". */
  protected readonly confirmando = signal<string | null>(null);

  protected readonly resposta = inject(NonNullableFormBuilder).control('', [Validators.required, Validators.minLength(RESPOSTA_MINIMA), Validators.maxLength(TEXTO_MAXIMO)]);
  protected readonly respostaMinima = RESPOSTA_MINIMA;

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

  /** Pode alterar o item quem escreveu ou quem modera. */
  protected podeAlterar(autorId: string): boolean {
    return this.moderador() || this.usuario()?.id === autorId;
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
      error: () => {
        this.enviando.set(false);
        this.erroAcao.set('Não foi possível enviar a resposta. Tente novamente em instantes.');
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
      error: () => this.erroAcao.set('Não foi possível excluir a pergunta.'),
    });
  }

  private atualizar(chamada$: Observable<Topico>): void {
    this.erroAcao.set(null);
    chamada$.subscribe({
      next: (topico) => this.topico.set(topico),
      error: () => this.erroAcao.set('Não foi possível concluir a ação. Tente novamente em instantes.'),
    });
  }
}
