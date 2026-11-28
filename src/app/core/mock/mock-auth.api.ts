import { HttpErrorResponse } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, delay, of, throwError, timer, switchMap } from 'rxjs';

import { LoginRequest, LoginResponse, Perfil, Usuario } from '../auth/auth.models';
import { CHAVE_USUARIOS_ADMIN_MOCK } from './mock-usuarios-admin.storage';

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
  {
    id: '1',
    nome: 'Luan Souza',
    email: 'aluno@bbdemy.com',
    matricula: 'F100001',
    perfil: 'ALUNO',
    pontos: 0,
    area: 'Tecnologia',
    interesses: ['Python', 'Análise de dados'],
    categoriasFavoritas: ['Tecnologia', 'Dados'],
  },
  {
    id: '2',
    nome: 'Carla Lima',
    email: 'professor@bbdemy.com',
    matricula: 'F100002',
    perfil: 'PROFESSOR',
    pontos: 1250,
    area: 'Educação',
    interesses: ['Aprendizagem', 'Design instrucional'],
    categoriasFavoritas: ['Gestão', 'Tecnologia'],
  },
  {
    id: '3',
    nome: 'Rafael Costa',
    email: 'admin@bbdemy.com',
    matricula: 'F100003',
    perfil: 'ADMIN',
    pontos: 0,
    area: 'Gestão',
    interesses: ['Liderança'],
    categoriasFavoritas: ['Gestão'],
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
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  login({ login, senha }: LoginRequest): Observable<LoginResponse> {
    const chave = login.trim().toLowerCase();
    const usuarioBase = USUARIOS.find((u) => u.email === chave || u.matricula?.toLowerCase() === chave);
    const usuario = usuarioBase
      ? { ...usuarioBase, perfil: this.perfilSalvo(usuarioBase.id) ?? usuarioBase.perfil }
      : undefined;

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

  private perfilSalvo(id: string): Perfil | null {
    if (!this.noNavegador) return null;
    try {
      const bruto = localStorage.getItem(CHAVE_USUARIOS_ADMIN_MOCK);
      if (!bruto) return null;
      const salvos: unknown = JSON.parse(bruto);
      if (!Array.isArray(salvos)) return null;
      const usuario = salvos.find(
        (item): item is { id: string; perfil: unknown } =>
          typeof item === 'object' &&
          item !== null &&
          'id' in item &&
          item.id === id &&
          'perfil' in item,
      );
      if (!usuario) return null;
      return usuario.perfil === 'ALUNO' || usuario.perfil === 'PROFESSOR' || usuario.perfil === 'ADMIN'
        ? usuario.perfil
        : null;
    } catch {
      return null;
    }
  }
}
