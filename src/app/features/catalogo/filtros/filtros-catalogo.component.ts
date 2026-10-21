// FE-6 · Barra de pesquisa e filtros.
// Componente "burro": não sabe de HTTP nem de rotas. Recebe os filtros
// atuais e avisa (output) quando o usuário muda algum. Quem guarda o
// estado e atualiza a URL é a página do catálogo.

import { Component, input, output } from '@angular/core';

import {
  FILTROS_PADRAO,
  FiltrosCatalogo,
  OPCOES_AVALIACAO,
  OPCOES_ORDENACAO,
  Ordenacao,
  temFiltroAtivo,
} from './catalogo-filtros';

@Component({
  selector: 'app-filtros-catalogo',
  templateUrl: './filtros-catalogo.component.html',
  styleUrl: './filtros-catalogo.component.css',
})
export class FiltrosCatalogoComponent {
  readonly filtros = input.required<FiltrosCatalogo>();
  readonly categorias = input.required<string[]>();
  readonly filtrosChange = output<FiltrosCatalogo>();

  protected readonly opcoesAvaliacao = OPCOES_AVALIACAO;
  protected readonly opcoesOrdenacao = OPCOES_ORDENACAO;

  protected temFiltroAtivo(): boolean {
    return temFiltroAtivo(this.filtros());
  }

  protected alterarBusca(valor: string): void {
    this.filtrosChange.emit({ ...this.filtros(), busca: valor });
  }
  protected alterarCategoria(valor: string): void {
    this.filtrosChange.emit({ ...this.filtros(), categoria: valor });
  }
  protected alterarAvaliacao(valor: string): void {
    this.filtrosChange.emit({ ...this.filtros(), avaliacaoMinima: Number(valor) });
  }
  protected alterarOrdenacao(valor: string): void {
    this.filtrosChange.emit({ ...this.filtros(), ordenacao: valor as Ordenacao });
  }
  protected limpar(): void {
    this.filtrosChange.emit({ ...FILTROS_PADRAO });
  }
}
