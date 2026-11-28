import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SessionStorageService } from './session-storage.service';
import { AuthService } from './auth.service';
import { Sessao } from './auth.models';

describe('AuthService', () => {
  it('atualiza o nome na sessão reativa e persiste a sessão', () => {
    const sessao: Sessao = {
      token: 'token-valido',
      usuario: {
        id: 'u1',
        nome: 'Nome antigo',
        email: 'ana@example.com',
        perfil: 'ALUNO',
      },
    };
    const armazenamento = {
      ler: vi.fn(() => sessao),
      salvar: vi.fn(),
      limpar: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: SessionStorageService, useValue: armazenamento },
      ],
    });

    const auth = TestBed.inject(AuthService);
    expect(auth.atualizarNomeUsuarioAtual('Nome atualizado')).toBe(true);

    const sessaoAtualizada: Sessao = {
      ...sessao,
      usuario: { ...sessao.usuario, nome: 'Nome atualizado' },
    };
    expect(auth.usuario()?.nome).toBe('Nome atualizado');
    expect(armazenamento.salvar).toHaveBeenCalledWith(sessaoAtualizada);
  });

  it('informa que não há nome para sincronizar sem uma sessão ativa', () => {
    const armazenamento = {
      ler: vi.fn(() => null),
      salvar: vi.fn(),
      limpar: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: SessionStorageService, useValue: armazenamento },
      ],
    });

    const auth = TestBed.inject(AuthService);
    expect(auth.atualizarNomeUsuarioAtual('Nome atualizado')).toBe(false);
    expect(armazenamento.salvar).not.toHaveBeenCalled();
  });
});
