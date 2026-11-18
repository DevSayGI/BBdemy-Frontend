import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AprendizadoService } from './aprendizado.service';
import { CursoAprendizado } from './aprendizado.models';
import { ProgressoComponent } from './progresso.component';
import { RecomendacoesComponent } from './recomendacoes.component';
@Component({
  selector: 'app-acompanhamento',
  imports: [DatePipe, RouterLink, ProgressoComponent, RecomendacoesComponent],
  templateUrl: './acompanhamento.component.html',
  styleUrl: './aprendizado.css',
})
export class AcompanhamentoComponent {
  protected readonly dados = inject(AprendizadoService);
  protected readonly cursos = signal<CursoAprendizado[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);
  protected readonly filtro = signal<'todos' | 'andamento' | 'concluidos'>('todos');
  protected readonly emAndamento = computed(() =>
    this.cursos().filter((c) => c.progresso.percentual < 100),
  );
  protected readonly concluidos = computed(() =>
    this.cursos().filter((c) => c.progresso.percentual === 100),
  );
  protected readonly totalAulas = computed(() =>
    this.cursos().reduce((s, c) => s + c.progresso.aulasConcluidas.length, 0),
  );
  protected readonly filtrados = computed(() =>
    this.filtro() === 'andamento'
      ? this.emAndamento()
      : this.filtro() === 'concluidos'
        ? this.concluidos()
        : this.cursos(),
  );
  constructor() {
    this.carregar();
  }
  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(false);
    this.dados.historico().subscribe({
      next: (cursos) => {
        this.cursos.set(cursos);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }
}
