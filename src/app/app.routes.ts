import { Routes } from '@angular/router';

import { authGuard, homeRedirectGuard, perfilGuard, visitanteGuard } from './core/auth/auth.guards';
import { ShellComponent } from './core/layout/shell.component';

const emConstrucao = () =>
  import('./features/em-construcao/em-construcao.component').then((m) => m.EmConstrucaoComponent);

const cursoForm = () =>
  import('./features/cursos/form/curso-form.component').then((m) => m.CursoFormComponent);

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [visitanteGuard],
    title: 'Entrar | BBdemy',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', canActivate: [homeRedirectGuard], children: [] },

      {
        path: 'aluno',
        canActivate: [perfilGuard('ALUNO')],
        children: [
          {
            path: '',
            title: 'Início | BBdemy',
            loadComponent: () =>
              import('./features/home/aluno/home-aluno.component').then(
                (m) => m.HomeAlunoComponent,
              ),
          },
          {
            path: 'catalogo',
            title: 'Catálogo | BBdemy',
            loadComponent: () =>
              import('./features/catalogo/catalogo.component').then((m) => m.CatalogoComponent),
          },
          {
            path: 'meus-cursos',
            title: 'Meus cursos | BBdemy',
            data: { titulo: 'Meus cursos' },
            loadComponent: emConstrucao,
          },
          {
            path: 'cursos/:id',
            title: 'Curso | BBdemy',
            loadComponent: () =>
              import('./features/cursos/detalhe/curso-detalhe.component').then(
                (m) => m.CursoDetalheComponent,
              ),
          },
          {
            path: 'acompanhamento',
            title: 'Meu progresso | BBdemy',
            data: { titulo: 'Acompanhamento do aprendizado' },
            loadComponent: emConstrucao,
          },
          {
            path: 'perfil',
            title: 'Meu perfil | BBdemy',
            loadComponent: () => 
              import('./components/perfil/perfil.component').then((m) => m.PerfilComponent),
          },
        ],
      },

      {
        path: 'professor',
        canActivate: [perfilGuard('PROFESSOR')],
        children: [
          {
            path: '',
            title: 'Painel do instrutor | BBdemy',
            loadComponent: () =>
              import('./features/home/professor/home-professor.component').then(
                (m) => m.HomeProfessorComponent,
              ),
          },
          {
            path: 'cursos',
            title: 'Meus cursos | BBdemy',
            data: { titulo: 'Gerenciar meus cursos' },
            loadComponent: emConstrucao,
          },
          {
            path: 'cursos/novo',
            title: 'Novo curso | BBdemy',
            loadComponent: cursoForm,
          },
          {
            path: 'cursos/:id/editar',
            title: 'Editar curso | BBdemy',
            loadComponent: cursoForm,
          },
          {
            path: 'cursos/:id',
            title: 'Curso | BBdemy',
            data: { titulo: 'Detalhes do curso' },
            loadComponent: emConstrucao,
          },
          {
            path: 'perfil',
            title: 'Perfil | BBdemy',
            loadComponent: () =>
              import('./components/perfil/perfil.component').then((m) => m.PerfilComponent),
          },
        ],
      },

      {
        path: 'admin',
        canActivate: [perfilGuard('ADMIN')],
        children: [
          {
            path: '',
            title: 'Administração | BBdemy',
            loadComponent: () =>
              import('./features/home/admin/home-admin.component').then(
                (m) => m.HomeAdminComponent,
              ),
          },
          {
            path: 'moderacao',
            title: 'Moderação | BBdemy',
            data: { titulo: 'Fila de moderação de cursos' },
            loadComponent: emConstrucao,
          },
          {
            path: 'moderacao/:id',
            title: 'Revisar curso | BBdemy',
            data: { titulo: 'Revisão de curso' },
            loadComponent: emConstrucao,
          },
          {
            path: 'usuarios',
            title: 'Usuários | BBdemy',
            data: { titulo: 'Gestão de usuários' },
            loadComponent: emConstrucao,
          },
          {
            path: 'perfil',
            title: 'Perfil | BBdemy',
            loadComponent: () => 
              import('./components/perfil/perfil.component').then((m) => m.PerfilComponent),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
