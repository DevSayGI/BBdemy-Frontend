import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { CATEGORIAS, CursoGestao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService, ehNaoEncontrado } from '../gestao-cursos/gestao-cursos.service';
import { ACCEPT, Material, TAMANHO_MAXIMO, formatarTamanho, validarArquivos } from './materiais';

type Estado = 'carregando' | 'pronto' | 'nao-encontrado' | 'sem-permissao' | 'erro';

/** Texto só com espaços não vale como preenchido. */
function naoVazio(controle: AbstractControl<string>): ValidationErrors | null {
  return controle.value.trim() ? null : { required: true };
}

/**
 * FE-10 · Edição de curso   (rota /professor/cursos/:id/editar)
 *
 * O instrutor altera título, descrição, categoria e materiais de apoio. Ao enviar, o curso
 * volta para a fila de curadoria (status "Em revisão") e o instrutor acompanha na tela de status.
 */
@Component({
  selector: 'app-edicao-curso',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './edicao-curso.component.html',
  styleUrl: './edicao-curso.component.css',
})
export class EdicaoCursoComponent {
  private readonly cursos = inject(GestaoCursosService);
  private readonly usuario = inject(AuthService).usuario;
  private readonly router = inject(Router);

  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly form = inject(NonNullableFormBuilder).group({
    titulo: ['', [naoVazio, Validators.maxLength(120)]],
    descricao: ['', Validators.maxLength(1000)],
    categoria: ['', Validators.required],
  });

  protected readonly estado = signal<Estado>('carregando');
  protected readonly curso = signal<CursoGestao | null>(null);
  protected readonly categorias = signal<string[]>([...CATEGORIAS]);
  protected readonly materiais = signal<Material[]>([]);
  protected readonly errosUpload = signal<string[]>([]);
  protected readonly arrastando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly erroEnvio = signal<string | null>(null);

  protected readonly accept = ACCEPT;
  protected readonly limiteMb = TAMANHO_MAXIMO / 1024 / 1024;
  protected readonly formatar = formatarTamanho;

  /** Valores de quando a tela abriu, usados pelo botão "Desfazer". */
  private original: { titulo: string; descricao: string; categoria: string; materiais: Material[] } | null = null;

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.estado.set('carregando');
    this.cursos.obter(this.id).subscribe({
      next: (curso) => {
        const eu = this.usuario();
        // TODO(BE): falta o back-end: ele não confere se o usuário é o autor. Esta checagem existe só na tela.
        if (!curso.demo && curso.autorId !== eu?.id) {
          this.estado.set('sem-permissao');
          return;
        }
        if (!this.categorias().includes(curso.categoria)) {
          this.categorias.update((lista) => [...lista, curso.categoria]);
        }
        const valores = { titulo: curso.titulo, descricao: curso.descricao, categoria: curso.categoria };
        const materiais = curso.materiais.map((nome) => ({ nome }));
        this.curso.set(curso);
        this.form.reset(valores);
        this.materiais.set(materiais);
        this.original = { ...valores, materiais };
        this.estado.set('pronto');
      },
      error: (erro: unknown) => this.estado.set(ehNaoEncontrado(erro) ? 'nao-encontrado' : 'erro'),
    });
  }

  protected invalido(campo: 'titulo' | 'descricao' | 'categoria'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  // ---------------- arquivos de apoio ----------------

  protected aoEscolher(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    this.adicionar(Array.from(entrada.files ?? []));
    entrada.value = ''; // permite escolher o mesmo arquivo de novo depois de remover
  }

  protected aoArrastar(evento: DragEvent): void {
    evento.preventDefault(); // sem isso o navegador não deixa soltar o arquivo aqui
    this.arrastando.set(true);
  }

  protected aoSoltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(false);
    this.adicionar(Array.from(evento.dataTransfer?.files ?? []));
  }

  protected removerMaterial(indice: number): void {
    this.materiais.update((lista) => lista.filter((_, i) => i !== indice));
  }

  private adicionar(arquivos: File[]): void {
    const { aceitos, erros } = validarArquivos(arquivos, this.materiais());
    this.errosUpload.set(erros);
    if (aceitos.length) this.materiais.update((lista) => [...lista, ...aceitos]);
  }

  // ---------------- ações ----------------

  protected desfazer(): void {
    if (!this.original) return;
    const { materiais, ...valores } = this.original;
    this.form.reset(valores);
    this.materiais.set(materiais);
    this.errosUpload.set([]);
    this.erroEnvio.set(null);
  }

  protected enviar(): void {
    this.erroEnvio.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);

    this.cursos
      .enviarAlteracoes(this.id, {
        titulo: v.titulo.trim(),
        descricao: v.descricao.trim(),
        categoria: v.categoria,
        // TODO(BE): falta o back-end: upload de arquivos. Por enquanto só os nomes são guardados.
        materiais: this.materiais().map((m) => m.nome),
      })
      .subscribe({
        next: () => void this.router.navigate(['/professor/cursos', this.id], { queryParams: { aviso: 'enviado' } }),
        error: (erro: unknown) => {
          this.enviando.set(false);
          this.erroEnvio.set(
            erro instanceof HttpErrorResponse && erro.status === 0
              ? 'Sem conexão com o servidor. Verifique se o back-end está no ar.'
              : 'Não foi possível enviar as alterações. Tente novamente em instantes.',
          );
        },
      });
  }
}
