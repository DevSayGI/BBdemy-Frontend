import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { AuthService } from '../../core/auth/auth.service';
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

  it('o id "r2" da fila do admin abre o mesmo curso "p2"', async () => {
    expect((await firstValueFrom(servico.obter('r2'))).id).toBe('p2');
  });

  it('curso inexistente dá erro 404', async () => {
    await expect(firstValueFrom(servico.obter('zzz'))).rejects.toMatchObject({ status: 404 });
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
    const envio = firstValueFrom(
      servico.enviarAlteracoes('m1', { titulo: 'Novo título', descricao: '', categoria: 'Dados', materiais: [] }),
    );
    http.expectOne((r) => r.url === `${API_URL}/cursos`).flush([
      { id: 'm1', titulo: 'Meu curso real', resumo: 'r', autorId: 'u1', categoria: 'Dados', avaliacaoMedia: 4 },
    ]);
    expect((await envio).status).toBe('EM_REVISAO');
  });
});
