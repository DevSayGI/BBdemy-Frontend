import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '../../core/api.config';
import { NovoUsuario, UsuariosAdminService } from './usuarios-admin.service';

describe('UsuariosAdminService', () => {
  let service: UsuariosAdminService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UsuariosAdminService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista os usuários pela rota administrativa existente', () => {
    service.listar().subscribe((usuarios) => expect(usuarios[0].perfil).toBe('ADMIN'));

    http.expectOne({ method: 'GET', url: `${API_URL}/usuario` }).flush([
      { id: 'u1', nome: 'Ana', email: 'ana@example.com', matricula: null, perfil: 'ADMIN', pontos: 0 },
    ]);
  });

  it('cadastra usuário usando o contrato existente de auth/register', () => {
    const novo: NovoUsuario = {
      nome: 'Aluno Novo',
      email: 'novo@example.com',
      matricula: null,
      senha: 'senha123',
    };

    service.cadastrar(novo).subscribe((usuario) => expect(usuario.id).toBe('u2'));

    const requisicao = http.expectOne({ method: 'POST', url: `${API_URL}/auth/register` });
    expect(requisicao.request.body).toEqual(novo);
    requisicao.flush({
      id: 'u2',
      nome: novo.nome,
      email: novo.email,
      matricula: null,
      perfil: 'ALUNO',
      pontos: 0,
    });
  });

  it('atualiza o perfil pela rota administrativa protegida', () => {
    service.alterarPerfil('u1', 'PROFESSOR').subscribe((usuario) => {
      expect(usuario.perfil).toBe('PROFESSOR');
    });

    const requisicao = http.expectOne({
      method: 'PUT',
      url: `${API_URL}/admin/usuarios/u1/perfil`,
    });
    expect(requisicao.request.body).toEqual({ perfil: 'PROFESSOR' });
    requisicao.flush({
      id: 'u1',
      nome: 'Ana',
      email: 'ana@example.com',
      matricula: null,
      perfil: 'PROFESSOR',
      pontos: 0,
    });
  });
});
