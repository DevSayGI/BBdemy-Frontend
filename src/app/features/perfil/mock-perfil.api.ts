import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import type { Usuario } from '../../core/auth/auth.models';
import type { AtualizarPerfilRequest, PerfilUsuario } from './perfil.service';

const CHAVE_PERFIL = 'bbdemy.mock.perfil.v1';

@Injectable({ providedIn: 'root' })
export class MockPerfilApi {
  private readonly auth = inject(AuthService);
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly perfisEmMemoria = new Map<string, PerfilUsuario>();

  getPerfil(): Observable<PerfilUsuario> {
    const usuario = this.auth.usuario();
    if (!usuario) return this.erro(401, 'É necessário entrar para consultar o perfil.');

    const perfil = this.ler(usuario.id) ?? this.criarPerfil(usuario);
    return of(this.copiar(perfil)).pipe(delay(200));
  }

  atualizarPerfil(dados: AtualizarPerfilRequest): Observable<PerfilUsuario> {
    const usuario = this.auth.usuario();
    if (!usuario) return this.erro(401, 'É necessário entrar para atualizar o perfil.');

    const nome = dados.nome.trim();
    if (!nome) return this.erro(400, 'Informe um nome válido.');

    const atual = this.ler(usuario.id) ?? this.criarPerfil(usuario);
    const atualizado: PerfilUsuario = {
      ...atual,
      nome,
      area: dados.area.trim() || null,
      interesses: this.limpar(dados.interesses),
      categoriasFavoritas: this.limpar(dados.categoriasFavoritas),
    };
    this.gravar(atualizado);
    return of(this.copiar(atualizado)).pipe(delay(200));
  }

  private criarPerfil(usuario: Usuario): PerfilUsuario {
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      matricula: usuario.matricula ?? null,
      perfil: usuario.perfil,
      pontos: usuario.pontos ?? 0,
      area: usuario.area ?? null,
      interesses: [...(usuario.interesses ?? [])],
      categoriasFavoritas: [...(usuario.categoriasFavoritas ?? [])],
    };
  }

  private ler(id: string): PerfilUsuario | null {
    const emMemoria = this.perfisEmMemoria.get(id);
    if (emMemoria) return this.copiar(emMemoria);
    if (!this.noNavegador) return null;

    try {
      const bruto = localStorage.getItem(this.chave(id));
      if (!bruto) return null;
      const salvo: unknown = JSON.parse(bruto);
      return this.ehPerfilUsuario(salvo, id) ? this.copiar(salvo) : null;
    } catch {
      return null;
    }
  }

  private gravar(perfil: PerfilUsuario): void {
    const copia = this.copiar(perfil);
    this.perfisEmMemoria.set(perfil.id, copia);
    if (!this.noNavegador) return;

    try {
      localStorage.setItem(this.chave(perfil.id), JSON.stringify(copia));
    } catch {
      // O estado permanece disponível em memória nesta sessão.
    }
  }

  private ehPerfilUsuario(valor: unknown, id: string): valor is PerfilUsuario {
    if (typeof valor !== 'object' || valor === null) return false;
    const perfil = valor as Record<string, unknown>;
    return (
      perfil['id'] === id &&
      typeof perfil['nome'] === 'string' &&
      typeof perfil['email'] === 'string' &&
      (perfil['perfil'] === 'ALUNO' ||
        perfil['perfil'] === 'PROFESSOR' ||
        perfil['perfil'] === 'ADMIN') &&
      typeof perfil['pontos'] === 'number' &&
      (perfil['area'] === null || typeof perfil['area'] === 'string') &&
      Array.isArray(perfil['interesses']) &&
      perfil['interesses'].every((item: unknown) => typeof item === 'string') &&
      Array.isArray(perfil['categoriasFavoritas']) &&
      perfil['categoriasFavoritas'].every((item: unknown) => typeof item === 'string')
    );
  }

  private copiar(perfil: PerfilUsuario): PerfilUsuario {
    return {
      ...perfil,
      interesses: [...perfil.interesses],
      categoriasFavoritas: [...perfil.categoriasFavoritas],
    };
  }

  private limpar(valores: string[]): string[] {
    return [...new Set(valores.map((valor) => valor.trim()).filter(Boolean))];
  }

  private chave(id: string): string {
    return `${CHAVE_PERFIL}.${encodeURIComponent(id)}`;
  }

  private erro(status: number, mensagem: string): Observable<never> {
    return throwError(
      () =>
        new HttpErrorResponse({
          status,
          statusText: status === 401 ? 'Unauthorized' : 'Bad Request',
          error: { error: mensagem },
        }),
    );
  }
}
