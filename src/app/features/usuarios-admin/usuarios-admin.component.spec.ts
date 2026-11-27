import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { NovoUsuario, UsuarioAdministracao, UsuariosAdminService } from './usuarios-admin.service';
import { UsuariosAdminComponent } from './usuarios-admin.component';

const USUARIOS: UsuarioAdministracao[] = [
  { id: 'u1', nome: 'Ana Costa', email: 'ana@example.com', matricula: 'A101', perfil: 'ADMIN', pontos: 0 },
  { id: 'u2', nome: 'Beatriz Lima', email: 'bia@example.com', matricula: null, perfil: 'ALUNO', pontos: 15 },
];

function montar(buscaInicial = '') {
  const api = {
    listar: vi.fn(() => of(USUARIOS)),
    alterarPerfil: vi.fn((id: string, perfil: UsuarioAdministracao['perfil']) =>
      of({ ...USUARIOS.find((usuario) => usuario.id === id)!, perfil }),
    ),
    cadastrar: vi.fn((dados: NovoUsuario) =>
      of<UsuarioAdministracao>({
        id: 'u3',
        nome: dados.nome,
        email: dados.email,
        matricula: dados.matricula,
        perfil: 'ALUNO',
        pontos: 0,
      }),
    ),
  };
  TestBed.configureTestingModule({
    imports: [UsuariosAdminComponent],
    providers: [
      provideRouter([]),
      { provide: UsuariosAdminService, useValue: api },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap(buscaInicial ? { q: buscaInicial } : {}) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(UsuariosAdminComponent);
  fixture.detectChanges();
  return { api, el: fixture.nativeElement as HTMLElement, fixture };
}

function preencher(el: HTMLElement, seletor: string, valor: string): void {
  const campo = el.querySelector<HTMLInputElement>(seletor)!;
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('UsuariosAdminComponent', () => {
  it('aplica o termo de busca encaminhado pelo painel e permite filtrar a lista', () => {
    const { el, fixture } = montar('bia@');

    fixture.detectChanges();
    expect(el.textContent).toContain('Beatriz Lima');
    expect(el.textContent).not.toContain('Ana Costa');

    preencher(el, '#busca-usuario', 'A101');
    fixture.detectChanges();
    expect(el.textContent).toContain('Ana Costa');
    expect(el.textContent).not.toContain('Beatriz Lima');
  });

  it('envia os dados válidos e inclui o usuário criado na lista', () => {
    const { api, el, fixture } = montar();
    preencher(el, '#nome', '  Novo Aluno  ');
    preencher(el, '#email', ' novo@example.com ');
    preencher(el, '#matricula', '');
    preencher(el, '#senha', 'senha123');
    fixture.detectChanges();

    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();

    expect(api.cadastrar).toHaveBeenCalledWith({
      nome: 'Novo Aluno',
      email: 'novo@example.com',
      matricula: null,
      senha: 'senha123',
    });
    expect(el.textContent).toContain('Usuário Novo Aluno cadastrado com sucesso.');
    expect(el.textContent).toContain('Novo Aluno');
  });

  it('permite trocar perfil e atualiza a linha após salvar', () => {
    const { api, el, fixture } = montar();
    const botoes = Array.from(el.querySelectorAll<HTMLButtonElement>('button'));
    botoes.find((botao) => botao.textContent?.trim() === 'Alterar perfil')!.click();
    fixture.detectChanges();

    const seletor = el.querySelector<HTMLSelectElement>('#perfil-u1')!;
    seletor.value = 'PROFESSOR';
    seletor.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    Array.from(el.querySelectorAll<HTMLButtonElement>('button'))
      .find((botao) => botao.textContent?.trim() === 'Salvar')!
      .click();
    fixture.detectChanges();

    expect(api.alterarPerfil).toHaveBeenCalledWith('u1', 'PROFESSOR');
    expect(el.querySelector('tbody tr')?.textContent).toContain('Professor');
  });
});
