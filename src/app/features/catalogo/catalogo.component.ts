// =====================================================================
// FE-5 · Catálogo de cursos — página (rota /aluno/catalogo)
// =====================================================================
// - Carrega os cursos pelo CatalogoDataService (GET /cursos).
// - Guarda os filtros (FE-6) num signal e mantém a URL sincronizada.
// - Mostra estados de carregando / erro / vazio / sem resultado.

import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { CatalogoDataService } from './catalogo-data.service';
import { CursoCatalogo } from './catalogo.models';
import {
  FiltrosCatalogo,
  FILTROS_PADRAO,
  extrairCategorias,
  filtrarCursos,
  filtrosParaQueryParams,
  queryParamsParaFiltros,
} from './filtros/catalogo-filtros';
import { FiltrosCatalogoComponent } from './filtros/filtros-catalogo.component';

type Estado = 'carregando' | 'pronto' | 'erro';

@Component({
  selector: 'app-catalogo',
  imports: [RouterLink, FiltrosCatalogoComponent],
  templateUrl: './catalogo.component.html',
  styleUrl: './catalogo.component.css',
})
export class CatalogoComponent {
  private readonly dados = inject(CatalogoDataService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  protected readonly estado = signal<Estado>('carregando');
  private readonly cursos = signal<CursoCatalogo[]>([]);

  // Os filtros começam do que está na URL (ex: ?q=python), senão do padrão.
  protected readonly filtros = signal<FiltrosCatalogo>(
    queryParamsParaFiltros((chave) => this.rota.snapshot.queryParamMap.get(chave)),
  );

  protected readonly categorias = computed(() => extrairCategorias(this.cursos()));

  // Recalcula sozinho sempre que a lista ou os filtros mudam.
  protected readonly visiveis = computed(() => filtrarCursos(this.cursos(), this.filtros()));
  protected readonly total = computed(() => this.cursos().length);

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.estado.set('carregando');
    this.dados.listar().subscribe({
      next: (cursos) => {
        this.cursos.set(cursos);
        this.estado.set('pronto');
      },
      error: () => this.estado.set('erro'),
    });
  }

  protected alterarFiltros(novos: FiltrosCatalogo): void {
    this.filtros.set(novos);
    // Reflete na URL sem criar uma entrada nova no histórico (replaceUrl),
    // para o botão "voltar" não ficar preso em cada letra digitada.
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: filtrosParaQueryParams(novos),
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected limparFiltros(): void {
    this.alterarFiltros({ ...FILTROS_PADRAO });
  }

  /** Classe da capa gerada (1 a 3), igual à Home do aluno, em rodízio. */
  protected capa(indice: number): string {
    return `capa-${(indice % 3) + 1}`;
  }
}
