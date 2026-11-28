import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { MockPerfilApi } from './mock-perfil.api';
import {
  AtualizarPerfilRequest,
  PerfilService,
  PerfilUsuario,
  PERFIL_MOCK,
} from './perfil.service';

const PERFIL: PerfilUsuario = {
  id: 'aluno-mock',
  nome: 'Luan Souza',
  email: 'aluno@bbdemy.com',
  matricula: 'F100001',
  perfil: 'ALUNO',
  pontos: 0,
  area: 'Tecnologia',
  interesses: ['Python'],
  categoriasFavoritas: ['Dados'],
};

describe('PerfilService em modo de demonstração', () => {
  let http: HttpTestingController;
  let mockApi: {
    getPerfil: ReturnType<typeof vi.fn>;
    atualizarPerfil: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockApi = {
      getPerfil: vi.fn(() => of(PERFIL)),
      atualizarPerfil: vi.fn((dados: AtualizarPerfilRequest) => of({ ...PERFIL, ...dados })),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PERFIL_MOCK, useValue: true },
        { provide: MockPerfilApi, useValue: mockApi },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa o perfil simulado para consultar e salvar sem chamar o backend', async () => {
    const service = TestBed.inject(PerfilService);
    const atualizado: AtualizarPerfilRequest = {
      nome: 'Luan Atualizado',
      area: 'Educação',
      interesses: ['Acessibilidade'],
      categoriasFavoritas: ['Gestão'],
    };

    await expect(firstValueFrom(service.getPerfil())).resolves.toEqual(PERFIL);
    await expect(firstValueFrom(service.atualizarPerfil(atualizado))).resolves.toMatchObject(
      atualizado,
    );

    expect(mockApi.getPerfil).toHaveBeenCalledOnce();
    expect(mockApi.atualizarPerfil).toHaveBeenCalledWith(atualizado);
    http.expectNone((requisicao) => requisicao.url.startsWith(API_URL));
  });
});

describe('PerfilService com backend', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PERFIL_MOCK, useValue: false },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('encerra a consulta que não responde dentro do limite de tempo', async () => {
    vi.useFakeTimers();
    try {
      const resposta = firstValueFrom(TestBed.inject(PerfilService).getPerfil());
      const rejeicao = expect(resposta).rejects.toMatchObject({ name: 'TimeoutError' });
      http.expectOne(`${API_URL}/usuario/me`);

      await vi.advanceTimersByTimeAsync(15_000);

      await rejeicao;
    } finally {
      vi.useRealTimers();
    }
  });
});
