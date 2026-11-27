import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';

import { CursoSemelhante, LIMITE_DUPLICADO, SemelhantesService } from './semelhantes.service';

type Estado = 'carregando' | 'pronto' | 'erro';

const ROTULO_STATUS: Record<string, string> = {
  RASCUNHO: 'Rascunho',
  EM_REVISAO: 'Em revisão',
  PUBLICADO: 'Publicado',
  REJEITADO: 'Rejeitado',
};
const CLASSE_STATUS: Record<string, string> = {
  RASCUNHO: 'chip-neutro',
  EM_REVISAO: 'chip-aviso',
  PUBLICADO: 'chip-sucesso',
  REJEITADO: 'chip-erro',
};

/**
 * FE-19 · Alerta de cursos semelhantes
 *
 * Quando a busca encontra cursos parecidos, o instrutor (ao editar o curso) e o curador (ao revisar)
 * veem o alerta com os dados de cada um. Sem cursos parecidos, a tela diz isso, em vez de ficar em branco.
 * Uso: <app-cursos-semelhantes [cursoId]="id" modo="curador" />
 */
@Component({
  selector: 'app-cursos-semelhantes',
  template: `
    @switch (estado()) {
      @case ('carregando') {
        <p class="alerta alerta-info" role="status">Verificando se existem cursos semelhantes…</p>
      }
      @case ('erro') {
        <div class="alerta alerta-info" role="status">
          <span>Não foi possível verificar os cursos semelhantes agora.</span>
          <button type="button" class="btn btn-contorno btn-sm" (click)="carregar()">
            Tentar novamente
          </button>
        </div>
      }
      @case ('pronto') {
        @if (itens().length > 0) {
          <section class="card aviso" aria-labelledby="titulo-semelhantes">
            <h2 id="titulo-semelhantes">
              <span aria-hidden="true">⚠️</span> Possíveis cursos semelhantes ({{ itens().length }})
            </h2>
            <p class="intro">
              @if (modo() === 'curador') {
                A busca encontrou <strong>outros cursos</strong> da plataforma parecidos com este (o próprio
                curso não entra na lista). Confira se há conteúdo repetido antes de decidir.
              } @else {
                A busca encontrou <strong>outros cursos</strong> da plataforma parecidos com o seu (o próprio
                curso não entra na lista). Confira se o seu conteúdo traz algo novo
                antes de enviar para a curadoria.
              }
            </p>
            <ul class="lista">
              @for (c of itens(); track c.id) {
                <li class="item">
                  <div class="info">
                    <strong>{{ c.titulo }}</strong>
                    @if (c.similaridade >= limiteDuplicado) {
                      <span class="duplicado">Possível duplicado — outro curso, de outro cadastro</span>
                    }
                    <span class="meta">{{ c.categoria }} · Instrutor: {{ c.instrutor || '—' }}</span>
                    @if (c.criteriosEmComum.length > 0) {
                      <span class="meta">Em comum: {{ rotuloCriterios(c.criteriosEmComum) }}</span>
                    }
                  </div>
                  <span class="chip {{ classe(c.status) }}">{{ rotulo(c.status) }}</span>
                  <div class="semelhanca">
                    <div
                      class="medidor"
                      role="img"
                      [attr.aria-label]="c.similaridade + '% de semelhança'"
                    >
                      <span [style.width.%]="c.similaridade"></span>
                    </div>
                    <span class="percentual">{{ c.similaridade }}% de semelhança</span>
                  </div>
                </li>
              }
            </ul>
          </section>
        } @else {
          <p class="alerta alerta-sucesso" role="status">
            <span aria-hidden="true">✅</span>
            Nenhum curso semelhante encontrado.
            {{ modo() === 'curador' ? 'Este curso não parece repetir outros da plataforma.' : 'Seu curso parece trazer um tema novo.' }}
          </p>
        }
      }
    }
  `,
  styles: `
    :host {
      display: block;
      margin-block: 24px;
    }
    .alerta {
      flex-wrap: wrap;
      align-items: center;
    }
    .aviso {
      border: 2px solid var(--cor-aviso);
      background: var(--sup-aviso);
    }
    h2 {
      font-size: 1.15rem;
      margin: 0 0 8px;
      color: #92400e;
    }
    .intro {
      margin: 0 0 16px;
      color: var(--cor-texto);
    }
    .lista {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 12px;
    }
    .item {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(150px, 220px);
      gap: 12px 20px;
      align-items: center;
      background: var(--cor-branco);
      border-radius: 12px;
      padding: 14px 16px;
    }
    .info {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .meta {
      font-size: 0.875rem;
      color: var(--cor-texto-2);
    }
    .duplicado {
      font-size: 0.8125rem;
      font-weight: 700;
      color: var(--cor-erro);
    }
    .semelhanca {
      display: grid;
      gap: 4px;
    }
    .medidor {
      height: 8px;
      border-radius: 999px;
      background: var(--cor-borda);
      overflow: hidden;
    }
    .medidor span {
      display: block;
      height: 100%;
      background: var(--cor-aviso);
    }
    .percentual {
      font-size: 0.8125rem;
      font-weight: 700;
      color: #92400e;
    }
    @media (max-width: 700px) {
      .item {
        grid-template-columns: 1fr;
      }
      .item .chip {
        justify-self: start;
      }
    }
  `,
})
export class CursosSemelhantesComponent {
  private readonly servico = inject(SemelhantesService);
  private pedido?: Subscription;

  /** Curso a verificar. */
  readonly cursoId = input.required<string>();
  /** Quem está olhando: muda só o texto do alerta. */
  readonly modo = input<'instrutor' | 'curador'>('instrutor');
  /** Muda a cada salvamento do formulário, para refazer a verificação. */
  readonly gatilho = input(0);

  protected readonly estado = signal<Estado>('carregando');
  protected readonly itens = signal<CursoSemelhante[]>([]);
  protected readonly limiteDuplicado = LIMITE_DUPLICADO;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.pedido?.unsubscribe());
    effect(() => {
      this.cursoId();
      this.gatilho();
      untracked(() => this.carregar());
    });
  }

  protected carregar(): void {
    this.pedido?.unsubscribe();
    this.estado.set('carregando');
    this.pedido = this.servico.listar(this.cursoId(), this.modo()).subscribe({
      next: (lista) => {
        this.itens.set(lista);
        this.estado.set('pronto');
      },
      error: () => this.estado.set('erro'),
    });
  }

  protected rotulo(status: string): string {
    return ROTULO_STATUS[status] ?? status;
  }
  protected classe(status: string): string {
    return CLASSE_STATUS[status] ?? 'chip-neutro';
  }

  protected rotuloCriterios(criterios: string[]): string {
    const rotulos: Record<string, string> = {
      TITULO: 'título',
      DESCRICAO: 'descrição',
      ASSUNTO: 'categoria',
    };
    return criterios.map((criterio) => rotulos[criterio] ?? criterio).join(', ');
  }
}
