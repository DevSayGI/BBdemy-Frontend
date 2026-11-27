import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { HomeDataService } from '../home-data.service';
import { CursoDoProfessor, StatusCurso } from '../home.models';

type Estado = { carregando: true } | { carregando: false; cursos: CursoDoProfessor[] | null };

export const STATUS_CURSO: Record<StatusCurso, { rotulo: string; classe: string }> = {
  PUBLICADO: { rotulo: 'Publicado', classe: 'chip-sucesso' },
  EM_REVISAO: { rotulo: 'Em revisão (curadoria)', classe: 'chip-aviso' },
  RASCUNHO: { rotulo: 'Em elaboração', classe: 'chip-neutro' },
  REJEITADO: { rotulo: 'Ajustes solicitados', classe: 'chip-erro' },
};

@Component({
  selector: 'app-home-professor',
  imports: [RouterLink, DecimalPipe, NgTemplateOutlet],
  templateUrl: './home-professor.component.html',
  styleUrl: './home-professor.component.css',
})
export class HomeProfessorComponent {
  private readonly dados = inject(HomeDataService);
  protected readonly usuario = inject(AuthService).usuario;
  protected readonly primeiroNome = computed(() => this.usuario()?.nome.split(' ')[0] ?? '');
  protected infoStatus(s: StatusCurso): { rotulo: string; classe: string } {
    return STATUS_CURSO[s];
  }

  protected readonly estado = toSignal(
    this.dados.cursosDoProfessor().pipe(
      map((cursos): Estado => ({ carregando: false, cursos })),
      catchError(() => of<Estado>({ carregando: false, cursos: null })),
      startWith<Estado>({ carregando: true }),
    ),
    { requireSync: true },
  );

  /** FE-20: saldo de pontos acumulados. */
  protected readonly pontos = signal(0);
  protected readonly pontosEstado = signal<'carregando' | 'pronto' | 'erro'>('carregando');

  constructor() {
    this.carregarPontos();
  }

  protected carregarPontos(): void {
    this.pontosEstado.set('carregando');
    this.dados.saldoPontos().subscribe({
      next: (saldo) => {
        this.pontos.set(saldo);
        this.pontosEstado.set('pronto');
      },
      error: () => this.pontosEstado.set('erro'),
    });
  }

  protected readonly publicados = computed(() => this.filtrar('PUBLICADO'));
  protected readonly emAndamento = computed(() =>
    this.filtrar('RASCUNHO', 'EM_REVISAO', 'REJEITADO'),
  );

  private filtrar(...s: StatusCurso[]): CursoDoProfessor[] {
    const e = this.estado();
    return !e.carregando && e.cursos ? e.cursos.filter((c) => s.includes(c.status)) : [];
  }
}
