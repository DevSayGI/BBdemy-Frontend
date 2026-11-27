import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { MockUsuariosAdminApi } from './mock-usuarios-admin.api';
import { NovoUsuario, UsuarioAdministracao, UsuariosAdminService } from './usuarios-admin.service';

describe('UsuariosAdminService com USE_MOCK_API', () => {
  let service: UsuariosAdminService;
  let http: HttpTestingController;
  let mockApi: {
    listar: ReturnType<typeof vi.fn>;
    cadastrar: ReturnType<typeof vi.fn>;
    alterarPerfil: ReturnType<typeof vi.fn>;
  };

  const usuario: UsuarioAdministracao = {
    id: 'u1',
    nome: 'Ana Costa',
    email: 'ana@example.com',
    matricula: 'A101',
    perfil: 'ADMIN',
    pontos: 0,
  };

  beforeEach(() => {
    mockApi = {
      listar: vi.fn(() => of([usuario])),
      cadastrar: vi.fn((dados: NovoUsuario) => of({ ...usuario, ...dados, id: 'u2', perfil: 'ALUNO' })),
      alterarPerfil: vi.fn((id: string, perfil: UsuarioAdministracao['perfil']) =>
        of({ ...usuario, id, perfil }),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MockUsuariosAdminApi, useValue: mockApi },
      ],
    });
    service = TestBed.inject(UsuariosAdminService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista usuários pelo mock sem chamar o backend', () => {
    service.listar().subscribe((usuarios) => expect(usuarios).toEqual([usuario]));

    expect(mockApi.listar).toHaveBeenCalledOnce();
    http.expectNone((requisicao) => requisicao.url.startsWith(API_URL));
  });

  it('cadastra usuário pelo mock sem chamar o backend', () => {
    const novo: NovoUsuario = {
      nome: 'Aluno Novo',
      email: 'novo@example.com',
      matricula: null,
      senha: 'senha123',
    };

    service.cadastrar(novo).subscribe((resultado) => expect(resultado.id).toBe('u2'));

    expect(mockApi.cadastrar).toHaveBeenCalledWith(novo);
    http.expectNone((requisicao) => requisicao.url.startsWith(API_URL));
  });

  it('altera o perfil pelo mock sem chamar o backend', () => {
    service.alterarPerfil('u1', 'PROFESSOR').subscribe((resultado) => {
      expect(resultado.perfil).toBe('PROFESSOR');
    });

    expect(mockApi.alterarPerfil).toHaveBeenCalledWith('u1', 'PROFESSOR');
    http.expectNone((requisicao) => requisicao.url.startsWith(API_URL));
  });
});
