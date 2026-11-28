import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { CATEGORIAS } from '../gestao-cursos/gestao.models';
import { PerfilService } from './perfil.service';
import type { AtualizarPerfilRequest, PerfilUsuario } from './perfil.service';

const CATEGORIAS_CONHECIDAS: readonly string[] = CATEGORIAS;

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './perfil.component.html',
  styleUrls: ['./perfil.component.css'],
})
export class PerfilComponent implements OnInit {
  protected readonly perfilForm = new FormGroup({
    nome: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
    pontos: new FormControl({ value: 0, disabled: true }, { nonNullable: true }),
    area: new FormControl('', { nonNullable: true }),
  });
  protected readonly novoInteresse = new FormControl('', { nonNullable: true });
  protected readonly categorias = CATEGORIAS;
  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly erroCarregamento = signal(false);
  protected readonly mensagem = signal<{ texto: string; tipo: 'erro' | 'sucesso' } | null>(null);
  protected readonly perfil = signal<PerfilUsuario | null>(null);
  protected readonly interesses = signal<string[]>([]);
  protected readonly categoriasFavoritas = signal<string[]>([]);
  protected readonly categoriasDisponiveis = computed(() => {
    const adicionais = this.categoriasFavoritas().filter(
      (categoria) => !CATEGORIAS_CONHECIDAS.includes(categoria),
    );
    return [...this.categorias, ...adicionais];
  });
  protected readonly inicial = computed(
    () => this.perfil()?.nome.trim().charAt(0).toUpperCase() || 'U',
  );

    private readonly auth = inject(AuthService);
    private readonly perfilService = inject(PerfilService);


  ngOnInit(): void {
    this.carregarPerfil();
  }

  protected carregarPerfil(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(false);
    this.mensagem.set(null);

    this.perfilService
      .getPerfil()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (perfil) => this.aplicarPerfil(perfil),
        error: () => this.erroCarregamento.set(true),
      });
  }

  protected salvar(): void {
    const nome = this.perfilForm.controls.nome.value.trim();
    if (!nome) {
      this.perfilForm.controls.nome.setErrors({ required: true });
      this.perfilForm.controls.nome.markAsTouched();
      return;
    }

    const dados: AtualizarPerfilRequest = {
      nome,
      area: this.perfilForm.controls.area.value.trim(),
      interesses: this.interesses(),
      categoriasFavoritas: this.categoriasFavoritas(),
    };

    this.salvando.set(true);
    this.mensagem.set(null);

    this.perfilService
      .atualizarPerfil(dados)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: (perfil) => {
          this.aplicarPerfil(perfil);
          const nomeSincronizado = this.auth.atualizarNomeUsuarioAtual(perfil.nome);
          this.mensagem.set(
            nomeSincronizado
              ? { texto: 'Perfil atualizado com sucesso.', tipo: 'sucesso' }
              : {
                  texto: 'Perfil salvo, mas não foi possível atualizar o nome da sessão.',
                  tipo: 'erro',
                },
          );
        },
        error: () =>
          this.mensagem.set({
            texto: 'Não foi possível salvar seu perfil. Tente novamente.',
            tipo: 'erro',
          }),
      });
  }

protected adicionarInteresse(event?: Event): void {
  event?.preventDefault();

  const novo = this.novoInteresse.value.trim();

  if (
    !novo ||
    this.interesses().some(
      (interesse) => interesse.toLocaleLowerCase() === novo.toLocaleLowerCase(),
    )
  ) {
    this.novoInteresse.setValue('');
    return;
  }

  this.interesses.update((atuais) => [...atuais, novo]);
  this.novoInteresse.setValue('');
}

protected removerInteresse(interesseRemovido: string): void {
  this.interesses.update((atuais) =>
    atuais.filter((interesse) => interesse !== interesseRemovido),
  );
}

protected alternarCategoria(categoria: string): void {
  this.categoriasFavoritas.update((atuais) =>
    atuais.includes(categoria)
      ? atuais.filter((selecionada) => selecionada !== categoria)
      : [...atuais, categoria],
  );
}

private aplicarPerfil(perfil: PerfilUsuario): void {
  this.perfil.set(perfil);
  this.perfilForm.patchValue({
    nome: perfil.nome ?? '',
    email: perfil.email ?? '',
    pontos: perfil.pontos ?? 0,
    area: perfil.area ?? '',
  });

  this.interesses.set(perfil.interesses ?? []);
  this.categoriasFavoritas.set(perfil.categoriasFavoritas ?? []);
}
}