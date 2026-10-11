import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Perfil } from './auth.models';
import { AuthService } from './auth.service';

/** Exige usuário autenticado; caso contrário redireciona ao login guardando a URL pedida. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const estado = auth.estadoSessao();
  if (estado === 'valida') return true;
  const queryParams: Record<string, string> = { returnUrl: state.url };
  if (estado === 'expirada') queryParams['motivo'] = 'sessao-expirada';
  return router.createUrlTree(['/login'], { queryParams });
};

/** Exige um dos perfis informados; outro perfil é mandado para a própria Home. */
export function perfilGuard(...perfis: Perfil[]): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.autenticado()) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }
    return auth.temPerfil(...perfis) ? true : router.parseUrl(auth.rotaHome());
  };
}

/** Impede que um usuário já logado volte para a tela de login. */
export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? inject(Router).parseUrl(auth.rotaHome()) : true;
};

/** Rota "/" → Home do perfil (ou login). */
export const homeRedirectGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return inject(Router).parseUrl(auth.autenticado() ? auth.rotaHome() : '/login');
};
