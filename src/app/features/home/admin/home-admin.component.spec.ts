import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';

import { AuthService } from '../../../core/auth/auth.service';
import { UsuarioAdministracao, UsuariosAdminService } from '../../usuarios-admin/usuarios-admin.service';
import { HomeDataService } from '../home-data.service';
import { HomeAdminComponent } from './home-admin.component';

const USUARIOS: UsuarioAdministracao[] = [
  { id: 'u1', nome: 'Ana Costa', email: 'ana@example.com', matricula: 'A101', perfil: 'ADMIN', pontos: 0 },
  { id: 'u2', nome: 'Beatriz Lima', email: 'bia@example.com', matricula: null, perfil: 'ALUNO', pontos: 15 },
];

function montar() {
  const usuariosService = { listar: vi.fn(() => of(USUARIOS)) };
  TestBed.configureTestingModule({
    imports: [HomeAdminComponent],
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { usuario: signal({ nome: 'Rafael Admin' }) } },
      {
        provide: HomeDataService,
        useValue: {
          resumoAdmin: () => of({ cursosAtivos: 2, usuariosAtivos: 2, cursosPendentes: 0 }),
          filaModeracao: () => of([]),
        },
      },
      { provide: UsuariosAdminService, useValue: usuariosService },
    ],
  });
  const fixture = TestBed.createComponent(HomeAdminComponent);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, usuariosService };
}

function submeterPesquisa(fixture: ReturnType<typeof TestBed.createComponent<HomeAdminComponent>>): boolean {
  const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
  const evento = new Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(evento);
  return evento.defaultPrevented;
}

describe('HomeAdminComponent - busca rápida de usuários', () => {
  it('busca e mostra correspondências por nome, e-mail ou matrícula', () => {
    const { fixture, el, usuariosService } = montar();
    const campo = el.querySelector<HTMLInputElement>('#busca-usuario')!;
    campo.value = 'bia@';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const submitFoiPrevenido = submeterPesquisa(fixture);
    fixture.detectChanges();

    expect(submitFoiPrevenido).toBe(true);
    expect(usuariosService.listar).toHaveBeenCalledOnce();
    expect(el.textContent).toContain('Beatriz Lima');
    expect(el.textContent).not.toContain('Ana Costa');
  });

  it('pede um termo antes de pesquisar', () => {
    const { fixture, el, usuariosService } = montar();
    submeterPesquisa(fixture);
    fixture.detectChanges();

    expect(usuariosService.listar).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Digite um nome, e-mail ou matrícula');
  });
});
