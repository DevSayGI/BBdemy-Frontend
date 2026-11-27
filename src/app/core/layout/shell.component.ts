import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { Perfil } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';

interface ItemMenu {
  rotulo: string;
  rota: string;
  exato?: boolean;
}

/** Itens de navegação por perfil (apenas funcionalidades dentro do MVP). */
const MENU: Record<Perfil, ItemMenu[]> = {
  ALUNO: [
    { rotulo: 'Início', rota: '/aluno', exato: true },
    { rotulo: 'Catálogo', rota: '/aluno/catalogo' },
    { rotulo: 'Meus Cursos', rota: '/aluno/meus-cursos' },
  ],
  PROFESSOR: [
    { rotulo: 'Painel Instrutor', rota: '/professor', exato: true },
    { rotulo: 'Meus Cursos', rota: '/professor/cursos' },
  ],
  ADMIN: [
    { rotulo: 'Visão Geral', rota: '/admin', exato: true },
    { rotulo: 'Moderação', rota: '/admin/moderacao' },
    { rotulo: 'Fóruns', rota: '/admin/foruns' },
    { rotulo: 'Usuários', rota: '/admin/usuarios' },
  ],
};

const NOME_PERFIL: Record<Perfil, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Instrutor',
  ADMIN: 'Administrador',
};

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css',
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly usuario = this.auth.usuario;

  protected readonly menu = computed(() => {
    const u = this.usuario();
    return u ? MENU[u.perfil] : [];
  });
  protected readonly nomePerfil = computed(() => {
    const u = this.usuario();
    return u ? NOME_PERFIL[u.perfil] : '';
  });
  protected readonly inicial = computed(() => this.usuario()?.nome.charAt(0).toUpperCase() ?? '?');
  protected readonly home = computed(() => this.auth.rotaHome());

  protected sair(): void {
    this.auth.logout('logout');
  };

  protected readonly rotaPerfil = computed(() => `${this.home()}/perfil`);
}
