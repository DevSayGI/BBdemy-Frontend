import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
import { CursoDetalhe } from '../cursos/curso.models';
import { SIMULACAO_GESTAO } from './gestao.config';
import { GestaoCursosService } from './gestao-cursos.service';

const usuario = signal<unknown>({ id: 'u1', nome: 'Carla Lima', email: 'c@b.com', perfil: 'PROFESSOR' });

describe('GestaoCursosService', () => {
  let servico: GestaoCursosService;
  let http: HttpTestingController;
  const original = { ...SIMULACAO_GESTAO };

  beforeEach(() => {
    localStorage.clear();
    usuario.set({ id: 'u1', nome: 'Carla Lima', email: 'c@b.com', perfil: 'PROFESSOR' });
    SIMULACAO_GESTAO.cursos = true; // por padrão, sem chamar o back
    SIMULACAO_GESTAO.revisao = true;
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: AuthService, useValue: { usuario } }],
    });
    servico = TestBed.inject(GestaoCursosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    Object.assign(SIMULACAO_GESTAO, original);
    http.verify();
  });

  it('o professor vê os 3 cursos de exemplo, cada um com seu status', async () => {
    const cursos = await firstValueFrom(servico.meusCursos());
    expect(cursos.map((c) => [c.id, c.status])).toEqual([
      ['p1', 'PUBLICADO'],
      ['p2', 'EM_REVISAO'],
      ['p3', 'RASCUNHO'],
    ]);
  });

  it('carrega os cursos do professor autenticado com status do backend', async () => {
    SIMULACAO_GESTAO.revisao = false;
    const resultado = firstValueFrom(servico.meusCursos());
    http.expectOne(`${API_URL}/instrutores/me/cursos`).flush([
      {
        id: 'c1',
        titulo: 'Curso rejeitado',
        status: 'REJEITADO',
        categoria: 'Dados',
        enviadoEm: '2026-11-19T12:00:00Z',
        avaliacaoMedia: null,
      },
    ]);

    expect(await resultado).toMatchObject([
      {
        id: 'c1',
        status: 'REJEITADO',
        categoria: 'Dados',
        enviadoEm: '2026-11-19T12:00:00Z',
      },
    ]);
  });

  it('o id "r2" da fila do admin abre o mesmo curso "p2"', async () => {
    expect((await firstValueFrom(servico.obter('r2'))).id).toBe('p2');
  });

  it('curso inexistente dá erro 404', async () => {
    await expect(firstValueFrom(servico.obter('zzz'))).rejects.toMatchObject({ status: 404 });
  });

  it('busca e converte os detalhes do curso usando GET /cursos/{id}', async () => {
    SIMULACAO_GESTAO.cursos = false;
    SIMULACAO_GESTAO.revisao = false;
    const resultado = firstValueFrom(servico.obter('curso/1'));
    const req = http.expectOne(`${API_URL}/cursos/curso%2F1`);
    expect(req.request.method).toBe('GET');
    req.flush({
      id: 'curso/1',
      titulo: 'Meu curso',
      descricao: 'Descrição completa',
      categoria: 'Dados',
      status: 'PUBLICADO',
      autorId: 'u1',
      instrutor: 'Carla Lima',
      aulas: [{ titulo: 'Introdução' }],
      materiais: [{ nome: 'Guia.pdf' }],
      enviadoEm: '2026-11-22T12:00:00Z',
      historico: [
        { tipo: 'CRIADO', em: '2026-11-18T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'ENVIADO', em: '2026-11-19T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'REJEITADO', em: '2026-11-20T12:00:00Z', por: 'Rafael Costa', motivo: 'Ajustar conteúdo.' },
        { tipo: 'ENVIADO', em: '2026-11-22T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'APROVADO', em: '2026-11-23T12:00:00Z', por: 'Rafael Costa', motivo: null },
      ],
    });

    expect(await resultado).toMatchObject({
      id: 'curso/1',
      titulo: 'Meu curso',
      descricao: 'Descrição completa',
      categoria: 'Dados',
      status: 'PUBLICADO',
      autorId: 'u1',
      instrutor: 'Carla Lima',
      aulas: ['Introdução'],
      materiais: ['Guia.pdf'],
      enviadoEm: '2026-11-22T12:00:00Z',
      historico: [
        { tipo: 'CRIADO', em: '2026-11-18T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'ENVIADO', em: '2026-11-19T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'REJEITADO', em: '2026-11-20T12:00:00Z', por: 'Rafael Costa', motivo: 'Ajustar conteúdo.' },
        { tipo: 'ENVIADO', em: '2026-11-22T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'APROVADO', em: '2026-11-23T12:00:00Z', por: 'Rafael Costa', motivo: null },
      ],
    });
  });

  it('lista a fila real de revisão do backend', async () => {
    SIMULACAO_GESTAO.revisao = false;
    const resultado = firstValueFrom(servico.filaDeRevisao());
    const req = http.expectOne((r) => r.url === `${API_URL}/admin/cursos` && r.params.get('status') === 'EM_REVISAO');
    req.flush([
      {
        id: 'c1',
        titulo: 'Curso pendente',
        instrutor: 'Carla Lima',
        matriculaInstrutor: '123',
        unidade: 'Centro',
        dataSubmissao: '2026-11-19T12:00:00Z',
        dataDecisao: null,
        motivoRejeicao: null,
      },
    ]);

    expect(await resultado).toMatchObject([
      {
        id: 'c1',
        status: 'EM_REVISAO',
        enviadoEm: '2026-11-19T12:00:00Z',
        historico: [{ tipo: 'ENVIADO', em: '2026-11-19T12:00:00Z', por: 'Carla Lima' }],
      },
    ]);
  });

  it('lista aprovados e rejeitados do backend com a data da decisão', async () => {
    SIMULACAO_GESTAO.revisao = false;
    const resultado = firstValueFrom(servico.avaliados());
    http
      .expectOne((r) => r.url === `${API_URL}/admin/cursos` && r.params.get('status') === 'PUBLICADO')
      .flush([
        {
          id: 'c1',
          titulo: 'Curso aprovado',
          instrutor: 'Carla Lima',
          matriculaInstrutor: '123',
          unidade: 'Centro',
          dataSubmissao: '2026-11-19T12:00:00Z',
          dataDecisao: '2026-11-20T12:00:00Z',
          motivoRejeicao: null,
        },
      ]);
    http
      .expectOne((r) => r.url === `${API_URL}/admin/cursos` && r.params.get('status') === 'REJEITADO')
      .flush([
        {
          id: 'c2',
          titulo: 'Curso rejeitado',
          instrutor: 'Carla Lima',
          matriculaInstrutor: '123',
          unidade: 'Centro',
          dataSubmissao: '2026-11-18T12:00:00Z',
          dataDecisao: '2026-11-19T12:00:00Z',
          motivoRejeicao: 'Ajustar conteúdo.',
        },
      ]);

    expect(await resultado).toMatchObject([
      { id: 'c1', status: 'PUBLICADO', historico: [{ tipo: 'ENVIADO' }, { tipo: 'APROVADO', em: '2026-11-20T12:00:00Z' }] },
      {
        id: 'c2',
        status: 'REJEITADO',
        historico: [{ tipo: 'ENVIADO' }, { tipo: 'REJEITADO', em: '2026-11-19T12:00:00Z', motivo: 'Ajustar conteúdo.' }],
      },
    ]);
  });

  it('aprova via backend e carrega a linha do tempo persistida', async () => {
    SIMULACAO_GESTAO.revisao = false;
    const resultado = firstValueFrom(servico.aprovar('c1'));
    http.expectOne({ method: 'POST', url: `${API_URL}/cursos/c1/aprovar` }).flush({ status: 'PUBLICADO' });
    http.expectOne(`${API_URL}/cursos/c1`).flush({
      id: 'c1',
      titulo: 'Curso aprovado',
      descricao: 'Descrição',
      categoria: 'Dados',
      status: 'PUBLICADO',
      autorId: 'u1',
      instrutor: 'Carla Lima',
      aulas: [],
      materiais: [],
      enviadoEm: '2026-11-19T12:00:00Z',
      historico: [
        { tipo: 'ENVIADO', em: '2026-11-19T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'APROVADO', em: '2026-11-20T12:00:00Z', por: 'Rafael Costa', motivo: null },
      ],
    });

    expect(await resultado).toMatchObject({
      status: 'PUBLICADO',
      historico: [
        { tipo: 'ENVIADO', em: '2026-11-19T12:00:00Z' },
        { tipo: 'APROVADO', em: '2026-11-20T12:00:00Z', por: 'Rafael Costa' },
      ],
    });
  });

  it('rejeita via backend e preserva motivo e data na linha do tempo', async () => {
    SIMULACAO_GESTAO.revisao = false;
    const resultado = firstValueFrom(servico.rejeitar('c1', 'Ajustar conteúdo.'));
    const post = http.expectOne({ method: 'POST', url: `${API_URL}/cursos/c1/rejeitar` });
    expect(post.request.body).toEqual({ motivo: 'Ajustar conteúdo.' });
    post.flush({ status: 'REJEITADO' });
    http.expectOne(`${API_URL}/cursos/c1`).flush({
      id: 'c1',
      titulo: 'Curso rejeitado',
      descricao: 'Descrição',
      categoria: 'Dados',
      status: 'REJEITADO',
      autorId: 'u1',
      instrutor: 'Carla Lima',
      aulas: [],
      materiais: [],
      enviadoEm: '2026-11-19T12:00:00Z',
      historico: [
        { tipo: 'ENVIADO', em: '2026-11-19T12:00:00Z', por: 'Carla Lima', motivo: null },
        { tipo: 'REJEITADO', em: '2026-11-20T12:00:00Z', por: 'Rafael Costa', motivo: 'Ajustar conteúdo.' },
      ],
    });

    expect(await resultado).toMatchObject({
      status: 'REJEITADO',
      historico: [{ tipo: 'ENVIADO' }, { tipo: 'REJEITADO', em: '2026-11-20T12:00:00Z', motivo: 'Ajustar conteúdo.' }],
    });
  });

  it('a fila de revisão traz os cursos em revisão, do mais antigo para o mais novo', async () => {
    const fila = await firstValueFrom(servico.filaDeRevisao());
    expect(fila.map((c) => c.id)).toEqual(['r1', 'p2']);
  });

  it('enviar alterações grava os dados, muda para EM_REVISAO e registra no histórico', async () => {
    const novo = await firstValueFrom(
      servico.enviarAlteracoes('p3', { titulo: 'Excel II', descricao: 'd', categoria: 'Dados', materiais: ['a.pdf'] }),
    );
    expect(novo).toMatchObject({ titulo: 'Excel II', status: 'EM_REVISAO', materiais: ['a.pdf'] });
    expect(novo.historico.at(-1)).toMatchObject({ tipo: 'ENVIADO', por: 'Carla Lima' });
    const fila = await firstValueFrom(servico.filaDeRevisao());
    expect(fila.map((c) => c.id)).toContain('p3');
  });

  it('registra na linha do tempo o envio feito pelo formulário principal', async () => {
    const curso: CursoDetalhe = {
      id: 'm1',
      titulo: 'Meu curso',
      descricao: 'Descrição',
      categoria: 'Dados',
      autorId: 'u1',
      instrutor: 'Carla Lima',
      avaliacaoMedia: null,
      status: 'EM_REVISAO',
      aulas: [{ id: 'a1', titulo: 'Introdução', tipo: 'TEXTO', videoUrl: null, duracaoMin: null }],
      materiais: [{ id: 'm1', nome: 'Guia.pdf', tipo: 'PDF', url: '/guia.pdf', aulaId: null }],
      iniciado: false,
    };

    servico.registrarEnvio(curso);
    const salvo = await firstValueFrom(servico.obter('m1'));

    expect(salvo).toMatchObject({
      status: 'EM_REVISAO',
      enviadoEm: expect.any(String),
      historico: [{ tipo: 'ENVIADO', por: 'Carla Lima' }],
      aulas: ['Introdução'],
      materiais: ['Guia.pdf'],
    });
  });

  it('aprovar publica o curso e rejeitar guarda o motivo', async () => {
    usuario.set({ id: 'a1', nome: 'Rafael Costa', email: 'r@b.com', perfil: 'ADMIN' });
    const aprovado = await firstValueFrom(servico.aprovar('r1'));
    expect(aprovado.status).toBe('PUBLICADO');
    expect(aprovado.historico.at(-1)).toMatchObject({ tipo: 'APROVADO', por: 'Rafael Costa' });

    const rejeitado = await firstValueFrom(servico.rejeitar('p2', '  Faltou detalhar as regras.  '));
    expect(rejeitado.status).toBe('REJEITADO');
    expect(rejeitado.historico.at(-1)).toMatchObject({ tipo: 'REJEITADO', motivo: 'Faltou detalhar as regras.' });
  });

  it('só avalia curso que está em revisão', async () => {
    await expect(firstValueFrom(servico.aprovar('p1'))).rejects.toThrow(/em revisão/);
  });

  it('os avaliados aparecem do mais recente para o mais antigo', async () => {
    await firstValueFrom(servico.aprovar('r1'));
    const avaliados = await firstValueFrom(servico.avaliados());
    expect(avaliados.map((c) => c.id)).toEqual(['r1', 'p1']);
  });

  it('com o back ligado, junta os cursos publicados do próprio autor (GET /cursos)', async () => {
    SIMULACAO_GESTAO.cursos = false;
    const resultado = firstValueFrom(servico.meusCursos());
    const req = http.expectOne((r) => r.url === `${API_URL}/cursos`);
    expect(req.request.params.get('size')).toBe('100');
    req.flush([
      { id: 'm1', titulo: 'Meu curso real', resumo: 'resumo', autorId: 'u1', categoria: 'Dados', avaliacaoMedia: 4 },
      { id: 'm2', titulo: 'De outro autor', resumo: null, autorId: 'outro', categoria: null, avaliacaoMedia: null },
    ]);
    const ids = (await resultado).map((c) => c.id);
    expect(ids).toEqual(['p1', 'p2', 'p3', 'm1']);
  });

  it('se o back falhar, as telas continuam com os dados locais', async () => {
    SIMULACAO_GESTAO.cursos = false;
    const resultado = firstValueFrom(servico.meusCursos());
    http.expectOne((r) => r.url === `${API_URL}/cursos`).flush('erro', { status: 500, statusText: 'Erro' });
    expect((await resultado).length).toBe(3);
  });

  it('um curso do back pode ser editado e enviado para revisão', async () => {
    SIMULACAO_GESTAO.cursos = false;
    SIMULACAO_GESTAO.revisao = false;
    const envio = firstValueFrom(
      servico.enviarAlteracoes('m1', { titulo: 'Novo título', descricao: '', categoria: 'Dados', materiais: [] }),
    );
    http.expectOne({ method: 'GET', url: `${API_URL}/cursos/m1` }).flush({
      id: 'm1',
      titulo: 'Meu curso real',
      descricao: 'r',
      autorId: 'u1',
      categoria: 'Dados',
      status: 'PUBLICADO',
      instrutor: 'Carla Lima',
      aulas: [],
      materiais: [],
    });
    const req = http.expectOne({ method: 'PUT', url: `${API_URL}/cursos/m1` });
    expect(req.request.body).toMatchObject({ status: 'EM_REVISAO', aulas: null, materiais: [] });
    req.flush({
      id: 'm1',
      titulo: 'Novo título',
      descricao: '',
      autorId: 'u1',
      categoria: 'Dados',
      status: 'EM_REVISAO',
      instrutor: 'Carla Lima',
      aulas: [],
      materiais: [],
      enviadoEm: '2026-11-20T12:00:00Z',
      historico: [{ tipo: 'ENVIADO', em: '2026-11-20T12:00:00Z', por: 'Carla Lima', motivo: null }],
    });
    expect(await envio).toMatchObject({
      status: 'EM_REVISAO',
      enviadoEm: '2026-11-20T12:00:00Z',
      historico: [{ tipo: 'ENVIADO', em: '2026-11-20T12:00:00Z' }],
    });
  });
});
