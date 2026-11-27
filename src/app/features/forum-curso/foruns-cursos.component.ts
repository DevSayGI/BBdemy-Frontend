import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CatalogoDataService } from '../catalogo/catalogo-data.service';
import { CursoCatalogo } from '../catalogo/catalogo.models';
import { normalizar } from './forum-lista.component';

type Estado = 'carregando' | 'pronto' | 'erro';

/**
 * Fóruns dos cursos para o administrador   (rota /admin/foruns)
 *
 * O administrador vê o fórum de qualquer curso publicado: escolhe o curso aqui e abre as discussões.
 */
@Component({
  selector: 'app-foruns-cursos',
  imports: [RouterLink],
  template: `
    <section class="container pagina">
      <a class="voltar" routerLink="/admin">← Voltar à visão geral</a>

      <header class="cabecalho">
        <h1>Fóruns dos cursos</h1>
        <p>Escolha um curso para acompanhar e moderar as discussões.</p>
      </header>

      <div class="campo busca">
        <label class="sr-only" for="busca-foruns">Buscar curso</label>
        <input
          id="busca-foruns"
          type="search"
          class="input"
          placeholder="Buscar curso por título ou categoria"
          [value]="busca()"
          (input)="busca.set($any($event.target).value)"
        />
      </div>

      @switch (estado()) {
        @case ('carregando') {
          <p class="vazio" role="status">Carregando cursos…</p>
        }
        @case ('erro') {
          <div class="alerta alerta-erro erro" role="alert">
            <span>Não foi possível carregar os cursos agora.</span>
            <button type="button" class="btn btn-contorno btn-sm" (click)="carregar()">
              Tentar novamente
            </button>
          </div>
        }
        @case ('pronto') {
          <ul class="lista">
            @for (curso of visiveis(); track curso.id) {
              <li class="card item">
                <div class="info">
                  <h2>{{ curso.titulo }}</h2>
                  <span class="chip">{{ curso.categoria }}</span>
                </div>
                <a class="btn btn-primario btn-sm" [routerLink]="['/admin/cursos', curso.id, 'forum']"
                  >Abrir fórum</a
                >
              </li>
            } @empty {
              <li class="card vazio">
                {{ cursos().length ? 'Nenhum curso encontrado.' : 'Ainda não há cursos publicados.' }}
              </li>
            }
          </ul>
        }
      }
    </section>
  `,
  styles: `
    .voltar {
      display: inline-block;
      margin-bottom: 20px;
      font-weight: 600;
      text-decoration: none;
    }
    .cabecalho h1 {
      color: var(--cor-azul);
      font-size: clamp(1.5rem, 3vw, 2rem);
    }
    .cabecalho p {
      color: var(--cor-texto-2);
      margin: 4px 0 20px;
    }
    .busca {
      margin-bottom: 20px;
      max-width: 480px;
    }
    .lista {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 12px;
    }
    .item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .info {
      display: grid;
      gap: 8px;
      justify-items: start;
    }
    .info h2 {
      font-size: 1.125rem;
      color: var(--cor-azul);
    }
    .erro {
      flex-wrap: wrap;
      align-items: center;
    }
  `,
})
export class ForunsCursosComponent {
  private readonly catalogo = inject(CatalogoDataService);

  protected readonly estado = signal<Estado>('carregando');
  protected readonly cursos = signal<CursoCatalogo[]>([]);
  protected readonly busca = signal('');
  protected readonly visiveis = computed(() => {
    const termo = normalizar(this.busca().trim());
    return this.cursos().filter(
      (c) => !termo || normalizar(`${c.titulo} ${c.categoria}`).includes(termo),
    );
  });

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.estado.set('carregando');
    this.catalogo.listar().subscribe({
      next: (lista) => {
        // Na demonstração, os ids c1/p1 são cópias dos cursos do catálogo; só os "m" valem aqui.
        this.cursos.set(lista.filter((c) => !/^[cp]\d+$/.test(c.id)));
        this.estado.set('pronto');
      },
      error: () => this.estado.set('erro'),
    });
  }
}
