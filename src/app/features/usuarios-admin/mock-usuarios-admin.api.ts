import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';

import { CHAVE_USUARIOS_ADMIN_MOCK } from '../../core/mock/mock-usuarios-admin.storage';
import type { NovoUsuario, UsuarioAdministracao } from './usuarios-admin.service';

const USUARIOS_INICIAIS: UsuarioAdministracao[] = [
  {
    id: '1',
    nome: 'Luan Souza',
    email: 'aluno@bbdemy.com',
    matricula: 'F100001',
    perfil: 'ALUNO',
    pontos: 0,
  },
  {
    id: '2',
    nome: 'Carla Lima',
    email: 'professor@bbdemy.com',
    matricula: 'F100002',
    perfil: 'PROFESSOR',
    pontos: 120,
  },
  {
    id: '3',
    nome: 'Rafael Costa',
    email: 'admin@bbdemy.com',
    matricula: 'F100003',
    perfil: 'ADMIN',
    pontos: 0,
  },
];

@Injectable({ providedIn: 'root' })
export class MockUsuariosAdminApi {
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private salvos = this.ler<UsuarioAdministracao[]>(CHAVE_USUARIOS_ADMIN_MOCK) ?? [];

  listar(): Observable<UsuarioAdministracao[]> {
    return of(this.usuarios.map((usuario) => ({ ...usuario }))).pipe(delay(200));
  }

  cadastrar(dados: NovoUsuario): Observable<UsuarioAdministracao> {
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();
    const matricula = dados.matricula?.trim().toUpperCase() || null;

    if (!nome || !email || !dados.senha || dados.senha.length < 6) {
      return this.erro(400, 'Informe nome, e-mail e uma senha de pelo menos 6 caracteres.');
    }

    if (this.usuarios.some((usuario) => usuario.email.toLowerCase() === email)) {
      return this.erro(409, 'E-mail já cadastrado');
    }
    if (matricula && this.usuarios.some((usuario) => usuario.matricula?.toUpperCase() === matricula)) {
      return this.erro(409, 'Matrícula já cadastrada');
    }

    const usuario: UsuarioAdministracao = {
      id: `mock-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      nome,
      email,
      matricula,
      perfil: 'ALUNO',
      pontos: 0,
    };
    this.salvos = [...this.salvos, usuario];
    this.gravar(CHAVE_USUARIOS_ADMIN_MOCK, this.salvos);
    return of({ ...usuario }).pipe(delay(200));
  }

  alterarPerfil(id: string, perfil: UsuarioAdministracao['perfil']): Observable<UsuarioAdministracao> {
    const usuario = this.usuarios.find((atual) => atual.id === id);
    if (!usuario) return this.erro(404, 'Usuário não encontrado');

    const atualizado = { ...usuario, perfil };
    this.salvos = [...this.salvos.filter((atual) => atual.id !== id), atualizado];
    this.gravar(CHAVE_USUARIOS_ADMIN_MOCK, this.salvos);
    return of({ ...atualizado }).pipe(delay(200));
  }

  private get usuarios(): UsuarioAdministracao[] {
    const porId = new Map(USUARIOS_INICIAIS.map((usuario) => [usuario.id, usuario]));
    for (const usuario of this.salvos) porId.set(usuario.id, usuario);
    return [...porId.values()];
  }

  private erro(status: number, mensagem: string): Observable<never> {
    return throwError(
      () =>
        new HttpErrorResponse({
          status,
          statusText: status === 409 ? 'Conflict' : status === 404 ? 'Not Found' : 'Bad Request',
          error: { error: mensagem },
        }),
    );
  }

  private ler<T>(chave: string): T | null {
    if (!this.noNavegador) return null;
    try {
      const bruto = localStorage.getItem(chave);
      return bruto ? (JSON.parse(bruto) as T) : null;
    } catch {
      return null;
    }
  }

  private gravar(chave: string, valor: unknown): void {
    if (!this.noNavegador) return;
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* storage indisponível: os dados continuam apenas em memória */
    }
  }
}
