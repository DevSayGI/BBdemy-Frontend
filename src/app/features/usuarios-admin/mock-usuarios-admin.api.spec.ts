import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { MockAuthApi } from '../../core/mock/mock-auth.api';
import { CHAVE_USUARIOS_ADMIN_MOCK } from '../../core/mock/mock-usuarios-admin.storage';
import { MockUsuariosAdminApi } from './mock-usuarios-admin.api';
import { NovoUsuario } from './usuarios-admin.service';

describe('MockUsuariosAdminApi', () => {
  let api: MockUsuariosAdminApi;
  let auth: MockAuthApi;
  let armazenamento: Map<string, string>;

  beforeEach(() => {
    armazenamento = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (chave: string) => armazenamento.get(chave) ?? null,
      setItem: (chave: string, valor: string) => armazenamento.set(chave, valor),
      removeItem: (chave: string) => armazenamento.delete(chave),
    });
    TestBed.configureTestingModule({});
    api = TestBed.inject(MockUsuariosAdminApi);
    auth = TestBed.inject(MockAuthApi);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lista os usuários de demonstração', async () => {
    const usuarios = await firstValueFrom(api.listar());

    expect(usuarios.map((usuario) => usuario.email)).toEqual([
      'aluno@bbdemy.com',
      'professor@bbdemy.com',
      'admin@bbdemy.com',
    ]);
  });

  it('cadastra e persiste usuário sem guardar sua senha', async () => {
    const novo: NovoUsuario = {
      nome: '  Novo Usuário ',
      email: ' NOVO@example.com ',
      matricula: ' f123 ',
      senha: 'senha123',
    };

    const criado = await firstValueFrom(api.cadastrar(novo));
    const usuarios = await firstValueFrom(api.listar());
    const salvo = armazenamento.get(CHAVE_USUARIOS_ADMIN_MOCK) ?? '';

    expect(criado).toMatchObject({
      nome: 'Novo Usuário',
      email: 'novo@example.com',
      matricula: 'F123',
      perfil: 'ALUNO',
      pontos: 0,
    });
    expect(usuarios).toContainEqual(criado);
    expect(salvo).not.toContain(novo.senha);
  });

  it('impede cadastro com e-mail repetido', async () => {
    const erro = await firstValueFrom(
      api.cadastrar({
        nome: 'Duplicado',
        email: 'ALUNO@bbdemy.com',
        matricula: null,
        senha: 'senha123',
      }),
    ).catch((resultado: unknown) => resultado);

    expect(erro).toMatchObject({ status: 409 });
  });

  it('altera e persiste o perfil do usuário', async () => {
    const atualizado = await firstValueFrom(api.alterarPerfil('3', 'PROFESSOR'));
    const usuarios = await firstValueFrom(api.listar());

    expect(atualizado.perfil).toBe('PROFESSOR');
    expect(usuarios.find((usuario) => usuario.id === '3')?.perfil).toBe('PROFESSOR');
  });

  it('usa o perfil simulado atualizado no próximo login demo', async () => {
    await firstValueFrom(api.alterarPerfil('3', 'PROFESSOR'));

    const sessao = await firstValueFrom(
      auth.login({ login: 'admin@bbdemy.com', senha: 'bbdemy123' }),
    );

    expect(sessao.usuario.perfil).toBe('PROFESSOR');
  });
});
