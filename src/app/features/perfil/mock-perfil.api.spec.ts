import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { Usuario } from '../../core/auth/auth.models';
import { MockPerfilApi } from './mock-perfil.api';
import { AtualizarPerfilRequest } from './perfil.service';

const ALUNO: Usuario = {
  id: 'aluno-mock',
  nome: 'Luan Souza',
  email: 'aluno@bbdemy.com',
  matricula: 'F100001',
  perfil: 'ALUNO',
  pontos: 0,
  area: 'Tecnologia',
  interesses: ['Python', 'Análise de dados'],
  categoriasFavoritas: ['Tecnologia', 'Dados'],
};

const ALTERACOES: AtualizarPerfilRequest = {
  nome: 'Luan Atualizado',
  area: 'Educação',
  interesses: ['Acessibilidade', 'Design instrucional'],
  categoriasFavoritas: ['Gestão'],
};

describe('MockPerfilApi', () => {
  let api: MockPerfilApi;
  let armazenamento: Map<string, string>;

  function configurarApi(usuario: Usuario = ALUNO): void {
    TestBed.configureTestingModule({
      providers: [MockPerfilApi, { provide: AuthService, useValue: { usuario: () => usuario } }],
    });
    api = TestBed.inject(MockPerfilApi);
  }

  beforeEach(() => {
    armazenamento = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (chave: string) => armazenamento.get(chave) ?? null,
      setItem: (chave: string, valor: string) => armazenamento.set(chave, valor),
      removeItem: (chave: string) => armazenamento.delete(chave),
    });
    configurarApi();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('devolve dados demonstrativos associados ao usuário autenticado', async () => {
    const perfil = await firstValueFrom(api.getPerfil());

    expect(perfil).toMatchObject({
      id: ALUNO.id,
      nome: ALUNO.nome,
      email: ALUNO.email,
      perfil: 'ALUNO',
      pontos: 0,
      area: 'Tecnologia',
      interesses: ['Python', 'Análise de dados'],
      categoriasFavoritas: ['Tecnologia', 'Dados'],
    });
  });

  it('salva as preferências no armazenamento local e as recupera em nova instância', async () => {
    const salvo = await firstValueFrom(api.atualizarPerfil(ALTERACOES));
    expect(salvo).toMatchObject(ALTERACOES);

    TestBed.resetTestingModule();
    configurarApi();
    const recuperado = await firstValueFrom(api.getPerfil());

    expect(recuperado).toMatchObject(ALTERACOES);
  });
});
