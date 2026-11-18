import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, catchError, map, of, switchMap, tap } from 'rxjs';
import { CursoDataService } from '../cursos/curso-data.service';
import { Aula, CursoDetalhe } from '../cursos/curso.models';
import { ROTULO_MATERIAL } from '../cursos/detalhe/curso-detalhe.component';
import { AprendizadoService } from './aprendizado.service';
import { ProgressoCurso } from './aprendizado.models';
import { ProgressoComponent } from './progresso.component';

class CursoIndisponivel extends Error {}

/** Apenas provedores conhecidos são convertidos para iframe. */
export function urlEmbed(valor: string | null): string | null {
  try {
    const u = new URL(valor ?? '');
    if (u.protocol !== 'https:') return null;
    const youtube = [
      'youtube.com',
      'www.youtube.com',
      'm.youtube.com',
      'www.youtube-nocookie.com',
    ].includes(u.hostname);
    const id =
      u.hostname === 'youtu.be'
        ? u.pathname.slice(1)
        : youtube
          ? u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]
          : null;
    if (id && /^[\w-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(u.hostname)) {
      const vimeo = u.pathname.match(/\/(?:video\/)?(\d+)$/)?.[1];
      if (vimeo) return `https://player.vimeo.com/video/${vimeo}`;
    }
  } catch {
    /* URL inválida */
  }
  return null;
}
export function urlSegura(valor: string | null): string | null {
  if (valor === '/videos/aula-demo.webm') return valor;
  if (valor?.startsWith('/materiais/') && !valor.includes('..') && !valor.includes('\\'))
    return valor;
  try {
    const u = new URL(valor ?? '');
    return ['http:', 'https:'].includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}
@Component({
  selector: 'app-player',
  imports: [RouterLink, ProgressoComponent],
  templateUrl: './player.component.html',
  styleUrl: './aprendizado.css',
})
export class PlayerComponent {
  readonly id = input.required<string>();
  readonly aula = input<string>();
  private readonly cursos = inject(CursoDataService);
  protected readonly dados = inject(AprendizadoService);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly curso = signal<CursoDetalhe | null>(null);
  protected readonly progresso = signal<ProgressoCurso | null>(null);
  protected readonly atual = signal<Aula | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');
  protected readonly salvando = signal(false);
  protected readonly falhaVideo = signal(false);
  protected readonly aba = signal<'resumo' | 'materiais'>('resumo');
  protected readonly indice = computed(
    () => this.curso()?.aulas.findIndex((a) => a.id === this.atual()?.id) ?? -1,
  );
  protected readonly grupos = computed(() => {
    const grupos = new Map<string, Aula[]>();
    for (const aula of this.curso()?.aulas ?? []) {
      const nome = aula.modulo || 'Conteúdo do curso';
      grupos.set(nome, [...(grupos.get(nome) ?? []), aula]);
    }
    return [...grupos].map(([nome, aulas]) => ({ nome, aulas }));
  });
  protected readonly materiais = computed(() =>
    (this.curso()?.materiais ?? []).filter((m) => !m.aulaId || m.aulaId === this.atual()?.id),
  );
  protected readonly embed = computed(() => {
    const url = urlEmbed(this.atual()?.videoUrl ?? null);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });
  protected readonly video = computed(() => urlSegura(this.atual()?.videoUrl ?? null));
  protected readonly seguro = urlSegura;
  protected readonly rotuloMaterial = ROTULO_MATERIAL;
  private ultimaConclusao = false;
  protected readonly concluida = computed(
    () => this.progresso()?.aulasConcluidas.includes(this.atual()?.id ?? '') ?? false,
  );
  constructor() {
    toObservable(this.id)
      .pipe(
        tap(() => {
          this.carregando.set(true);
          this.erro.set('');
          this.curso.set(null);
          this.atual.set(null);
          this.progresso.set(null);
        }),
        switchMap((id) =>
          this.cursos.obter(id).pipe(
            switchMap((curso) => {
              if (curso.status !== 'PUBLICADO') throw new CursoIndisponivel();
              // Quem chega pelo link direto ainda não está inscrito: inscreve antes de
              // gravar progresso, para histórico e página do curso ficarem de acordo.
              // Se a inscrição falhar (ex.: já inscrito), segue: o progresso diz se há acesso.
              const inscricao$ = curso.iniciado
                ? of(undefined)
                : this.cursos.iniciar(curso.id).pipe(catchError(() => of(undefined)));
              return inscricao$.pipe(
                switchMap(() => this.dados.progresso(curso)),
                map((progresso) => ({ curso: { ...curso, iniciado: true }, progresso })),
              );
            }),
            catchError((e: unknown) => {
              this.erro.set(
                e instanceof CursoIndisponivel ||
                  (e instanceof HttpErrorResponse && e.status === 404)
                  ? 'Este curso não existe ou não está disponível.'
                  : 'Não foi possível carregar as aulas e o progresso.',
              );
              this.carregando.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ curso, progresso }) => {
        this.curso.set(curso);
        this.progresso.set(progresso);
        this.carregando.set(false);
        const aula =
          curso.aulas.find((a) => a.id === this.aula()) ??
          curso.aulas.find((a) => a.id === progresso.ultimaAulaId) ??
          curso.aulas.find((a) => a.id === progresso.proximaAulaId) ??
          curso.aulas[0];
        if (aula) this.abrir(aula);
      });
  }
  protected abrir(aula: Aula): void {
    if (this.salvando()) return;
    this.atual.set(aula);
    this.falhaVideo.set(false);
    this.salvar(false);
  }
  protected mover(delta: number): void {
    const aula = this.curso()?.aulas[this.indice() + delta];
    if (aula) this.abrir(aula);
  }
  /** "Tentar novamente" repete a última ação: registrar acesso ou concluir a aula. */
  protected repetir(): void {
    this.salvar(this.ultimaConclusao);
  }

  protected salvar(concluir: boolean): void {
    const curso = this.curso();
    const aula = this.atual();
    if (!curso || !aula || this.salvando()) return;
    this.ultimaConclusao = concluir;
    this.salvando.set(true);
    this.erro.set('');
    this.dados.registrar(curso, aula.id, concluir).subscribe({
      next: (p) => {
        this.progresso.set(p);
        this.salvando.set(false);
      },
      error: () => {
        this.salvando.set(false);
        this.erro.set('Não foi possível salvar seu progresso. Tente novamente.');
      },
    });
  }
}
