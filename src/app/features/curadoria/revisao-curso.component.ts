import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { CLASSE_STATUS, CursoGestao, ROTULO_STATUS, ultimaDecisao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService, ehNaoEncontrado } from '../gestao-cursos/gestao-cursos.service';
import { CursosSemelhantesComponent } from '../cursos/semelhantes/cursos-semelhantes.component';
import { MOTIVO_MINIMO } from './fila-curadoria.component';

type Estado = 'carregando' | 'pronto' | 'nao-encontrado' | 'erro';

/**
 * FE-11 · Painel de curadoria — revisão de um curso   (rota /admin/moderacao/:id)
 *
 * O curador lê tudo o que o instrutor enviou (descrição, aulas e materiais) e decide:
 * aprovar (o curso é publicado) ou rejeitar (com motivo obrigatório).
 */
@Component({
  selector: 'app-revisao-curso',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, CursosSemelhantesComponent],
  templateUrl: './revisao-curso.component.html',
  styleUrl: './revisao-curso.component.css',
})
export class RevisaoCursoComponent {
  private readonly cursos = inject(GestaoCursosService);
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly estado = signal<Estado>('carregando');
  protected readonly curso = signal<CursoGestao | null>(null);
  protected readonly processando = signal(false);
  protected readonly erroAcao = signal<string | null>(null);
  protected readonly modo = signal<'decidir' | 'rejeitar'>('decidir');

  protected readonly motivo = inject(NonNullableFormBuilder).control('', [Validators.required, Validators.minLength(MOTIVO_MINIMO)]);
  protected readonly motivoMinimo = MOTIVO_MINIMO;

  protected readonly rotulo = ROTULO_STATUS;
  protected readonly classeStatus = CLASSE_STATUS;
  protected readonly decisao = ultimaDecisao;

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.estado.set('carregando');
    this.cursos.obter(this.id).subscribe({
      next: (curso) => {
        this.curso.set(curso);
        this.estado.set('pronto');
      },
      error: (erro: unknown) => this.estado.set(ehNaoEncontrado(erro) ? 'nao-encontrado' : 'erro'),
    });
  }

  protected aprovar(): void {
    this.processar(this.cursos.aprovar(this.id));
  }

  protected abrirRejeicao(): void {
    this.modo.set('rejeitar');
    this.erroAcao.set(null);
  }

  protected cancelarRejeicao(): void {
    this.modo.set('decidir');
    this.motivo.reset('');
  }

  protected rejeitar(): void {
    if (this.motivo.invalid) {
      this.motivo.markAsTouched();
      return;
    }
    this.processar(this.cursos.rejeitar(this.id, this.motivo.value));
  }

  private processar(chamada$: ReturnType<GestaoCursosService['aprovar']>): void {
    this.processando.set(true);
    this.erroAcao.set(null);
    chamada$.subscribe({
      next: (curso) => {
        this.curso.set(curso);
        this.processando.set(false);
        this.modo.set('decidir');
      },
      error: () => {
        this.processando.set(false);
        this.erroAcao.set('Não foi possível concluir a ação. Tente novamente em instantes.');
      },
    });
  }
}
