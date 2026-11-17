// =====================================================================
// FE-7 · Página de detalhes do curso (rota /aluno/cursos/:id)
// =====================================================================
// - Mostra as informações, as aulas e os materiais do curso.
// - "Iniciar curso" inscreve o aluno e abre a primeira aula.
// - Só depois de iniciar o aluno consegue abrir as aulas.

import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { CursoDataService } from '../curso-data.service';
import { Aula, CursoDetalhe, Material, TipoMaterial } from '../curso.models';

type Estado = 'carregando' | 'pronto' | 'nao-encontrado' | 'erro';

export const ROTULO_MATERIAL: Record<TipoMaterial, string> = {
  PDF: 'PDF',
  PLANILHA: 'Planilha',
  APRESENTACAO: 'Apresentação',
  LINK: 'Link',
};

@Component({
  selector: 'app-curso-detalhe',
  imports: [RouterLink],
  templateUrl: './curso-detalhe.component.html',
  styleUrl: './curso-detalhe.component.css',
})
export class CursoDetalheComponent {
  private readonly dados = inject(CursoDataService);
  private readonly router = inject(Router);

  /** Parâmetro da rota (via withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly rotuloMaterial = ROTULO_MATERIAL;
  protected readonly estado = signal<Estado>('carregando');
  protected readonly curso = signal<CursoDetalhe | null>(null);
  protected readonly aulaAberta = signal<Aula | null>(null);
  protected readonly iniciando = signal(false);
  protected readonly erroAoIniciar = signal(false);

  protected readonly duracaoTotal = computed(() =>
    (this.curso()?.aulas ?? []).reduce((total, aula) => total + (aula.duracaoMin ?? 0), 0),
  );
  protected readonly materiaisGerais = computed(() =>
    (this.curso()?.materiais ?? []).filter((m) => m.aulaId === null),
  );
  protected readonly materiaisDaAula = computed<Material[]>(() => {
    const aula = this.aulaAberta();
    return aula ? (this.curso()?.materiais ?? []).filter((m) => m.aulaId === aula.id) : [];
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.carregar(id));
    });
  }

  protected carregar(id: string = this.id()): void {
    this.estado.set('carregando');
    this.aulaAberta.set(null);
    this.dados.obter(id).subscribe({
      next: (curso) => {
        this.curso.set(curso);
        // Curso que ainda não foi publicado não aparece para o aluno.
        this.estado.set(curso.status === 'PUBLICADO' ? 'pronto' : 'nao-encontrado');
      },
      error: (e: unknown) =>
        this.estado.set(
          e instanceof HttpErrorResponse && e.status === 404 ? 'nao-encontrado' : 'erro',
        ),
    });
  }

  protected iniciar(): void {
    const curso = this.curso();
    if (!curso || this.iniciando()) return;

    this.iniciando.set(true);
    this.erroAoIniciar.set(false);
    this.dados.iniciar(curso.id).subscribe({
      next: () => {
        this.curso.set({ ...curso, iniciado: true });
        void this.router.navigate(['/aluno/cursos', curso.id, 'aulas']);
        this.iniciando.set(false);
      },
      error: () => {
        this.erroAoIniciar.set(true);
        this.iniciando.set(false);
      },
    });
  }

  protected continuar(): void {
    void this.router.navigate(['/aluno/cursos', this.id(), 'aulas']);
  }

  protected abrirAula(aula: Aula): void {
    void this.router.navigate(['/aluno/cursos', this.id(), 'aulas'], {
      queryParams: { aula: aula.id },
    });
  }
}
