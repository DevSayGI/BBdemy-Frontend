import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { CursoDataService } from '../curso-data.service';
import { CursoDetalhe } from '../curso.models';
import { CursoDetalheComponent } from './curso-detalhe.component';

const CURSO: CursoDetalhe = {
  id: 'm1',
  titulo: 'Python para Automação',
  descricao: 'Scripts e APIs.',
  categoria: 'Tecnologia',
  autorId: 'a1',
  instrutor: 'Carla Lima',
  avaliacaoMedia: 4.5,
  status: 'PUBLICADO',
  iniciado: false,
  aulas: [
    { id: 'a1', titulo: 'Boas-vindas', tipo: 'TEXTO', videoUrl: null, duracaoMin: 10 },
    { id: 'a2', titulo: 'Primeiro script', tipo: 'VIDEO', videoUrl: 'https://example.com/v', duracaoMin: 15 },
  ],
  materiais: [
    { id: 'x1', nome: 'Guia do curso', tipo: 'PDF', url: 'https://example.com/g.pdf', aulaId: null },
    { id: 'x2', nome: 'Exercícios', tipo: 'PLANILHA', url: 'https://example.com/e.xlsx', aulaId: 'a2' },
  ],
};

function montar(obter: () => Observable<CursoDetalhe>, iniciar: () => Observable<void> = () => of(undefined)) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: CursoDataService, useValue: { obter, iniciar } }],
  });
  const fixture = TestBed.createComponent(CursoDetalheComponent);
  fixture.componentRef.setInput('id', 'm1');
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

const botaoCta = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('button.cta');

describe('CursoDetalheComponent (FE-7)', () => {
  it('mostra as informações, as aulas e os materiais do curso', () => {
    const { el } = montar(() => of(CURSO));
    expect(el.querySelector('h1')?.textContent).toContain('Python para Automação');
    expect(el.textContent).toContain('Scripts e APIs.');
    expect(el.textContent).toContain('Carla Lima');
    expect(el.textContent).toContain('★ 4.5');
    expect(el.textContent).toContain('25 min');
    expect(el.querySelectorAll('.aulas li').length).toBe(2);
    expect(el.textContent).toContain('Guia do curso');
  });

  it('antes de iniciar, oferece "Iniciar curso" e não deixa abrir aulas', () => {
    const { el } = montar(() => of(CURSO));
    expect(botaoCta(el)?.textContent).toContain('Iniciar curso');
    expect(el.querySelector('button.aula')).toBeNull();
  });

  it('iniciar o curso inscreve o aluno e abre a primeira aula', () => {
    const iniciar = vi.fn(() => of(undefined));
    const { fixture, el } = montar(() => of(CURSO), iniciar);
    botaoCta(el)!.click();
    fixture.detectChanges();
    expect(iniciar).toHaveBeenCalledWith('m1');
    expect(el.querySelector('#titulo-aula')?.textContent).toContain('Boas-vindas');
    expect(el.textContent).toContain('Em andamento');
    expect(botaoCta(el)).toBeNull();
  });

  it('depois de iniciado, abre outra aula com vídeo e materiais dela', () => {
    const { fixture, el } = montar(() => of({ ...CURSO, iniciado: true }));
    expect(botaoCta(el)?.textContent).toContain('Continuar curso');
    el.querySelectorAll<HTMLButtonElement>('button.aula')[1].click();
    fixture.detectChanges();
    expect(el.querySelector('#titulo-aula')?.textContent).toContain('Primeiro script');
    expect(el.querySelector('.aula-aberta a.btn')?.getAttribute('href')).toBe('https://example.com/v');
    expect(el.querySelector('.aula-aberta')?.textContent).toContain('Exercícios');
  });

  it('falha ao iniciar mostra erro e mantém o botão', () => {
    const { fixture, el } = montar(
      () => of(CURSO),
      () => throwError(() => new Error('x')),
    );
    botaoCta(el)!.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível iniciar');
    expect(botaoCta(el)?.disabled).toBe(false);
  });

  it('curso sem aulas avisa e não oferece iniciar', () => {
    const { el } = montar(() => of({ ...CURSO, aulas: [] }));
    expect(botaoCta(el)).toBeNull();
    expect(el.textContent).toContain('ainda não tem aulas');
  });

  it('curso inexistente ou não publicado aparece como indisponível', () => {
    const inexistente = montar(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(inexistente.el.textContent).toContain('não está disponível');

    TestBed.resetTestingModule();
    const rascunho = montar(() => of({ ...CURSO, status: 'RASCUNHO' }));
    expect(rascunho.el.textContent).toContain('não está disponível');
    expect(rascunho.el.querySelector('h1')).toBeNull();
  });

  it('erro de rede permite tentar novamente', () => {
    let falhar = true;
    const { fixture, el } = montar(() => (falhar ? throwError(() => new Error('x')) : of(CURSO)));
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    falhar = false;
    el.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('Python para Automação');
  });
});
