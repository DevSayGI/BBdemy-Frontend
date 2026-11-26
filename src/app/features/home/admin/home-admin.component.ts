import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { catchError, combineLatest, map, of, startWith } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { HomeDataService } from '../home-data.service';
import { CursoPendente, ResumoAdmin } from '../home.models';
import { UsuarioAdministracao, UsuariosAdminService } from '../../usuarios-admin/usuarios-admin.service';

type Estado =
  | { carregando: true }
  | { carregando: false; resumo: ResumoAdmin; fila: CursoPendente[] }
  | { carregando: false; erro: true };

@Component({
  selector: 'app-home-admin',
  imports: [RouterLink, DatePipe, DecimalPipe, ReactiveFormsModule],
  templateUrl: './home-admin.component.html',
  styleUrl: './home-admin.component.css',
})
export class HomeAdminComponent {
  private readonly dados = inject(HomeDataService);
  private readonly usuariosService = inject(UsuariosAdminService);
  protected readonly usuario = inject(AuthService).usuario;
  protected readonly primeiroNome = computed(() => this.usuario()?.nome.split(' ')[0] ?? '');

  private readonly formulario = inject(NonNullableFormBuilder);
  protected readonly formularioBusca = this.formulario.group({ termo: '' });
  protected readonly busca = this.formularioBusca.controls.termo;
  protected readonly resultadosBusca = signal<UsuarioAdministracao[]>([]);
  protected readonly buscandoUsuarios = signal(false);
  protected readonly buscouUsuarios = signal(false);
  protected readonly erroBuscaUsuarios = signal(false);
  protected readonly termoBuscado = signal('');

  protected readonly estado = toSignal(
    combineLatest([this.dados.resumoAdmin(), this.dados.filaModeracao()]).pipe(
      map(([resumo, fila]): Estado => ({ carregando: false, resumo, fila })),
      catchError(() => of<Estado>({ carregando: false, erro: true })),
      startWith<Estado>({ carregando: true }),
    ),
    { requireSync: true },
  );

  protected buscarUsuario(): void {
    const termo = this.busca.value.trim();
    this.termoBuscado.set(termo);
    this.resultadosBusca.set([]);
    this.buscouUsuarios.set(true);
    this.erroBuscaUsuarios.set(false);

    if (!termo) {
      this.buscandoUsuarios.set(false);
      return;
    }

    this.buscandoUsuarios.set(true);
    this.usuariosService.listar().subscribe({
      next: (usuarios) => {
        const termoNormalizado = termo.toLocaleLowerCase('pt-BR');
        this.resultadosBusca.set(
          usuarios.filter((usuario) =>
            [usuario.nome, usuario.email, usuario.matricula ?? '']
              .join(' ')
              .toLocaleLowerCase('pt-BR')
              .includes(termoNormalizado),
          ),
        );
        this.buscandoUsuarios.set(false);
      },
      error: () => {
        this.erroBuscaUsuarios.set(true);
        this.buscandoUsuarios.set(false);
      },
    });
  }

  protected limparResultadosBusca(): void {
    this.buscouUsuarios.set(false);
    this.resultadosBusca.set([]);
    this.erroBuscaUsuarios.set(false);
  }
}
