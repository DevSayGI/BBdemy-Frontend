import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_URL } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { CursoDataService, paraCursoDetalhe } from './curso-data.service';
import { CursoEdicao } from './curso.models';
import { MockCursosStore } from './curso.mock';

describe('paraCursoDetalhe (FE-7)', () => {
  it('aceita o formato atual do back-end, com aulas só como texto', () => {
    const curso = paraCursoDetalhe({ id: '1', titulo: 'Curso', aulas: ['Introdução'] });
    expect(curso.aulas).toEqual([
      {
        id: '1-a1',
        titulo: 'Introdução',
        tipo: 'TEXTO',
        videoUrl: null,
        duracaoMin: null,
        modulo: 'Conteúdo do curso',
        resumo: '',
      },
    ]);
    expect(curso.materiais).toEqual([]);
    expect(curso.status).toBe('PUBLICADO');
    expect(curso.iniciado).toBe(false);
  });

  it('aceita aulas completas e deduz vídeo pelo link', () => {
    const curso = paraCursoDetalhe({
      id: '1',
      aulas: [{ id: 'a', titulo: 'Vídeo', videoUrl: 'https://example.com/v', duracaoMin: 5 }],
    });
    expect(curso.aulas[0].tipo).toBe('VIDEO');
    expect(curso.aulas[0].id).toBe('a');
  });

  it('preserva o tipo dos conteúdos de aula recebidos do backend', () => {
    const curso = paraCursoDetalhe({
      id: '1',
      aulas: [{
        id: 'a',
        titulo: 'Aula de texto com vídeo',
        tipo: 'TEXTO',
        videoUrl: 'https://example.com/video.mp4',
        conteudos: [{ id: 'c1', titulo: 'Vídeo', tipo: 'VIDEO', ordem: 1 }],
      }],
    });

    expect(curso.aulas[0].conteudos?.[0].tipo).toBe('VIDEO');
    expect(curso.aulas[0].videoUrl).toBe('https://example.com/video.mp4');
  });

  it('trata id em {$oid} e campos nulos com textos de reserva', () => {
    const curso = paraCursoDetalhe({
      id: { $oid: 'abc' },
      titulo: null,
      categoria: '  ',
      aulas: null,
      avaliacaoMedia: null,
    });
    expect(curso.id).toBe('abc');
    expect(curso.titulo).toBe('Curso sem título');
    expect(curso.categoria).toBe('Sem categoria');
    expect(curso.aulas).toEqual([]);
    expect(curso.avaliacaoMedia).toBeNull();
  });
});

describe('CursoDataService.salvar (FE-8)', () => {
  let service: CursoDataService;
  let http: HttpTestingController;
  let mockSalvar: any;

  beforeEach(() => {
    mockSalvar = vi.fn((curso: any) => curso);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { usuario: () => null } },
        { provide: MockCursosStore, useValue: { salvar: mockSalvar } },
      ],
    });

    service = TestBed.inject(CursoDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('preserves material links and removes lesson contents before saving', () => {
    const dados: CursoEdicao = {
      titulo: 'Curso',
      descricao: 'Descrição',
      categoria: 'Dados',
      aulas: [{
        id: 'a1',
        titulo: 'Aula de texto',
        tipo: 'TEXTO',
        videoUrl: 'https://example.com/video.mp4',
        duracaoMin: null,
        conteudos: [{ id: 'c1', titulo: 'Vídeo', tipo: 'VIDEO', ordem: 1 }],
      }],
      materiais: [{
        id: 'm1',
        nome: 'Vídeo complementar',
        tipo: 'VIDEO',
        url: 'https://example.com/material.mp4',
        aulaId: 'a1',
      }],
    };

    service.salvar(dados, 'EM_REVISAO', 'curso-1').subscribe();

    expect(mockSalvar).toHaveBeenCalledTimes(1);

    const corpo = mockSalvar.mock.calls[0][0];

    expect(corpo.id).toBe('curso-1');
    expect(corpo.status).toBe('EM_REVISAO');

    expect(corpo.aulas).toEqual([{
      id: 'a1',
      titulo: 'Aula de texto',
      tipo: 'TEXTO',
      videoUrl: 'https://example.com/video.mp4',
      duracaoMin: null,
    }]);

    expect(corpo.aulas[0]).not.toHaveProperty('conteudos');
    expect(corpo.materiais[0]).toEqual(dados.materiais[0]);
  });
});