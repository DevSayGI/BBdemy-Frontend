import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CLASSE_STATUS, CursoGestao, ROTULO_STATUS, StatusCurso } from '../gestao-cursos/gestao.models';
import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';

type Filtro = 'TODOS' | StatusCurso;

/**
 * FE-12 · Meus cursos e o status de cada um   (rota /professor/cursos)
 *
 * Lista todos os cursos do instrutor com o status da curadoria; de cada um dá para abrir a
 * tela de acompanhamento ou editar.
 */
@Component({
  selector: 'app-meus-cursos-status',
  imports: [DatePipe, RouterLink],
  templateUrl: './meus-cursos-status.component.html',
  styleUrl: './meus-cursos-status.component.css',
})
export class MeusCursosStatusComponent {
  private readonly cursos = inject(GestaoCursosService);

  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);
  protected readonly lista = signal<CursoGestao[]>([]);
  protected readonly filtro = signal<Filtro>('TODOS');

  protected readonly rotulo = ROTULO_STATUS;
  protected readonly classeStatus = CLASSE_STATUS;
  protected readonly filtros: Filtro[] = ['TODOS', 'RASCUNHO', 'EM_REVISAO', 'PUBLICADO', 'REJEITADO'];

  protected readonly visiveis = computed(() => {
    const filtro = this.filtro();
    return filtro === 'TODOS' ? this.lista() : this.lista().filter((c) => c.status === filtro);
  });

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(false);
    this.cursos.meusCursos().subscribe({
      next: (lista) => {
        this.lista.set(lista);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }

  protected contar(filtro: Filtro): number {
    return filtro === 'TODOS' ? this.lista().length : this.lista().filter((c) => c.status === filtro).length;
  }

  protected rotuloFiltro(filtro: Filtro): string {
    return filtro === 'TODOS' ? 'Todos' : ROTULO_STATUS[filtro];
  }
}
