import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { authGuard, perfilGuard, visitanteGuard } from './auth.guards';
import { AuthService } from './auth.service';

@Component({ template: '' })
class Vazio {}

const rota = {} as ActivatedRouteSnapshot;
const estado = (url: string) => ({ url }) as RouterStateSnapshot;

describe('guards de autenticação', () => {
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'login', component: Vazio }]), provideHttpClient()],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  const executar = (guard: typeof authGuard, url = '/aluno') =>
    TestBed.runInInjectionContext(() => guard(rota, estado(url)));

  it('sem sessão, authGuard redireciona ao login guardando a URL', () => {
    const r = executar(authGuard) as UrlTree;
    expect(router.serializeUrl(r)).toBe('/login?returnUrl=%2Faluno');
  });

  it('após login, authGuard libera e visitanteGuard manda para a Home', async () => {
    await firstValueFrom(auth.login({ login: 'aluno@bbdemy.com', senha: 'bbdemy123' }));
    expect(executar(authGuard)).toBe(true);
    expect(router.serializeUrl(executar(visitanteGuard) as UrlTree)).toBe('/aluno');
  });

  it('perfilGuard impede acesso à área de outro perfil', async () => {
    await firstValueFrom(auth.login({ login: 'aluno@bbdemy.com', senha: 'bbdemy123' }));
    expect(executar(perfilGuard('ALUNO'))).toBe(true);
    const r = executar(perfilGuard('ADMIN'), '/admin') as UrlTree;
    expect(router.serializeUrl(r)).toBe('/aluno');
  });

  it('login inválido retorna erro 401 e não cria sessão', async () => {
    await expect(
      firstValueFrom(auth.login({ login: 'aluno@bbdemy.com', senha: 'errada' })),
    ).rejects.toMatchObject({
      status: 401,
    });
    expect(auth.autenticado()).toBe(false);
  });

  it('logout limpa a sessão e o storage', async () => {
    await firstValueFrom(auth.login({ login: 'F100003', senha: 'bbdemy123' }));
    expect(auth.usuario()?.perfil).toBe('ADMIN');
    expect(sessionStorage.length).toBe(1);
    auth.logout();
    expect(auth.autenticado()).toBe(false);
    expect(sessionStorage.length).toBe(0);
  });
});
