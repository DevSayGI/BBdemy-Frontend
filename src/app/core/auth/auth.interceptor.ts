import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { API_URL } from '../api.config';
import { AuthService } from './auth.service';

/**
 * - Anexa "Authorization: Bearer <token>" às chamadas para a API do BBdemy.
 * - Em resposta 401 (token inválido/expirado) encerra a sessão e leva ao login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const ehApi = req.url.startsWith(API_URL);
  const ehLogin = req.url.startsWith(`${API_URL}/auth/`);
  const token = auth.token;

  const requisicao =
    ehApi && !ehLogin && token
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(requisicao).pipe(
    catchError((erro: unknown) => {
      if (
        erro instanceof HttpErrorResponse &&
        erro.status === 401 &&
        ehApi &&
        !ehLogin &&
        auth.autenticado()
      ) {
        auth.logout('sessao-expirada');
      }
      return throwError(() => erro);
    }),
  );
};
