import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CursoGestao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';
import { FilaCuradoriaComponent } from './fila-curadoria.component';

const base: CursoGestao = {
  id: 'x', titulo: 'T', descricao: '', categoria: 'Dados', autorId: null, aulas: [], materiais: [],
  status: 'EM_REVISAO', instrutor: 'Carlos Lima', matriculaInstrutor: 'F987654', unidade: 'SECOR/0420',
  enviadoEm: '2026-09-10T11:00:00.000Z', historico: [],
};
const PENDENTES: CursoGestao[] = [
  { ...base, id: 'r1', titulo: 'LGPD no Atendimento' },
  { ...base, id: 'p2', titulo: 'Novo Sistema de Crédito', instrutor: 'Carla Lima', matriculaInstrutor: 'F100002' },
];
const AVALIADO: CursoGestao = {
  ...base, id: 'p1', titulo: 'Python', status: 'REJEITADO',
  historico: [{ tipo: 'REJEITADO', em: '2026-10-01T10:00:00.000Z', por: 'Rafael Costa', motivo: 'Faltou conteúdo nas aulas.' }],
};

function montar(servico: Partial<Record<keyof GestaoCursosService, unknown>> = {}) {
  const fake = {
    filaDeRevisao: vi.fn(() => of(PENDENTES)),
    avaliados: vi.fn(() => of([AVALIADO])),
    aprovar: vi.fn(() => of({ ...PENDENTES[0], status: 'PUBLICADO' })),
    rejeitar: vi.fn(() => of({ ...PENDENTES[0], status: 'REJEITADO' })),
    ...servico,
  };
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: GestaoCursosService, useValue: fake }] });
  const fixture = TestBed.createComponent(FilaCuradoriaComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const clicar = (texto: string, indice = 0) => {
    const botoes = Array.from(el.querySelectorAll<HTMLElement>('button, a')).filter((b) => b.textContent?.trim() === texto);
    botoes[indice].click();
    fixture.detectChanges();
  };
  return { fixture, el, fake, clicar };
}

describe('FilaCuradoriaComponent (FE-11)', () => {
  it('lista os cursos aguardando com instrutor, matrícula, unidade e data', () => {
    const { el } = montar();
    const cards = el.querySelectorAll('li.card');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('LGPD no Atendimento');
    expect(cards[0].textContent).toContain('Carlos Lima (Matrícula: F987654)');
    expect(cards[0].textContent).toContain('SECOR/0420');
    expect(cards[0].textContent).toContain('10/09/2026');
    expect(el.querySelector('.cabecalho p')?.textContent).toContain('2 cursos aguardando aprovação');
  });

  it('"Visualizar" leva para a tela de revisão do curso', () => {
    const { el } = montar();
    expect(el.querySelector('li.card a')?.getAttribute('href')).toBe('/admin/moderacao/r1');
  });

  it('aprovar pede confirmação, chama o serviço e recarrega a fila', () => {
    const { el, fake, clicar } = montar();
    clicar('Aprovar');
    expect(el.textContent).toContain('Aprovar e publicar este curso?');
    expect(fake.aprovar).not.toHaveBeenCalled();
    clicar('Confirmar aprovação');
    expect(fake.aprovar).toHaveBeenCalledWith('r1');
    expect(el.textContent).toContain('foi aprovado e já está publicado');
    expect(fake.filaDeRevisao).toHaveBeenCalledTimes(2);
  });

  it('cancelar a aprovação não chama o serviço', () => {
    const { fake, clicar } = montar();
    clicar('Aprovar');
    clicar('Cancelar');
    expect(fake.aprovar).not.toHaveBeenCalled();
  });

  it('rejeitar exige um motivo com pelo menos 10 caracteres', () => {
    const { el, fixture, fake, clicar } = montar();
    clicar('Rejeitar');
    clicar('Confirmar rejeição');
    expect(fake.rejeitar).not.toHaveBeenCalled();
    expect(el.textContent).toContain('pelo menos 10 caracteres');

    const campo = el.querySelector<HTMLTextAreaElement>('textarea')!;
    campo.value = 'Faltou detalhar as regras.';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    clicar('Confirmar rejeição');
    expect(fake.rejeitar).toHaveBeenCalledWith('r1', 'Faltou detalhar as regras.');
    expect(el.textContent).toContain('foi rejeitado');
  });

  it('a aba "Avaliados" mostra a decisão e o motivo', () => {
    const { el, clicar } = montar();
    clicar('Avaliados (1)');
    expect(el.textContent).toContain('Rejeitado por Rafael Costa em 01/10/2026');
    expect(el.textContent).toContain('Faltou conteúdo nas aulas.');
  });

  it('mostra mensagem de fila vazia', () => {
    const { el } = montar({ filaDeRevisao: vi.fn(() => of([])) });
    expect(el.textContent).toContain('Nenhum curso aguardando curadoria');
  });

  it('mostra erro com botão de tentar novamente', () => {
    const { el } = montar({ filaDeRevisao: vi.fn(() => throwError(() => new Error('falha'))) });
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar a fila');
  });

  it('se a ação falhar, mostra o erro no próprio card', () => {
    const { el, clicar } = montar({ aprovar: vi.fn(() => throwError(() => new Error('falha'))) });
    clicar('Aprovar');
    clicar('Confirmar aprovação');
    expect(el.textContent).toContain('Não foi possível concluir a ação');
  });
});
