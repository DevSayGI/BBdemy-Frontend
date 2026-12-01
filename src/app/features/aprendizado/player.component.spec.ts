import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { CursoDataService, paraCursoDetalhe } from '../cursos/curso-data.service';
import { CursoDetalhe } from '../cursos/curso.models';
import { ProgressoCurso } from './aprendizado.models';
import { AprendizadoService, calcularProgresso } from './aprendizado.service';
import { PlayerComponent } from './player.component';

const CURSO: CursoDetalhe = {
  ...paraCursoDetalhe({
    id: 'm1',
    titulo: 'Python para Automação',
    aulas: [
      { id: 'a1', titulo: 'Boas-vindas', modulo: 'Introdução' },
      { id: 'a2', titulo: 'Primeiro script', modulo: 'Prática', videoUrl: '/videos/aula-demo.webm' },
    ],
    materiais: [{ id: 'x1', nome: 'Guia', tipo: 'PDF', url: 'https://example.com/g.pdf' }],
  }),
  iniciado: true,
};

type Registrar = (c: CursoDetalhe, aulaId: string, concluir?: boolean) => Observable<ProgressoCurso>;

function montar(
  opcoes: {
    curso?: Observable<CursoDetalhe>;
    aula?: string;
    progresso?: (curso: CursoDetalhe) => Observable<ProgressoCurso>;
    registrar?: Registrar;
    avaliarCurso?: (cursoId: string, nota: number) => Observable<void>;
    cursoAvaliado?: (cursoId: string) => Observable<boolean>;
  } = {},
) {
  let concluidas: string[] = [];
  const registrar = vi.fn<Registrar>(
    opcoes.registrar ??
      ((c, aulaId, concluir) => {
        if (concluir) concluidas = [...concluidas, aulaId];
        return of(calcularProgresso(c, { ...calcularProgresso(c), aulasConcluidas: concluidas, ultimaAulaId: aulaId }));
      }),
  );
  const iniciar = vi.fn(() => of(undefined));
  const avaliarCurso = vi.fn(opcoes.avaliarCurso ?? (() => of(undefined)));
  const cursoAvaliado = vi.fn(opcoes.cursoAvaliado ?? (() => of(false)));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: CursoDataService, useValue: { obter: () => opcoes.curso ?? of(CURSO), iniciar } },
      {
        provide: AprendizadoService,
        useValue: {
          demonstracao: false,
          progresso: opcoes.progresso ?? ((c: CursoDetalhe) => of(calcularProgresso(c))),
          registrar,
          avaliarCurso,
          cursoAvaliado,
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(PlayerComponent);
  fixture.componentRef.setInput('id', 'm1');
  if (opcoes.aula) fixture.componentRef.setInput('aula', opcoes.aula);
  fixture.detectChanges();
  TestBed.tick();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const clicar = (texto: string) => {
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))!.click();
    fixture.detectChanges();
  };
  const aulaAtual = () => el.querySelector('.player-info h2')?.textContent?.trim();
  return { fixture, el, registrar, avaliarCurso, cursoAvaliado, iniciar, clicar, aulaAtual };
}

