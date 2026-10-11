import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';

import { USE_MOCK_API } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';

/** Aceita e-mail válido ou matrícula (letra opcional + dígitos, ex.: F123456). */
function emailOuMatricula(controle: AbstractControl<string>): ValidationErrors | null {
  const valor = (controle.value ?? '').trim();
  if (!valor) return null;
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const matricula = /^[a-zA-Z]?\d{4,10}$/;
  return email.test(valor) || matricula.test(valor) ? null : { formato: true };
}

type Status = 'ocioso' | 'enviando' | 'sucesso';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Query params (via withComponentInputBinding). */
  readonly motivo = input<string>();
  readonly returnUrl = input<string>();

  protected readonly modoDemo = USE_MOCK_API;
  protected readonly status = signal<Status>('ocioso');
  protected readonly erro = signal<string | null>(null);
  protected readonly mostrarSenha = signal(false);
  protected readonly enviado = signal(false);

  protected readonly form = this.fb.group({
    login: ['', [Validators.required, emailOuMatricula]],
    senha: ['', [Validators.required]],
  });

  protected campoInvalido(nome: 'login' | 'senha'): boolean {
    const c = this.form.controls[nome];
    return c.invalid && (c.touched || this.enviado());
  }

  protected entrar(): void {
    this.enviado.set(true);
    this.erro.set(null);
    if (this.form.invalid || this.status() !== 'ocioso') {
      this.form.markAllAsTouched();
      return;
    }

    this.status.set('enviando');
    const { login, senha } = this.form.getRawValue();

    this.auth.login({ login: login.trim(), senha }).subscribe({
      next: () => {
        this.status.set('sucesso');
        this.form.disable();
        setTimeout(() => void this.router.navigateByUrl(this.destinoPosLogin()), 700);
      },
      error: (e: unknown) => {
        this.status.set('ocioso');
        this.form.controls.senha.reset(); // nunca mantém a senha após falha
        this.enviado.set(false);
        this.erro.set(this.mensagemDeErro(e));
      },
    });
  }

  protected entrarComSso(): void {
    this.erro.set(null);
    if (!this.auth.loginSso()) {
      this.erro.set(
        'O acesso via SSO corporativo ainda não está disponível. Entre com seu e-mail ou matrícula e senha.',
      );
    }
  }

  private destinoPosLogin(): string {
    const url = this.returnUrl();
    // Só aceita caminhos internos; os guards de perfil barram rotas de outro perfil.
    return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login')
      ? url
      : this.auth.rotaHome();
  }

  private mensagemDeErro(e: unknown): string {
    if (e instanceof HttpErrorResponse) {
      switch (e.status) {
        case 400:
        case 401:
          return 'E-mail/matrícula ou senha inválidos. Confira os dados e tente novamente.';
        case 403:
          return 'Seu usuário não tem permissão para acessar o BBdemy. Procure o administrador.';
        case 423:
          return 'Seu acesso está bloqueado. Procure o administrador da plataforma.';
        case 0:
          return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
      }
    }
    return 'Ocorreu um erro inesperado. Tente novamente em instantes.';
  }
}
