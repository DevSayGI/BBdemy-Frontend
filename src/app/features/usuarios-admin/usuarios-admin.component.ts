import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';

import { USE_MOCK_API } from '../../core/api.config';
import { Perfil } from '../../core/auth/auth.models';
import { UsuarioAdministracao, UsuariosAdminService } from './usuarios-admin.service';

function mensagemDoErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    const corpo: unknown = erro.error;
    if (typeof corpo === 'object' && corpo !== null && 'error' in corpo && typeof corpo.error === 'string') {
      return corpo.error;
    }
    if (erro.status === 409) return 'Já existe um usuário com esse e-mail ou matrícula.';
  }
  return 'Não foi possível cadastrar o usuário. Tente novamente.';
}

@Component({
  selector: 'app-usuarios-admin',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './usuarios-admin.component.html',
  styleUrl: './usuarios-admin.component.css',
})
export class UsuariosAdminComponent {
  private readonly servico = inject(UsuariosAdminService);
  private readonly rota = inject(ActivatedRoute);
  private readonly formulario = inject(NonNullableFormBuilder);

  protected readonly usuarios = signal<UsuarioAdministracao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erroLista = signal(false);
  protected readonly cadastrando = signal(false);
  protected readonly mensagem = signal<string | null>(null);
  protected readonly erroCadastro = signal<string | null>(null);
  protected readonly usuarioEditando = signal<string | null>(null);
  protected readonly salvandoPerfil = signal(false);
  protected readonly erroPerfil = signal<string | null>(null);
  protected readonly modoDemonstracao = USE_MOCK_API;
  protected readonly busca = this.formulario.control(this.rota.snapshot.queryParamMap.get('q') ?? '');
  protected readonly perfilEdicao = this.formulario.control<Perfil>('ALUNO');
  private readonly termoBusca = toSignal(
    this.busca.valueChanges.pipe(startWith(this.busca.value)),
    { initialValue: this.busca.value },
  );
  protected readonly filtrados = computed(() => {
    const termo = this.termoBusca().trim().toLocaleLowerCase('pt-BR');
    if (!termo) return this.usuarios();
    return this.usuarios().filter((usuario) =>
      [usuario.nome, usuario.email, usuario.matricula ?? '']
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(termo),
    );
  });

  protected readonly cadastro = this.formulario.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    matricula: [''],
    senha: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected readonly rotuloPerfil: Record<UsuarioAdministracao['perfil'], string> = {
    ALUNO: 'Aluno',
    PROFESSOR: 'Professor',
    ADMIN: 'Administrador',
  };

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erroLista.set(false);
    this.servico.listar().subscribe({
      next: (usuarios) => {
        this.usuarios.set(usuarios);
        this.carregando.set(false);
      },
      error: () => {
        this.erroLista.set(true);
        this.carregando.set(false);
      },
    });
  }

  protected cadastrar(): void {
    if (this.cadastro.invalid || this.cadastrando()) {
      this.cadastro.markAllAsTouched();
      return;
    }

    const dados = this.cadastro.getRawValue();
    this.cadastrando.set(true);
    this.mensagem.set(null);
    this.erroCadastro.set(null);
    this.servico
      .cadastrar({
        nome: dados.nome.trim(),
        email: dados.email.trim(),
        matricula: dados.matricula.trim() || null,
        senha: dados.senha,
      })
      .subscribe({
        next: (usuario) => {
          this.usuarios.update((atuais) => [usuario, ...atuais]);
          this.cadastro.reset();
          this.mensagem.set(`Usuário ${usuario.nome} cadastrado com sucesso.`);
          this.cadastrando.set(false);
        },
        error: (erro: unknown) => {
          this.erroCadastro.set(mensagemDoErro(erro));
          this.cadastrando.set(false);
        },
      });
  }

  protected editarPerfil(usuario: UsuarioAdministracao): void {
    this.usuarioEditando.set(usuario.id);
    this.perfilEdicao.setValue(usuario.perfil);
    this.erroPerfil.set(null);
  }

  protected cancelarEdicaoPerfil(): void {
    this.usuarioEditando.set(null);
    this.erroPerfil.set(null);
  }

  protected salvarPerfil(usuario: UsuarioAdministracao): void {
    if (this.salvandoPerfil() || this.usuarioEditando() !== usuario.id) return;

    this.salvandoPerfil.set(true);
    this.erroPerfil.set(null);
    this.mensagem.set(null);
    this.servico.alterarPerfil(usuario.id, this.perfilEdicao.value).subscribe({
      next: (atualizado) => {
        this.usuarios.update((atuais) =>
          atuais.map((item) => (item.id === atualizado.id ? atualizado : item)),
        );
        this.usuarioEditando.set(null);
        this.mensagem.set(
          `Perfil de ${atualizado.nome} alterado para ${this.rotuloPerfil[atualizado.perfil]}.`,
        );
        this.salvandoPerfil.set(false);
      },
      error: () => {
        this.erroPerfil.set('Não foi possível atualizar o perfil. Tente novamente.');
        this.salvandoPerfil.set(false);
      },
    });
  }
}
