import { Component, HostListener, computed, inject, input, signal } from '@angular/core';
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
  protected readonly modalAvaliacao = signal(false);
  protected readonly notaAvaliacao = signal(0);
  protected readonly enviandoAvaliacao = signal(false);
  protected readonly erroAvaliacao = signal('');
  protected readonly avaliacaoEnviada = signal(false);
  protected readonly cursoJaAvaliado = signal(false);
  protected readonly verificandoAvaliacao = signal(false);
  protected readonly avaliacaoVerificada = signal(false);
  protected readonly erroVerificacaoAvaliacao = signal('');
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
  private consultaAvaliacaoId = 0;
  protected readonly concluida = computed(
    () => this.progresso()?.aulasConcluidas.includes(this.atual()?.id ?? '') ?? false,
  );
  constructor() {
    toObservable(this.id)
      .pipe(
        tap(() => {
          this.consultaAvaliacaoId++;
          this.carregando.set(true);
          this.erro.set('');
          this.curso.set(null);
          this.atual.set(null);
          this.progresso.set(null);
          this.modalAvaliacao.set(false);
          this.cursoJaAvaliado.set(false);
          this.verificandoAvaliacao.set(false);
          this.avaliacaoVerificada.set(false);
          this.erroVerificacaoAvaliacao.set('');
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
        if (progresso.percentual >= 100) this.consultarAvaliacao(curso.id);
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
    const progressoAnterior = this.progresso()?.percentual ?? 0;
    this.ultimaConclusao = concluir;
    this.salvando.set(true);
    this.erro.set('');
    this.dados.registrar(curso, aula.id, concluir).subscribe({
      next: (p) => {
        this.progresso.set(p);
        this.salvando.set(false);
        if (concluir && progressoAnterior < 100 && p.percentual >= 100) {
          this.consultarAvaliacao(curso.id);
          this.abrirModalAvaliacao();
        }
      },
      error: () => {
        this.salvando.set(false);
        this.erro.set('Não foi possível salvar seu progresso. Tente novamente.');
      },
    });
  }

  protected fecharModalAvaliacao(): void {
    if (!this.enviandoAvaliacao()) this.modalAvaliacao.set(false);
  }

  protected abrirModalAvaliacao(): void {
    this.notaAvaliacao.set(0);
    this.erroAvaliacao.set('');
    this.avaliacaoEnviada.set(false);
    this.modalAvaliacao.set(true);
  }

  protected consultarAvaliacao(cursoId: string): void {
    const consultaId = ++this.consultaAvaliacaoId;
    this.verificandoAvaliacao.set(true);
    this.avaliacaoVerificada.set(false);
    this.erroVerificacaoAvaliacao.set('');
    this.dados.cursoAvaliado(cursoId).subscribe({
      next: (avaliado) => {
        if (consultaId !== this.consultaAvaliacaoId) return;
        if (this.avaliacaoEnviada() || this.cursoJaAvaliado()) return;
        this.cursoJaAvaliado.set(avaliado);
        this.verificandoAvaliacao.set(false);
        this.avaliacaoVerificada.set(true);
        if (avaliado) this.modalAvaliacao.set(false);
      },
      error: () => {
        if (consultaId !== this.consultaAvaliacaoId) return;
        this.verificandoAvaliacao.set(false);
        this.erroVerificacaoAvaliacao.set('Não foi possível verificar sua avaliação.');
      },
    });
  }

  @HostListener('document:keydown.escape')
  protected fecharModalComEscape(): void {
    this.fecharModalAvaliacao();
  }

  protected enviarAvaliacao(): void {
    const curso = this.curso();
    const nota = this.notaAvaliacao();
    if (!curso || nota < 1 || nota > 5 || this.enviandoAvaliacao()) return;

    this.enviandoAvaliacao.set(true);
    this.erroAvaliacao.set('');
    this.dados.avaliarCurso(curso.id, nota).subscribe({
      next: () => {
        this.enviandoAvaliacao.set(false);
        this.avaliacaoEnviada.set(true);
        this.cursoJaAvaliado.set(true);
        this.verificandoAvaliacao.set(false);
        this.avaliacaoVerificada.set(true);
      },
      error: (erro: unknown) => {
        this.enviandoAvaliacao.set(false);
        if (erro instanceof HttpErrorResponse && erro.status === 409) {
          this.cursoJaAvaliado.set(true);
          this.verificandoAvaliacao.set(false);
          this.avaliacaoVerificada.set(true);
        }
        this.erroAvaliacao.set(
          erro instanceof HttpErrorResponse && erro.status === 409
            ? 'Você já avaliou este curso.'
            : 'Não foi possível enviar sua avaliação. Tente novamente.',
        );
      },
    });
  }
}
