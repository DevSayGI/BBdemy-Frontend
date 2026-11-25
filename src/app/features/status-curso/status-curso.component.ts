import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { CursosSemelhantesComponent } from '../cursos/semelhantes/cursos-semelhantes.component';
import { CLASSE_STATUS, CursoGestao, ROTULO_STATUS, ultimaDecisao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService, ehNaoEncontrado } from '../gestao-cursos/gestao-cursos.service';
import { ROTULO_EVENTO, montarEtapas } from './etapas';

type Estado = 'carregando' | 'pronto' | 'nao-encontrado' | 'sem-permissao' | 'erro';

/**
 * FE-12 · Status do curso para o instrutor   (rota /professor/cursos/:id)
 *
 * Mostra em que ponto da curadoria o curso está (rascunho, em revisão, publicado ou rejeitado),
 * a linha do tempo do que aconteceu e, quando o curso é rejeitado, o motivo escrito pelo curador.
 */
@Component({
  selector: 'app-status-curso',
  imports: [DatePipe, RouterLink, CursosSemelhantesComponent],
  templateUrl: './status-curso.component.html',
  styleUrl: './status-curso.component.css',
})
export class StatusCursoComponent {
  private readonly cursos = inject(GestaoCursosService);
  private readonly usuario = inject(AuthService).usuario;
  private readonly rota = inject(ActivatedRoute).snapshot;

  protected readonly id = this.rota.paramMap.get('id') ?? '';
  protected readonly aviso =
    this.rota.queryParamMap.get('aviso') === 'enviado'
      ? 'Alterações enviadas! O curso entrou na fila da curadoria.'
      : null;

  protected readonly estado = signal<Estado>('carregando');
  protected readonly curso = signal<CursoGestao | null>(null);

  protected readonly rotulo = ROTULO_STATUS;
  protected readonly classeStatus = CLASSE_STATUS;
  protected readonly rotuloEvento = ROTULO_EVENTO;

  protected readonly etapas = computed(() => {
    const curso = this.curso();
    return curso ? montarEtapas(curso.status) : [];
  });
  /** Histórico do mais recente para o mais antigo. */
  protected readonly linhaDoTempo = computed(() => [...(this.curso()?.historico ?? [])].reverse());
  protected readonly decisao = computed(() => {
    const curso = this.curso();
    return curso ? ultimaDecisao(curso) : undefined;
  });

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.estado.set('carregando');
    this.cursos.obter(this.id).subscribe({
      next: (curso) => {
        // TODO(BE): falta o back-end: ele não confere se o usuário é o autor. Esta checagem existe só na tela.
        if (!curso.demo && curso.autorId !== this.usuario()?.id) {
          this.estado.set('sem-permissao');
          return;
        }
        this.curso.set(curso);
        this.estado.set('pronto');
      },
      error: (erro: unknown) => this.estado.set(ehNaoEncontrado(erro) ? 'nao-encontrado' : 'erro'),
    });
  }
}
