import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';

/** Página provisória para funcionalidades que serão entregues em outros cards. */
@Component({
  selector: 'app-em-construcao',
  imports: [RouterLink],
  template: `
    <section class="container pagina">
      <div class="card aviso">
        <span class="chip chip-aviso">Em desenvolvimento</span>
        <h1>{{ titulo }}</h1>
        <p>Esta funcionalidade faz parte do MVP e será entregue em um próximo card.</p>
        <a class="btn btn-primario" [routerLink]="home">Voltar para o início</a>
      </div>
    </section>
  `,
  styles: `
    .aviso {
      max-width: 560px;
      margin: 40px auto;
      display: grid;
      gap: 16px;
      justify-items: start;
    }
    h1 {
      color: var(--cor-azul);
      font-size: 1.75rem;
    }
    p {
      color: var(--cor-texto-2);
    }
  `,
})
export class EmConstrucaoComponent {
  protected readonly titulo: string = inject(ActivatedRoute).snapshot.data['titulo'] ?? 'Em breve';
  protected readonly home = inject(AuthService).rotaHome();
}
