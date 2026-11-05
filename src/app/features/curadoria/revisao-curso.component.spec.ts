import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CursoGestao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';
import { RevisaoCursoComponent } from './revisao-curso.component';

const CURSO: CursoGestao = {
  id: 'r1', titulo: 'LGPD no Atendimento', descricao: 'Como tratar dados pessoais.', categoria: 'Compliance',
  autorId: null, aulas: ['O que é a LGPD', 'Direitos do titular'], materiais: ['cartilha.pdf'], status: 'EM_REVISAO',
  instrutor: 'Carlos Lima', matriculaInstrutor: 'F987654', unidade: 'SECOR/0420',
  enviadoEm: '2026-09-10T11:00:00.000Z', historico: [],
};

function montar(obter = () => of(CURSO), extras: Record<string, unknown> = {}) {
  const fake = {
    obter,
    aprovar: vi.fn(() => of({ ...CURSO, status: 'PUBLICADO', historico: [{ tipo: 'APROVADO', em: '2026-10-03T10:00:00.000Z', por: 'Rafael Costa' }] })),
    rejeitar: vi.fn(() => of({ ...CURSO, status: 'REJEITADO', historico: [{ tipo: 'REJEITADO', em: '2026-10-03T10:00:00.000Z', por: 'Rafael Costa', motivo: 'Faltou conteúdo.' }] })),
    ...extras,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: GestaoCursosService, useValue: fake },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'r1' }) } } },
    ],
  });
  const fixture = TestBed.createComponent(RevisaoCursoComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const clicar = (texto: string) => {
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === texto)!.click();
    fixture.detectChanges();
  };
  return { fixture, el, fake, clicar };
}

describe('RevisaoCursoComponent (FE-11)', () => {
  it('mostra o conteúdo enviado: descrição, aulas, materiais e instrutor', () => {
    const { el } = montar();
    expect(el.querySelector('h1')?.textContent).toContain('LGPD no Atendimento');
    expect(el.textContent).toContain('Como tratar dados pessoais.');
    expect(el.textContent).toContain('Carlos Lima');
    expect(el.textContent).toContain('F987654');
    expect(el.querySelectorAll('ol.itens li').length).toBe(2);
    expect(el.textContent).toContain('cartilha.pdf');
  });

  it('aprovar publica o curso e mostra o resultado', () => {
    const { el, fake, clicar } = montar();
    clicar('Aprovar curso');
    expect(fake.aprovar).toHaveBeenCalledWith('r1');
    expect(el.textContent).toContain('Aprovado por Rafael Costa em 03/10/2026');
    expect(el.textContent).toContain('Publicado');
  });

  it('rejeitar exige motivo e depois mostra o motivo registrado', () => {
    const { el, fixture, fake, clicar } = montar();
    clicar('Rejeitar curso');
    clicar('Confirmar rejeição');
    expect(fake.rejeitar).not.toHaveBeenCalled();
    expect(el.textContent).toContain('pelo menos 10 caracteres');

    const campo = el.querySelector<HTMLTextAreaElement>('#motivo')!;
    campo.value = 'Faltou conteúdo.';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    clicar('Confirmar rejeição');
    expect(fake.rejeitar).toHaveBeenCalledWith('r1', 'Faltou conteúdo.');
    expect(el.textContent).toContain('Rejeitado por Rafael Costa');
    expect(el.textContent).toContain('Motivo: Faltou conteúdo.');
  });

  it('curso que já foi avaliado não mostra os botões de decisão', () => {
    const { el } = montar(() => of({ ...CURSO, status: 'PUBLICADO' as const, historico: [{ tipo: 'APROVADO' as const, em: '2026-10-03T10:00:00.000Z', por: 'Rafael Costa' }] }));
    expect(el.textContent).not.toContain('Aprovar curso');
    expect(el.textContent).toContain('Aprovado por Rafael Costa');
  });

  it('curso inexistente mostra "não encontrado"', () => {
    const { el } = montar(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(el.textContent).toContain('Curso não encontrado');
  });

  it('erro ao decidir mostra mensagem e não muda a tela', () => {
    const { el, clicar } = montar(() => of(CURSO), { aprovar: vi.fn(() => throwError(() => new Error('falha'))) });
    clicar('Aprovar curso');
    expect(el.textContent).toContain('Não foi possível concluir a ação');
    expect(el.textContent).toContain('Aprovar curso');
  });
});
