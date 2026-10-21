import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { CatalogoComponent } from './catalogo.component';
import { CatalogoDataService } from './catalogo-data.service';
import { CursoCatalogo } from './catalogo.models';

const CURSOS: CursoCatalogo[] = [
  { id: '1', titulo: 'Python para Automação', descricao: 'scripts', categoria: 'Tecnologia', totalAulas: 5, avaliacaoMedia: 4.5 },
  { id: '2', titulo: 'Gestão Ágil', descricao: 'scrum', categoria: 'Gestão', totalAulas: 1, avaliacaoMedia: null },
];

function montar(listar: () => Observable<CursoCatalogo[]>) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: CatalogoDataService, useValue: { listar } }],
  });
  const fixture = TestBed.createComponent(CatalogoComponent);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

const digitar = (fixture: { detectChanges: () => void }, el: HTMLElement, texto: string) => {
  const input = el.querySelector<HTMLInputElement>('#f-busca')!;
  input.value = texto;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
};

describe('CatalogoComponent (FE-5 + FE-6)', () => {
  it('mostra um card por curso e a contagem', () => {
    const { el } = montar(() => of(CURSOS));
    expect(el.querySelectorAll('li.curso').length).toBe(2);
    expect(el.textContent).toContain('Exibindo 2 de 2 cursos');
    expect(el.textContent).toContain('Sem avaliações');
  });

  it('digitar na busca filtra a lista; sem resultado oferece limpar', () => {
    const { fixture, el } = montar(() => of(CURSOS));
    digitar(fixture, el, 'gestao');
    expect(el.querySelectorAll('li.curso').length).toBe(1);
    expect(el.textContent).toContain('Gestão Ágil');

    digitar(fixture, el, 'zzz');
    expect(el.textContent).toContain('Nenhum curso encontrado');
    el.querySelector<HTMLButtonElement>('.vazio button')!.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('li.curso').length).toBe(2);
  });

  it('filtra por categoria pelo select', () => {
    const { fixture, el } = montar(() => of(CURSOS));
    const sel = el.querySelector<HTMLSelectElement>('#f-categoria')!;
    sel.value = 'Tecnologia';
    sel.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(el.querySelectorAll('li.curso').length).toBe(1);
    expect(el.textContent).toContain('Python para Automação');
  });

  it('mostra erro e permite tentar novamente', () => {
    let falhar = true;
    const { fixture, el } = montar(() => (falhar ? throwError(() => new Error('x')) : of(CURSOS)));
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    falhar = false;
    el.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('li.curso').length).toBe(2);
  });

  it('lista vazia da API mostra aviso e esconde os filtros', () => {
    const { el } = montar(() => of([]));
    expect(el.textContent).toContain('Ainda não há cursos');
    expect(el.querySelector('app-filtros-catalogo')).toBeNull();
  });
});
