import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PerfilComponent } from './perfil/perfil.component';
import { AuthGuard } from './auth.guard';

const routes: Routes = [
  // Define a rota /perfil protegida pelo AuthGuard
  { path: 'perfil', component: PerfilComponent, canActivate: [AuthGuard] },
  // Rota para login, carregada de forma preguiçosa
  { path: 'login', loadComponent: () => import('./login/login.component').then(m => m.LoginComponent) },
  // Redireciona a rota raiz para /login
  { path: '', redirectTo: '/login', pathMatch: 'full' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}