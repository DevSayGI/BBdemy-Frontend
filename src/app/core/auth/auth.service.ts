import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, switchMap } from 'rxjs';

import { API_URL, SSO_URL, USE_MOCK_API } from '../api.config';
import { MockAuthApi } from '../mock/mock-auth.api';
import {
  HOME_POR_PERFIL,
  LoginRequest,
  LoginResponse,
  Perfil,
  Sessao,
  TokenResponse,
  Usuario,
} from './auth.models';
import { expiracaoDoToken, tokenExpirado } from './jwt';
import { SessionStorageService } from './session-storage.service';

export type MotivoSaida = 'logout' | 'sessao-expirada';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(SessionStorageService);
  private readonly mockApi = inject(MockAuthApi);
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly sessao = signal<Sessao | null>(null);
  private timerExpiracao: ReturnType<typeof setTimeout> | undefined;
  /** Sessão salva que já estava vencida ao abrir o app (para avisar o usuário uma vez). */
  private expirouAntesDeIniciar = false;

  readonly usuario = computed<Usuario | null>(() => this.sessao()?.usuario ?? null);
  readonly autenticado = computed(() => this.sessao() !== null);

  constructor() {
    const salva = this.storage.ler();
    if (salva && !tokenExpirado(salva.token)) {
      this.iniciarSessao(salva, false);
    } else if (salva) {
      this.storage.limpar();
      this.expirouAntesDeIniciar = true;
    }
  }

  get token(): string | null {
    return this.sessao()?.token ?? null;
  }

  login(credenciais: LoginRequest): Observable<Usuario> {
    if (USE_MOCK_API) {
      return this.mockApi.login(credenciais).pipe(
        map((resposta: LoginResponse) => {
          this.iniciarSessao({ token: resposta.token, usuario: resposta.usuario }, true);
          return resposta.usuario;
        }),
      );
    }

    return this.http
      .post<TokenResponse>(`${API_URL}/auth/login`, {
        login: credenciais.login,
        senha: credenciais.senha,
      })
      .pipe(
        switchMap((resposta) =>
          this.http
            .get<{ id: string; nome: string; email: string; perfil: Perfil }>(
              `${API_URL}/auth/usuario/me`,
              {
                headers: {
                  Authorization: `${resposta.tipo} ${resposta.accessToken}`,
                },
              },
            )
            .pipe(
              map(({ id, nome, email, perfil }) => {
                const usuario: Usuario = { id, nome, email, perfil: perfil };
                const sessao: Sessao = {
                  token: resposta.accessToken,
                  usuario,
                };

                this.iniciarSessao(sessao, true);
                return usuario;
              }),
            ),
        ),
      );
  }

  /** Inicia o fluxo SSO. Retorna false quando o SSO ainda não está configurado. */
  loginSso(): boolean {
    if (!SSO_URL || !this.noNavegador) return false;
    window.location.href = SSO_URL;
    return true;
  }

  logout(motivo: MotivoSaida = 'logout'): void {
    this.encerrarSessao();
    void this.router.navigate(['/login'], { queryParams: { motivo } });
  }

  /** Situação da sessão atual. Se o token expirou, a sessão local já é encerrada. */
  estadoSessao(): 'valida' | 'expirada' | 'ausente' {
    const atual = this.sessao();
    if (!atual) {
      const expirou = this.expirouAntesDeIniciar;
      this.expirouAntesDeIniciar = false;
      return expirou ? 'expirada' : 'ausente';
    }
    if (tokenExpirado(atual.token)) {
      this.encerrarSessao();
      return 'expirada';
    }
    return 'valida';
  }

  temPerfil(...perfis: Perfil[]): boolean {
    const usuario = this.usuario();
    return !!usuario && perfis.includes(usuario.perfil);
  }

  rotaHome(): string {
    const usuario = this.usuario();
    return usuario ? HOME_POR_PERFIL[usuario.perfil] : '/login';
  }

  atualizarNomeUsuarioAtual(nome: string): boolean {
    const sessao = this.sessao();
    if (!sessao) return false;

    this.iniciarSessao(
      {
        ...sessao,
        usuario: { ...sessao.usuario, nome },
      },
      true,
    );
    return true;
  }

  private iniciarSessao(sessao: Sessao, persistir: boolean): void {
    this.sessao.set(sessao);
    if (persistir) this.storage.salvar(sessao);
    this.agendarExpiracao(sessao.token);
  }

  private encerrarSessao(): void {
    if (this.timerExpiracao) clearTimeout(this.timerExpiracao);
    this.timerExpiracao = undefined;
    this.storage.limpar();
    this.sessao.set(null);
  }

  private agendarExpiracao(token: string): void {
    if (this.timerExpiracao) clearTimeout(this.timerExpiracao);
    const expiraEm = expiracaoDoToken(token);
    if (!this.noNavegador || expiraEm === null) return;
    const restante = expiraEm - Date.now();
    // setTimeout aceita no máximo ~24,8 dias
    this.timerExpiracao = setTimeout(
      () => this.logout('sessao-expirada'),
      Math.max(0, Math.min(restante, 2_147_483_647)),
    );
  }
}
