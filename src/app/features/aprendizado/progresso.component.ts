import { Component, input } from '@angular/core';
import { ProgressoCurso } from './aprendizado.models';
@Component({
  selector: 'app-progresso',
  template: `
    @if (progresso(); as p) {
      <div class="cabecalho">
        <strong>Seu progresso</strong><span>{{ p.percentual }}%</span>
      </div>
      <div
        class="barra-progresso"
        role="progressbar"
        aria-label="Progresso no curso"
        [attr.aria-valuenow]="p.percentual"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span [style.width.%]="p.percentual"></span>
      </div>
      <div class="numeros">
        <span
          ><strong>{{ p.aulasConcluidas.length }}</strong> concluídas</span
        ><span
          ><strong>{{ p.aulasRestantes }}</strong> restantes</span
        >
      </div>
      @if (p.moduloAtual) {
        <p>
          Módulo atual: <strong>{{ p.moduloAtual }}</strong>
        </p>
      }
      <p>
        {{
          p.proximaAulaTitulo
            ? 'Próxima aula: ' + p.proximaAulaTitulo
            : p.totalAulas > 0
              ? 'Todas as aulas concluídas. Parabéns!'
              : 'Nenhuma aula disponível.'
        }}
      </p>
    }
  `,
  styles: `
    .cabecalho,
    .numeros {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .cabecalho {
      margin-bottom: 12px;
      color: var(--cor-azul);
    }
    .cabecalho span {
      font-weight: 800;
    }
    .numeros {
      margin-block: 12px;
      color: var(--cor-texto-2);
      font-size: 0.875rem;
    }
    p {
      font-size: 0.875rem;
      margin-top: 8px;
      color: var(--cor-texto-2);
    }
    .barra-progresso {
      height: 10px;
    }
  `,
})
export class ProgressoComponent {
  readonly progresso = input.required<ProgressoCurso>();
}
