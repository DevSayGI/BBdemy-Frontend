import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith } from 'rxjs';

import { RecomendacoesComponent } from '../../aprendizado/recomendacoes.component';
import { AuthService } from '../../../core/auth/auth.service';
import { HomeDataService } from '../home-data.service';
import { CursoEmAndamento } from '../home.models';

type Estado = { carregando: true } | { carregando: false; cursos: CursoEmAndamento[] | null };

@Component({
  selector: 'app-home-aluno',
  imports: [RouterLink, RecomendacoesComponent],
  templateUrl: './home-aluno.component.html',
  styleUrl: './home-aluno.component.css',
})
export class HomeAlunoComponent {
  private readonly dados = inject(HomeDataService);
  protected readonly usuario = inject(AuthService).usuario;
  protected readonly primeiroNome = computed(() => this.usuario()?.nome.split(' ')[0] ?? '');

  protected readonly estado = toSignal(
    this.dados.cursosEmAndamento().pipe(
      map((cursos): Estado => ({ carregando: false, cursos })),
      catchError(() => of<Estado>({ carregando: false, cursos: null })),
      startWith<Estado>({ carregando: true }),
    ),
    { requireSync: true },
  );
}
