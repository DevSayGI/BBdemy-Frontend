import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../core/auth/auth.service';
import { APRENDIZADO_MOCK, AprendizadoService } from './aprendizado.service';
import { ProgressoCurso } from './aprendizado.models';
import { paraCursoDetalhe } from '../cursos/curso-data.service';

describe('Contrato real de aprendizado', () => {
  const curso = paraCursoDetalhe({ id: 'curso1', aulas: ['Aula 1'] });
  // O servidor é a fonte do percentual; o cliente não o recalcula.
  const resposta: ProgressoCurso = {
    cursoId: 'curso1',
    percentual: 37,
    aulasConcluidas: ['a1'],
    totalAulas: 3,
    aulasRestantes: 2,
    moduloAtual: 'Módulo 2',
    proximaAulaId: 'a2',
    proximaAulaTitulo: 'Aula 2',
    ultimaAulaId: 'a1',
    atualizadoEm: '2026-11-16T12:00:00Z',
  };
  let http: HttpTestingController;
  let dados: AprendizadoService;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APRENDIZADO_MOCK, useValue: false },
        { provide: AuthService, useValue: { usuario: () => ({ id: '1' }) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    dados = TestBed.inject(AprendizadoService);
  });
  afterEach(() => http.verify());
  it('mantém o progresso devolvido pelo servidor', () => {
    let recebido: ProgressoCurso | undefined;
    dados.progresso(curso).subscribe((p) => (recebido = p));
    http.expectOne('http://localhost:8080/alunos/me/cursos/curso1/progresso').flush(resposta);
    expect(recebido).toEqual(resposta);
  });
  it('envia a conclusão e só atualiza com a resposta da API', () => {
    let recebido: ProgressoCurso | undefined;
    dados.registrar(curso, 'a1', true).subscribe((p) => (recebido = p));
    expect(recebido).toBeUndefined();
    const req = http.expectOne('http://localhost:8080/alunos/me/cursos/curso1/progresso');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ aulaId: 'a1', concluida: true });
    req.flush(resposta);
    expect(recebido?.percentual).toBe(37);
  });
  it('envia a nota do curso para o endpoint de avaliações', () => {
    let concluido = false;
    dados.avaliarCurso('curso1', 5).subscribe(() => (concluido = true));

    const req = http.expectOne('http://localhost:8080/cursos/curso1/avaliacoes');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nota: 5 });
    req.flush({});
    expect(concluido).toBe(true);
  });
  it('consulta se o aluno já avaliou o curso', () => {
    let avaliado: boolean | undefined;
    dados.cursoAvaliado('curso1').subscribe((resposta) => (avaliado = resposta));

    const req = http.expectOne('http://localhost:8080/cursos/curso1/avaliacoes/minha');
    expect(req.request.method).toBe('GET');
    req.flush({ avaliado: true });
    expect(avaliado).toBe(true);
  });
  it('propaga falhas sem substituir por progresso simulado', () => {
    let falhou = false;
    dados.progresso(curso).subscribe({ error: () => (falhou = true) });
    http
      .expectOne('http://localhost:8080/alunos/me/cursos/curso1/progresso')
      .flush({}, { status: 500, statusText: 'Erro' });
    expect(falhou).toBe(true);
  });
});
