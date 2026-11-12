import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { CLASSE_STATUS, CursoGestao, ROTULO_STATUS, ultimaDecisao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';

type Aba = 'aguardando' | 'avaliados';
type Acao = { tipo: 'aprovar' | 'rejeitar'; id: string };

/** Tamanho mínimo do motivo de uma rejeição (para o instrutor entender o que ajustar). */
export const MOTIVO_MINIMO = 10;

/**
 * FE-11 · Painel de curadoria — fila   (rota /admin/moderacao)
 *
 * O curador vê os cursos enviados pelos instrutores e pode visualizar, aprovar ou rejeitar
 * (com motivo) direto da fila. A aba "Avaliados" mostra o que já foi decidido.
 */
@Component({
  selector: 'app-fila-curadoria',
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './fila-curadoria.component.html',
  styleUrl: './fila-curadoria.component.css',
})
export class FilaCuradoriaComponent {
  private readonly cursos = inject(GestaoCursosService);

  protected readonly aba = signal<Aba>('aguardando');
  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);
  protected readonly pendentes = signal<CursoGestao[]>([]);
  protected readonly avaliados = signal<CursoGestao[]>([]);
  protected readonly mensagem = signal<string | null>(null);
  protected readonly erroAcao = signal<string | null>(null);
  protected readonly acao = signal<Acao | null>(null);
  protected readonly processando = signal(false);

  protected readonly motivo = inject(NonNullableFormBuilder).control('', [Validators.required, Validators.minLength(MOTIVO_MINIMO)]);
  protected readonly motivoMinimo = MOTIVO_MINIMO;

  protected readonly rotulo = ROTULO_STATUS;
  protected readonly classeStatus = CLASSE_STATUS;
  protected readonly decisao = ultimaDecisao;

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(false);
    forkJoin({ pendentes: this.cursos.filaDeRevisao(), avaliados: this.cursos.avaliados() }).subscribe({
      next: ({ pendentes, avaliados }) => {
        this.pendentes.set(pendentes);
        this.avaliados.set(avaliados);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }

  protected escolherAba(aba: Aba): void {
    this.aba.set(aba);
    this.cancelar();
  }

  protected iniciar(tipo: Acao['tipo'], id: string): void {
    this.acao.set({ tipo, id });
    this.motivo.reset('');
    this.erroAcao.set(null);
    this.mensagem.set(null);
  }

  protected cancelar(): void {
    this.acao.set(null);
    this.erroAcao.set(null);
  }

  protected emAcao(tipo: Acao['tipo'], id: string): boolean {
    const atual = this.acao();
    return atual?.tipo === tipo && atual.id === id;
  }

  protected confirmar(): void {
    const atual = this.acao();
    if (!atual) return;
    if (atual.tipo === 'rejeitar' && this.motivo.invalid) {
      this.motivo.markAsTouched();
      return;
    }
    const titulo = this.pendentes().find((c) => c.id === atual.id)?.titulo ?? 'Curso';
    const chamada$ =
      atual.tipo === 'aprovar' ? this.cursos.aprovar(atual.id) : this.cursos.rejeitar(atual.id, this.motivo.value);

    this.processando.set(true);
    chamada$.subscribe({
      next: () => {
        this.processando.set(false);
        this.acao.set(null);
        this.mensagem.set(atual.tipo === 'aprovar' ? `"${titulo}" foi aprovado e já está publicado.` : `"${titulo}" foi rejeitado. O instrutor verá o motivo.`);
        this.carregar();
      },
      error: () => {
        this.processando.set(false);
        this.erroAcao.set('Não foi possível concluir a ação. Tente novamente em instantes.');
      },
    });
  }
}
