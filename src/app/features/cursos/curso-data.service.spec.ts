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

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { usuario: () => null } },
        { provide: MockCursosStore, useValue: {} },
      ],
    });
    service = TestBed.inject(CursoDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends material links but leaves existing lesson contents to the backend', () => {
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

    const request = http.expectOne(`${API_URL}/cursos/curso-1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.aulas).toEqual([{
      id: 'a1',
      titulo: 'Aula de texto',
      tipo: 'TEXTO',
      videoUrl: 'https://example.com/video.mp4',
      duracaoMin: null,
    }]);
    expect(request.request.body.aulas[0]).not.toHaveProperty('conteudos');
    expect(request.request.body.materiais[0]).toEqual(dados.materiais[0]);
    request.flush({ id: 'curso-1', titulo: 'Curso', status: 'EM_REVISAO' });
  });
});
