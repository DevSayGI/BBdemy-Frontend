import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { AtualizarPerfilRequest, PerfilService, PerfilUsuario } from './perfil.service';
import { PerfilComponent } from './perfil.component';

const PERFIL: PerfilUsuario = {
  id: 'u1',
  nome: 'Ana Costa',
  email: 'ana@example.com',
  matricula: null,
  perfil: 'ALUNO',
  pontos: 0,
  area: null,
  interesses: [],
  categoriasFavoritas: [],
};

function montar() {
  const api = {
    getPerfil: vi.fn(() => of(PERFIL)),
    atualizarPerfil: vi.fn((dados: AtualizarPerfilRequest) => of({ ...PERFIL, ...dados })),
  };
  const auth = { atualizarNomeUsuarioAtual: vi.fn(() => true) };
  TestBed.configureTestingModule({
    imports: [PerfilComponent],
    providers: [
      { provide: AuthService, useValue: auth },
      { provide: PerfilService, useValue: api },
    ],
  });
  const fixture = TestBed.createComponent(PerfilComponent);
  fixture.detectChanges();
  return { api, auth, el: fixture.nativeElement as HTMLElement, fixture };
}

function preencher(el: HTMLElement, seletor: string, valor: string): void {
  const campo = el.querySelector<HTMLInputElement>(seletor)!;
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('PerfilComponent', () => {
  it('orienta alunos a pedir a um administrador para se tornarem professores', () => {
    const { el } = montar();

    expect(el.querySelector('.pontos-aviso')?.textContent).toContain(
      'Os pontos são exclusivos para professores.',
    );
    expect(el.querySelector('.pontos-aviso')?.textContent).toContain('solicite a um administrador');
    expect(el.querySelector('.pontos-saldo')).toBeNull();
  });

  it('salva nome, área, interesses e categorias favoritas no formato do PUT de perfil', () => {
    const { api, auth, el, fixture } = montar();
    preencher(el, '#nome', ' Ana Costa Atualizada ');
    preencher(el, '#area', ' Tecnologia ');
    preencher(el, '#novo-interesse', ' Python ');

    el.querySelector<HTMLButtonElement>('button:not([type="submit"])')!.click();
    [...el.querySelectorAll<HTMLLabelElement>('.categoria')]
      .find((categoria) => categoria.textContent?.trim() === 'Dados')!
      .querySelector<HTMLInputElement>('input')!
      .click();
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();

    expect(api.atualizarPerfil).toHaveBeenCalledWith({
      nome: 'Ana Costa Atualizada',
      area: 'Tecnologia',
      interesses: ['Python'],
      categoriasFavoritas: ['Dados'],
    });
    expect(auth.atualizarNomeUsuarioAtual).toHaveBeenCalledWith('Ana Costa Atualizada');
    expect(el.textContent).toContain('Perfil atualizado com sucesso.');
  });
});
