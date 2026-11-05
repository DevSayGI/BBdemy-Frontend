import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';
import { TEXTO_MAXIMO, TEXTO_MINIMO, TITULO_MAXIMO, TITULO_MINIMO, Topico } from './forum.models';
import { ForumService } from './forum.service';

type Filtro = 'todas' | 'sem-resposta' | 'resolvidas';

/** Tira acentos e maiúsculas para a busca ("Instalação" encontra "instalacao"). */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/**
 * FE-12A · Fórum dentro do curso   (rotas /aluno/cursos/:id/forum e /professor/cursos/:id/forum)
 *
 * Lista as perguntas do curso, com busca e filtro, e permite fazer uma nova pergunta.
 * A mesma tela atende aluno e professor (a rota diz qual em `data.area`).
 */
@Component({
  selector: 'app-forum-lista',
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './forum-lista.component.html',
  styleUrl: './forum-lista.component.css',
})
export class ForumListaComponent {
  private readonly forum = inject(ForumService);
  private readonly cursos = inject(GestaoCursosService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute).snapshot;

  protected readonly cursoId = this.rota.paramMap.get('id') ?? '';
  protected readonly area: 'aluno' | 'professor' = this.rota.data['area'] ?? 'aluno';
  /** O botão "voltar" leva ao catálogo (aluno) ou à tela de status do curso (professor). */
  protected readonly voltarPara = this.area === 'professor' ? ['/professor/cursos', this.cursoId] : ['/aluno/catalogo'];
  protected readonly baseTopico = [`/${this.area}/cursos`, this.cursoId, 'forum'];

  protected readonly carregando = signal(true);
  protected readonly erro = signal(false);
  protected readonly topicos = signal<Topico[]>([]);
  protected readonly tituloCurso = signal<string | null>(null);
  protected readonly busca = signal('');
  protected readonly filtro = signal<Filtro>('todas');
  protected readonly formAberto = signal(false);
  protected readonly publicando = signal(false);
  protected readonly erroPublicar = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    titulo: ['', [Validators.required, Validators.minLength(TITULO_MINIMO), Validators.maxLength(TITULO_MAXIMO)]],
    texto: ['', [Validators.required, Validators.minLength(TEXTO_MINIMO), Validators.maxLength(TEXTO_MAXIMO)]],
  });
  protected readonly limites = { TITULO_MINIMO, TITULO_MAXIMO, TEXTO_MINIMO, TEXTO_MAXIMO };

  protected readonly visiveis = computed(() => {
    const termo = normalizar(this.busca().trim());
    const filtro = this.filtro();
    return this.topicos().filter((t) => {
      if (filtro === 'sem-resposta' && t.respostas.length > 0) return false;
      if (filtro === 'resolvidas' && !t.resolvido) return false;
      return !termo || normalizar(`${t.titulo} ${t.texto}`).includes(termo);
    });
  });

  constructor() {
    this.carregar();
    // O título do curso é só um enfeite do cabeçalho: se não achar, o fórum abre mesmo assim.
    this.cursos
      .obter(this.cursoId)
      .pipe(catchError(() => of(null)))
      .subscribe((curso) => this.tituloCurso.set(curso?.titulo ?? null));
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(false);
    this.forum.listar(this.cursoId).subscribe({
      next: (lista) => {
        this.topicos.set(lista);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }

  protected aoDigitarBusca(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
  }

  protected alternarFormulario(): void {
    this.formAberto.update((aberto) => !aberto);
    this.erroPublicar.set(null);
  }

  protected invalido(campo: 'titulo' | 'texto'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected publicar(): void {
    this.erroPublicar.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.publicando.set(true);
    this.forum.criar(this.cursoId, this.form.getRawValue()).subscribe({
      next: (topico) => {
        this.publicando.set(false);
        void this.router.navigate([...this.baseTopico, topico.id]);
      },
      error: () => {
        this.publicando.set(false);
        this.erroPublicar.set('Não foi possível publicar a pergunta. Tente novamente em instantes.');
      },
    });
  }
}
