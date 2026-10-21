import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Sessao } from './auth.models';

/**
 * Persiste a sessão (token + dados do usuário) no sessionStorage.
 * - A senha nunca é armazenada.
 * - A sessão some ao fechar a aba.
 * - No servidor (SSR) não há storage: todas as operações viram no-op.
 */
@Injectable({ providedIn: 'root' })
export class SessionStorageService {
  private readonly chave = 'bbdemy.sessao';
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  ler(): Sessao | null {
    if (!this.noNavegador) return null;
    try {
      const bruto = sessionStorage.getItem(this.chave);
      return bruto ? (JSON.parse(bruto) as Sessao) : null;
    } catch {
      return null;
    }
  }

  salvar(sessao: Sessao): void {
    if (!this.noNavegador) return;
    try {
      sessionStorage.setItem(this.chave, JSON.stringify(sessao));
    } catch {
      /* storage indisponível: a sessão continua apenas em memória */
    }
  }

  limpar(): void {
    if (!this.noNavegador) return;
    try {
      sessionStorage.removeItem(this.chave);
    } catch {
      /* ignora */
    }
  }
}
