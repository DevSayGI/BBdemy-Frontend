import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AprendizadoService } from './aprendizado.service';
import { Recomendacao } from './aprendizado.models';
@Component({
  selector: 'app-recomendacoes',
  imports: [RouterLink],
  styleUrl: './aprendizado.css',
  template: `
    <section class="secao" aria-labelledby="titulo-recomendacoes">
      <div class="secao-cabecalho">
        <div>
          <span class="eyebrow">SEU PRÓXIMO PASSO</span>
          <h2 id="titulo-recomendacoes">Recomendados para você</h2>
        </div>
        <a class="btn btn-texto" routerLink="/aluno/catalogo">Explorar catálogo →</a>
      </div>
      @if (carregando()) {
        <p class="vazio" role="status">Buscando recomendações…</p>
      } @else if (erro()) {
        <div class="alerta alerta-erro" role="alert">
          Não foi possível carregar recomendações.<button
            class="btn btn-contorno btn-sm"
            (click)="carregar()"
          >
            Tentar novamente
          </button>
        </div>
      } @else {
        <div class="grade-cursos">
          @for (r of cursos(); track r.id; let i = $index) {
            <article class="card curso-card">
              <div class="capa capa-{{ (i % 3) + 1 }}">{{ r.titulo }}</div>
              <span class="chip">{{ r.categoria }}</span>
              <h3>{{ r.titulo }}</h3>
              <p class="motivo">✦ {{ r.motivo }}</p>
              <a class="btn btn-contorno" [routerLink]="['/aluno/cursos', r.id]"
                >Conhecer curso →</a
              >
            </article>
          } @empty {
            <div class="card vazio">Novas recomendações aparecerão aqui conforme você aprende.</div>
          }
        </div>
      }
    </section>
  `,
})
export class RecomendacoesComponent {
  private readonly dados = inject(AprendizadoService);
  protected readonly cursos = signal<Recomendacao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);
  constructor() {
    this.carregar();
  }
  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(false);
    this.dados.recomendacoes().subscribe({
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
