import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { paraCursoDetalhe } from '../cursos/curso-data.service';
import { CursoAprendizado, Recomendacao } from './aprendizado.models';
import { AprendizadoService, calcularProgresso } from './aprendizado.service';
import { AcompanhamentoComponent } from './acompanhamento.component';

const curso = paraCursoDetalhe({ id: 'm1', aulas: ['Um', 'Dois'] });
const andamento: CursoAprendizado = {
  id: 'm1',
  titulo: 'Python para Automação',
  categoria: 'Tecnologia',
  progresso: {
    ...calcularProgresso(curso, { ...calcularProgresso(curso), aulasConcluidas: ['m1-a1'] }),
    atualizadoEm: '2026-11-16T12:00:00Z',
  },
};
const concluido: CursoAprendizado = {
  id: 'm2',
  titulo: 'LGPD no Atendimento',
  categoria: 'Compliance',
  progresso: { ...andamento.progresso, cursoId: 'm2', percentual: 100, aulasRestantes: 0 },
};
const RECOMENDACOES: Recomendacao[] = [
  { id: 'm4', titulo: 'Power BI', categoria: 'Dados', motivo: 'Porque você gosta de dados.' },
];

function montar(historico: () => Observable<CursoAprendizado[]>) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AprendizadoService,
        useValue: { demonstracao: false, historico, recomendacoes: () => of(RECOMENDACOES) },
      },
    ],
  });
  const fixture = TestBed.createComponent(AcompanhamentoComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const titulos = () =>
    [...el.querySelectorAll('section[aria-labelledby="titulo-cursos"] .grade-cursos h3')].map((h) => h.textContent);
  const clicar = (texto: string) => {
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))!.click();
    fixture.detectChanges();
  };
  return { fixture, el, titulos, clicar };
}

describe('AcompanhamentoComponent (FE-15 e FE-16)', () => {
  it('mostra os cursos com progresso, totais e o link para continuar', () => {
    const { el, titulos } = montar(() => of([andamento, concluido]));
    expect(titulos()).toEqual(['Python para Automação', 'LGPD no Atendimento']);
    expect(el.querySelector('.estatisticas')?.textContent).toContain('Em andamento1');
    const continuar = el.querySelector<HTMLAnchorElement>('a[href="/aluno/cursos/m1/aulas"]');
    expect(continuar?.textContent).toContain('Continuar de onde parei');
    expect(el.textContent).toContain('Último acesso');
  });

  it('filtra em andamento e concluídos', () => {
    const { titulos, clicar } = montar(() => of([andamento, concluido]));
    clicar('Em andamento');
    expect(titulos()).toEqual(['Python para Automação']);
    clicar('Concluídos');
    expect(titulos()).toEqual(['LGPD no Atendimento']);
  });

  it('sem histórico convida a explorar o catálogo', () => {
    const { el } = montar(() => of([]));
    expect(el.textContent).toContain('Sua jornada começa aqui');
  });

  it('mostra as recomendações com o motivo e o link para o curso', () => {
    const { el } = montar(() => of([andamento]));
    expect(el.textContent).toContain('Porque você gosta de dados.');
    expect(el.querySelector('a[href="/aluno/cursos/m4"]')).not.toBeNull();
  });

  it('erro ao carregar permite tentar novamente', () => {
    let falhar = true;
    const { el, titulos, clicar } = montar(() => (falhar ? throwError(() => new Error('x')) : of([andamento])));
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar seu histórico');
    falhar = false;
    clicar('Tentar novamente');
    expect(titulos()).toEqual(['Python para Automação']);
  });
});
