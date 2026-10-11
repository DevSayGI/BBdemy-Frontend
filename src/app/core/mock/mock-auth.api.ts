import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError, timer, switchMap } from 'rxjs';

import { LoginRequest, LoginResponse, Usuario } from '../auth/auth.models';

/**
 * API de autenticação SIMULADA — usada enquanto USE_MOCK_API = true.
 * Usuários de teste (senha: bbdemy123):
 *   aluno@bbdemy.com      / matrícula F100001
 *   professor@bbdemy.com  / matrícula F100002
 *   admin@bbdemy.com      / matrícula F100003
 */
const SENHA_DEMO = 'bbdemy123';
const DURACAO_TOKEN_SEG = 60 * 60; // 1 hora

const USUARIOS: Usuario[] = [
  { id: '1', nome: 'Luan Souza', email: 'aluno@bbdemy.com', matricula: 'F100001', perfil: 'ALUNO' },
  {
    id: '2',
    nome: 'Carla Lima',
    email: 'professor@bbdemy.com',
    matricula: 'F100002',
    perfil: 'PROFESSOR',
  },
  {
    id: '3',
    nome: 'Rafael Costa',
    email: 'admin@bbdemy.com',
    matricula: 'F100003',
    perfil: 'ADMIN',
  },
];

function base64Url(obj: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

@Injectable({ providedIn: 'root' })
export class MockAuthApi {
  login({ login, senha }: LoginRequest): Observable<LoginResponse> {
    const chave = login.trim().toLowerCase();
    const usuario = USUARIOS.find((u) => u.email === chave || u.matricula?.toLowerCase() === chave);

    if (!usuario || senha !== SENHA_DEMO) {
      return timer(600).pipe(
        switchMap(() =>
          throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' })),
        ),
      );
    }

    const agora = Math.floor(Date.now() / 1000);
    const token = [
      base64Url({ alg: 'none', typ: 'JWT' }),
      base64Url({
        sub: usuario.id,
        perfil: usuario.perfil,
        iat: agora,
        exp: agora + DURACAO_TOKEN_SEG,
      }),
      'mock',
    ].join('.');

    return of({ token, usuario }).pipe(delay(600));
  }
}
