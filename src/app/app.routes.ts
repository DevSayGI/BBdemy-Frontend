import { Routes } from '@angular/router';

import { authGuard, homeRedirectGuard, perfilGuard, visitanteGuard } from './core/auth/auth.guards';
import { ShellComponent } from './core/layout/shell.component';

const cursoForm = () =>
  import('./features/cursos/form/curso-form.component').then((m) => m.CursoFormComponent);
const edicaoCurso = () =>
  import('./features/edicao-curso/edicao-curso.component').then((m) => m.EdicaoCursoComponent);

const filaCuradoria = () =>
  import('./features/curadoria/fila-curadoria.component').then((m) => m.FilaCuradoriaComponent);

const revisaoCurso = () =>
  import('./features/curadoria/revisao-curso.component').then((m) => m.RevisaoCursoComponent);

const statusCurso = () =>
  import('./features/status-curso/status-curso.component').then((m) => m.StatusCursoComponent);

const meusCursosStatus = () =>
  import('./features/status-curso/meus-cursos-status.component').then(
    (m) => m.MeusCursosStatusComponent,
  );

const forumLista = () =>
  import('./features/forum-curso/forum-lista.component').then((m) => m.ForumListaComponent);

const forumTopico = () =>
  import('./features/forum-curso/forum-topico.component').then((m) => m.ForumTopicoComponent);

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
            loadComponent: () =>
              import('./features/aprendizado/acompanhamento.component').then(
                (m) => m.AcompanhamentoComponent,
              ),
          },
          {
            path: 'cursos/:id/aulas',
            title: 'Sala de aula | BBdemy',
            loadComponent: () =>
              import('./features/aprendizado/player.component').then((m) => m.PlayerComponent),
          },
          {
            path: 'cursos/:id/forum/:topicoId',
            title: 'Tópico do fórum | BBdemy',
            data: { area: 'aluno' },
            loadComponent: forumTopico,
          },
          {
            path: 'cursos/:id/forum',
            title: 'Fórum do curso | BBdemy',
            data: { area: 'aluno' },
            loadComponent: forumLista,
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
            loadComponent: () =>
              import('./features/aprendizado/acompanhamento.component').then(
                (m) => m.AcompanhamentoComponent,
              ),
          },
          {
            path: 'perfil',
            title: 'Meu perfil | BBdemy',
            loadComponent: () =>
              import('./features/perfil/perfil.component').then((m) => m.PerfilComponent),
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
            loadComponent: meusCursosStatus,
          },
          {
            path: 'cursos/novo',
            title: 'Novo curso | BBdemy',
            loadComponent: cursoForm,
          },
          {
            path: 'cursos/:id/editar',
            title: 'Editar curso | BBdemy',
            data: { titulo: 'Editar curso' },
            loadComponent: cursoForm,
          },
          {
            path: 'cursos/:id/forum/:topicoId',
            title: 'Tópico do fórum | BBdemy',
            data: { area: 'professor' },
            loadComponent: forumTopico,
          },
          {
            path: 'cursos/:id/forum',
            title: 'Fórum do curso | BBdemy',
            data: { area: 'professor' },
            loadComponent: forumLista,
          },
          {
            path: 'cursos/:id',
            title: 'Curso | BBdemy',
            data: { titulo: 'Detalhes do curso' },
            loadComponent: statusCurso,
          },
          {
            path: 'perfil',
            title: 'Meu Perfil | BBdemy',
            loadComponent: () =>
              import('./features/perfil/perfil.component').then((m) => m.PerfilComponent),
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
            loadComponent: filaCuradoria,
          },
          {
            path: 'moderacao/:id',
            title: 'Revisar curso | BBdemy',
            data: { titulo: 'Revisão de curso' },
            loadComponent: revisaoCurso,
          },
          {
            path: 'foruns',
            title: 'Fóruns dos cursos | BBdemy',
            loadComponent: () =>
              import('./features/forum-curso/foruns-cursos.component').then(
                (m) => m.ForunsCursosComponent,
              ),
          },
          {
            path: 'cursos/:id/forum/:topicoId',
            title: 'Tópico do fórum | BBdemy',
            data: { area: 'admin' },
            loadComponent: forumTopico,
          },
          {
            path: 'cursos/:id/forum',
            title: 'Fórum do curso | BBdemy',
            data: { area: 'admin' },
            loadComponent: forumLista,
          },
          {
            path: 'usuarios',
            title: 'Usuários | BBdemy',
            data: { titulo: 'Gestão de usuários' },
            loadComponent: () =>
              import('./features/usuarios-admin/usuarios-admin.component').then(
                (m) => m.UsuariosAdminComponent,
              ),
          },
          {
            path: 'perfil',
            title: 'Meu Perfil | BBdemy',
            loadComponent: () =>
              import('./features/perfil/perfil.component').then((m) => m.PerfilComponent),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