describe('PlayerComponent (FE-13 e FE-14)', () => {
  it('abre a primeira aula e só registra o acesso, sem concluir', () => {
    const { el, registrar, aulaAtual } = montar();
    expect(aulaAtual()).toBe('Boas-vindas');
    expect(registrar).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1' }), 'a1', false);
    expect(el.querySelector('app-progresso')?.textContent).toContain('0%');
  });

  it('abre a aula pedida na URL', () => {
    const { aulaAtual } = montar({ aula: 'a2' });
    expect(aulaAtual()).toBe('Primeiro script');
  });

  it('marcar como concluída atualiza o progresso e a próxima aula', () => {
    const { el, clicar, registrar } = montar();
    clicar('Marcar como concluída');
    expect(registrar).toHaveBeenLastCalledWith(expect.anything(), 'a1', true);
    const progresso = el.querySelector('app-progresso')?.textContent;
    expect(progresso).toContain('50%');
    expect(progresso).toContain('Próxima aula: Primeiro script');
    expect(el.textContent).toContain('✓ Aula concluída');
  });

  it('abre a avaliação após a última aula e envia a nota escolhida', () => {
    const curso = { ...CURSO, aulas: [CURSO.aulas[0]] };
    const { fixture, el, clicar, avaliarCurso } = montar({ curso: of(curso) });

    clicar('Marcar como concluída');
    expect(el.querySelector('[role="dialog"]')).not.toBeNull();

    const notaEscolhida = el.querySelector<HTMLButtonElement>('button[aria-label="5 estrelas"]')!;
    notaEscolhida.click();
    fixture.detectChanges();
    expect(notaEscolhida.classList.contains('selecionada')).toBe(true);
    clicar('Enviar avaliação');

    expect(avaliarCurso).toHaveBeenCalledWith('m1', 5);
    expect(el.textContent).toContain('Obrigado pela avaliação!');
  });

  it('permite adiar e reabrir a avaliação enquanto o curso concluído não foi avaliado', () => {
    const curso = { ...CURSO, aulas: [CURSO.aulas[0]] };
    const { el, clicar, cursoAvaliado } = montar({ curso: of(curso) });

    clicar('Marcar como concluída');
    expect(el.querySelector('[role="dialog"]')).not.toBeNull();
    clicar('Agora não');

    expect(cursoAvaliado).toHaveBeenCalledWith('m1');
    expect(el.textContent).toContain('Avaliar curso');
    clicar('Avaliar curso');
    expect(el.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('oculta a ação para avaliar depois que a avaliação é enviada', () => {
    const curso = { ...CURSO, aulas: [CURSO.aulas[0]] };
    const { fixture, el, clicar } = montar({ curso: of(curso) });

    clicar('Marcar como concluída');
    el.querySelector<HTMLButtonElement>('button[aria-label="5 estrelas"]')!.click();
    fixture.detectChanges();
    clicar('Enviar avaliação');
    clicar('Fechar');

    expect(el.querySelector('button')?.textContent).not.toContain('Avaliar curso');
    expect(el.textContent).not.toContain('Avaliar curso');
  });

  it('não oferece nova avaliação ao reabrir um curso já avaliado', () => {
    const curso = { ...CURSO, aulas: [CURSO.aulas[0]] };
    const completo = calcularProgresso(curso, {
      ...calcularProgresso(curso),
      aulasConcluidas: ['a1'],
      ultimaAulaId: 'a1',
    });
    const { el, cursoAvaliado } = montar({
      curso: of(curso),
      progresso: () => of(completo),
      registrar: () => of(completo),
      cursoAvaliado: () => of(true),
    });

    expect(cursoAvaliado).toHaveBeenCalledWith('m1');
    expect(el.textContent).not.toContain('Avaliar curso');
    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('fecha a avaliação com Escape', () => {
    const curso = { ...CURSO, aulas: [CURSO.aulas[0]] };
    const { fixture, el, clicar } = montar({ curso: of(curso) });
    clicar('Marcar como concluída');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('navega entre as aulas com anterior e próxima', () => {
    const { el, clicar, aulaAtual } = montar();
    clicar('Próxima');
    expect(aulaAtual()).toBe('Primeiro script');
    expect(el.querySelector('video')?.getAttribute('src')).toBe('/videos/aula-demo.webm');
    clicar('Anterior');
    expect(aulaAtual()).toBe('Boas-vindas');
  });

  it('"Tentar novamente" repete a conclusão que falhou', () => {
    let falhar = false;
    const { el, clicar, registrar } = montar({
      registrar: (c, aulaId, concluir) =>
        falhar
          ? throwError(() => new Error('x'))
          : of(calcularProgresso(c, { ...calcularProgresso(c), aulasConcluidas: concluir ? [aulaId] : [] })),
    });
    falhar = true;
    clicar('Marcar como concluída');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível salvar');

    falhar = false;
    clicar('Tentar novamente');
    expect(registrar).toHaveBeenLastCalledWith(expect.anything(), 'a1', true);
    expect(el.querySelector('app-progresso')?.textContent).toContain('50%');
  });

  it('inscreve o aluno que chega pelo link direto antes de registrar o progresso', () => {
    const { iniciar, aulaAtual } = montar({ curso: of({ ...CURSO, iniciado: false }) });
    expect(iniciar).toHaveBeenCalledWith('m1');
    expect(aulaAtual()).toBe('Boas-vindas');
  });

  it('falha na inscrição automática não impede de abrir as aulas', () => {
    TestBed.overrideProvider(CursoDataService, {
      useValue: {
        obter: () => of({ ...CURSO, iniciado: false }),
        iniciar: () => throwError(() => new HttpErrorResponse({ status: 409 })),
      },
    });
    const { el, aulaAtual } = montar();
    expect(aulaAtual()).toBe('Boas-vindas');
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('curso não publicado ou inexistente aparece como indisponível', () => {
    const rascunho = montar({ curso: of({ ...CURSO, status: 'RASCUNHO' }) });
    expect(rascunho.el.textContent).toContain('não existe ou não está disponível');
    expect(rascunho.registrar).not.toHaveBeenCalled();

    TestBed.resetTestingModule();
    const inexistente = montar({ curso: throwError(() => new HttpErrorResponse({ status: 404 })) });
    expect(inexistente.el.textContent).toContain('não existe ou não está disponível');
  });
});
