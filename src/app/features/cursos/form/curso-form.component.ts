// =====================================================================
// FE-8 · Tela de criação e edição de curso
// (rotas /professor/cursos/novo e /professor/cursos/:id/editar)
// =====================================================================
// - "Salvar rascunho" só exige o título.
// - "Enviar para aprovação" exige o curso completo (ver curso-form.regras.ts).

import { Location } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { StatusCurso } from '../../home/home.models';
import { STATUS_CURSO } from '../../home/professor/home-professor.component';
import { GestaoCursosService } from '../../gestao-cursos/gestao-cursos.service';
import { CursoDataService } from '../curso-data.service';
import { Aula, CursoDetalhe, CursoEdicao, Material } from '../curso.models';
import { CATEGORIAS, podeEditar, problemasDeEnvio } from './curso-form.regras';
import { CursosSemelhantesComponent } from '../semelhantes/cursos-semelhantes.component';
import { EstruturaCursoComponent } from './estrutura/estrutura-curso.component';

type Carregamento = 'carregando' | 'pronto' | 'erro';
type Acao = 'ocioso' | 'salvando' | 'enviando';

@Component({
  selector: 'app-curso-form',
  imports: [ReactiveFormsModule, RouterLink, EstruturaCursoComponent, CursosSemelhantesComponent],
  templateUrl: './curso-form.component.html',
  styleUrl: './curso-form.component.css',
})
export class CursoFormComponent {
  private readonly dados = inject(CursoDataService);
  private readonly gestaoCursos = inject(GestaoCursosService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly location = inject(Location);

  /** Parâmetro da rota; vazio na criação de um curso novo. */
  readonly id = input<string>();

  protected readonly categorias = CATEGORIAS;
  protected readonly carregamento = signal<Carregamento>('carregando');
  protected readonly acao = signal<Acao>('ocioso');
  protected readonly cursoId = signal<string | null>(null);
  protected readonly status = signal<StatusCurso | null>(null);
  protected readonly aulas = signal<Aula[]>([]);
  protected readonly materiais = signal<Material[]>([]);
  protected readonly mensagem = signal<string | null>(null);
  protected readonly erro = signal<string | null>(null);
  protected readonly problemas = signal<string[]>([]);
  /** Conta os salvamentos: a cada um, o alerta de cursos semelhantes (FE-19) é refeito. */
  protected readonly salvamentos = signal(0);

  protected readonly editavel = computed(() => podeEditar(this.status()));
  protected readonly infoStatus = computed(() => {
    const status = this.status();
    return status ? STATUS_CURSO[status] : null;
  });

  protected readonly form = this.fb.group({
    // pattern: não deixa passar um título só com espaços
    titulo: ['', [Validators.required, Validators.pattern(/\S/)]],
    descricao: [''],
    categoria: [''],
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => (id ? this.carregar(id) : this.carregamento.set('pronto')));
    });

    // A lista de problemas vale para o que foi enviado: mudou algo, ela sai da tela.
    effect(() => {
      this.aulas();
      this.materiais();
      this.problemas.set([]);
    });
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.problemas.set([]));
  }

  protected carregar(id: string = this.id() ?? ''): void {
    this.carregamento.set('carregando');
    this.dados.obter(id).subscribe({
      next: (curso) => {
        this.aplicar(curso);
        this.form.patchValue(curso);
        // "Sem categoria" é só texto de reserva da conversão, não uma escolha.
        if (!CATEGORIAS.some((c) => c === curso.categoria)) this.form.controls.categoria.reset();
        this.carregamento.set('pronto');
      },
      error: () => this.carregamento.set('erro'),
    });
  }

  protected tituloInvalido(): boolean {
    const c = this.form.controls.titulo;
    return c.invalid && c.touched;
  }

  protected salvarRascunho(): void {
    this.problemas.set([]);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.problemas.set(['Informe o título para salvar o rascunho.']);
      return;
    }
    this.persistir('RASCUNHO', 'salvando');
  }

  protected enviarParaAprovacao(): void {
    const problemas = problemasDeEnvio(this.lerCurso());
    this.problemas.set(problemas);
    if (problemas.length > 0) {
      this.form.markAllAsTouched();
      return;
    }
    this.persistir('EM_REVISAO', 'enviando');
  }

  private persistir(status: StatusCurso, acao: Acao): void {
    if (this.acao() !== 'ocioso') return;

    this.acao.set(acao);
    this.mensagem.set(null);
    this.erro.set(null);
    this.dados.salvar(this.lerCurso(), status, this.cursoId()).subscribe({
      next: (curso) => {
        this.aplicar(curso);
        if (status === 'EM_REVISAO') this.gestaoCursos.registrarEnvio(curso);
        this.acao.set('ocioso');
        this.salvamentos.update((n) => n + 1);
        this.mensagem.set(
          status === 'RASCUNHO'
            ? 'Rascunho salvo. Você pode continuar editando quando quiser.'
            : 'Curso enviado para aprovação. Você será avisado quando a curadoria responder.',
        );
        // Curso novo ganhou id: um F5 a partir daqui reabre o rascunho em vez de perdê-lo.
        this.location.replaceState(`/professor/cursos/${curso.id}/editar`);
      },
      error: () => {
        this.acao.set('ocioso');
        this.erro.set('Não foi possível salvar o curso agora. Seus dados continuam nesta tela.');
      },
    });
  }

  private aplicar(curso: CursoDetalhe): void {
    this.cursoId.set(curso.id);
    this.status.set(curso.status);
    this.aulas.set(curso.aulas);
    this.materiais.set(curso.materiais);
    if (podeEditar(curso.status)) this.form.enable();
    else this.form.disable();
  }

  private lerCurso(): CursoEdicao {
    const { titulo, descricao, categoria } = this.form.getRawValue();
    return {
      titulo: titulo.trim(),
      descricao: descricao.trim(),
      categoria,
      aulas: this.aulas(),
      materiais: this.materiais(),
    };
  }
}
