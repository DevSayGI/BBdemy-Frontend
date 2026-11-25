import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AprendizadoService } from './aprendizado.service';
import { Recomendacao } from './aprendizado.models';

/** Por que a lista não é a recomendação personalizada (FE-18). */
type ModoFallback = 'dados-insuficientes' | 'indisponivel' | null;

/**
 * FE-16 · Recomendações de cursos
 * FE-17 · Cada card tem os botões "Foi útil" / "Não ajudou", sempre visíveis.
 * FE-18 · Fallback: sem dados suficientes ou com a IA fora do ar, a área mostra cursos em destaque
 *         (nunca fica vazia nem quebrada) e explica o motivo.
 */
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
        @if (fallback(); as modo) {
          <div class="alerta alerta-info fallback" role="status">
            <span aria-hidden="true">ℹ️</span>
            <div class="fallback-texto">
              @if (modo === 'indisponivel') {
                <strong>As recomendações personalizadas estão indisponíveis no momento.</strong>
                Enquanto isso, veja os cursos em destaque no catálogo.
              } @else {
                <strong>Ainda não temos dados suficientes para personalizar suas recomendações.</strong>
                Mostramos os cursos mais procurados da plataforma. Conforme você estuda, as sugestões
                ficam mais certeiras.
              }
            </div>
            @if (modo === 'indisponivel') {
              <button type="button" class="btn btn-contorno btn-sm" (click)="carregar()">
                Tentar novamente
              </button>
            }
          </div>
        }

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

              <div class="feedback" role="group" [attr.aria-label]="'Avaliar a recomendação ' + r.titulo">
                <span class="feedback-pergunta">Esta recomendação foi útil?</span>
                <div class="feedback-botoes">
                  <button
                    type="button"
                    class="btn-voto"
                    [class.selecionado]="r.util === true"
                    [attr.aria-pressed]="r.util === true"
                    [disabled]="estadoVoto()[r.id] === 'enviando'"
                    (click)="avaliar(r, true)"
                  >
                    👍 Foi útil
                  </button>
                  <button
                    type="button"
                    class="btn-voto"
                    [class.selecionado]="r.util === false"
                    [attr.aria-pressed]="r.util === false"
                    [disabled]="estadoVoto()[r.id] === 'enviando'"
                    (click)="avaliar(r, false)"
                  >
                    👎 Não ajudou
                  </button>
                </div>
                @if (estadoVoto()[r.id] === 'erro') {
                  <p class="feedback-msg feedback-erro" role="alert">
                    Não foi possível enviar seu feedback. Tente novamente.
                  </p>
                } @else if (estadoVoto()[r.id] === 'enviando') {
                  <p class="feedback-msg" role="status">Enviando…</p>
                } @else if (r.util === true) {
                  <p class="feedback-msg" role="status">Obrigado! Vamos sugerir mais cursos como este.</p>
                } @else if (r.util === false) {
                  <p class="feedback-msg" role="status">
                    Obrigado! Vamos usar isso para melhorar suas recomendações.
                  </p>
                }
              </div>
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
  protected readonly fallback = signal<ModoFallback>(null);
  protected readonly estadoVoto = signal<Record<string, 'enviando' | 'erro'>>({});

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(false);
    this.fallback.set(null);
    this.estadoVoto.set({});
    this.dados.recomendacoes().subscribe({
      next: (lista) => {
        // Lista vazia: o aluno ainda não tem dados para a IA trabalhar, então tenta os destaques.
        if (lista.length === 0) {
          this.usarDestaques('dados-insuficientes');
          return;
        }
        this.cursos.set(lista);
        this.fallback.set(lista.every((r) => r.origem === 'FALLBACK') ? 'dados-insuficientes' : null);
        this.carregando.set(false);
      },
      // A chamada falhou (IA ou servidor fora do ar): mostra os destaques do catálogo no lugar.
      error: () => this.usarDestaques('indisponivel'),
    });
  }

  protected avaliar(recomendacao: Recomendacao, util: boolean): void {
    if (recomendacao.util === util || this.estadoVoto()[recomendacao.id] === 'enviando') return;
    this.mudarEstado(recomendacao.id, 'enviando');
    this.dados.avaliarRecomendacao(recomendacao, util).subscribe({
      next: () => {
        this.cursos.update((lista) =>
          lista.map((r) => (r.id === recomendacao.id ? { ...r, util } : r)),
        );
        this.mudarEstado(recomendacao.id, null);
      },
      error: () => this.mudarEstado(recomendacao.id, 'erro'),
    });
  }

  private usarDestaques(motivo: Exclude<ModoFallback, null>): void {
    this.dados.destaques().subscribe({
      next: (lista) => {
        this.cursos.set(lista);
        if (lista.length > 0) this.fallback.set(motivo);
        // Sem destaques e com falha na chamada, o erro com "Tentar novamente" é a resposta honesta.
        else if (motivo === 'indisponivel') this.erro.set(true);
        this.carregando.set(false);
      },
      error: () => {
        this.cursos.set([]);
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }

  private mudarEstado(id: string, estado: 'enviando' | 'erro' | null): void {
    this.estadoVoto.update((atual) => {
      const novo = { ...atual };
      if (estado) novo[id] = estado;
      else delete novo[id];
      return novo;
    });
  }
}
