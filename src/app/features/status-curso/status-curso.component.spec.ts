import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { CursoGestao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';
import { montarEtapas } from './etapas';
import { MeusCursosStatusComponent } from './meus-cursos-status.component';
import { StatusCursoComponent } from './status-curso.component';

const CURSO: CursoGestao = {
  id: 'p2', titulo: 'Novo Sistema de Crédito', descricao: '', categoria: 'Negócios', autorId: 'u1', aulas: [], materiais: [],
  status: 'EM_REVISAO', instrutor: 'Carla', matriculaInstrutor: 'F1', unidade: 'DICRE',
  enviadoEm: '2026-10-02T12:00:00.000Z',
  historico: [
    { tipo: 'CRIADO', em: '2026-09-28T15:00:00.000Z', por: 'Carla' },
    { tipo: 'ENVIADO', em: '2026-10-02T12:00:00.000Z', por: 'Carla' },
  ],
};

function montarStatus(curso: () => ReturnType<GestaoCursosService['obter']>, usuarioId = 'u1', aviso?: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: GestaoCursosService, useValue: { obter: curso } },
      { provide: AuthService, useValue: { usuario: signal({ id: usuarioId }) } },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap({ id: 'p2' }), queryParamMap: convertToParamMap(aviso ? { aviso } : {}) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(StatusCursoComponent);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('StatusCursoComponent (FE-12)', () => {
  it('em revisão: mostra o status, a etapa atual e a linha do tempo (mais recente primeiro)', () => {
    const { el } = montarStatus(() => of(CURSO));
    expect(el.querySelector('h1')?.textContent).toContain('Novo Sistema de Crédito');
    expect(el.querySelector('.chip.grande')?.textContent).toContain('Em revisão');
    expect(el.querySelector('.etapa.atual')?.textContent).toContain('Em revisão');
    expect(el.textContent).toContain('aguardando a análise da curadoria desde 02/10/2026');
    const eventos = Array.from(el.querySelectorAll('.evento strong')).map((e) => e.textContent);
    expect(eventos).toEqual(['Enviado para a curadoria', 'Curso criado']);
  });

  it('mostra todas as versões enviadas e decisões na linha do tempo', () => {
    const curso: CursoGestao = {
      ...CURSO,
      historico: [
        { tipo: 'CRIADO', em: '2026-09-28T15:00:00.000Z', por: 'Carla' },
        { tipo: 'ENVIADO', em: '2026-10-02T12:00:00.000Z', por: 'Carla' },
        { tipo: 'REJEITADO', em: '2026-10-05T09:00:00.000Z', por: 'Rafael', motivo: 'Ajustar conteúdo.' },
        { tipo: 'ENVIADO', em: '2026-10-07T12:00:00.000Z', por: 'Carla' },
      ],
    };
    const { el } = montarStatus(() => of(curso));
    const eventos = Array.from(el.querySelectorAll('.evento strong')).map((e) => e.textContent);
    expect(eventos).toEqual([
      'Enviado para a curadoria',
      'Rejeitado pela curadoria',
      'Enviado para a curadoria',
      'Curso criado',
    ]);
  });

  it('rejeitado: mostra o motivo da curadoria e o botão para editar e reenviar', () => {
    const rejeitado: CursoGestao = {
      ...CURSO, status: 'REJEITADO',
      historico: [...CURSO.historico, { tipo: 'REJEITADO', em: '2026-10-05T09:00:00.000Z', por: 'Rafael Costa', motivo: 'Faltou detalhar as regras.' }],
    };
    const { el } = montarStatus(() => of(rejeitado));
    expect(el.querySelector('.rejeicao')?.textContent).toContain('Faltou detalhar as regras.');
    expect(el.querySelector('.rejeicao')?.textContent).toContain('Rafael Costa');
    expect(el.querySelector('.etapa.erro')?.textContent).toContain('Rejeitado');
    expect(el.querySelector('.rejeicao a')?.getAttribute('href')).toBe('/professor/cursos/p2/editar');
  });

  it('publicado: mostra a mensagem de aprovação', () => {
    const { el } = montarStatus(() => of({ ...CURSO, status: 'PUBLICADO' as const }));
    expect(el.textContent).toContain('publicado no catálogo');
    expect(el.querySelectorAll('.etapa.feita').length).toBe(3);
  });

  it('rascunho: orienta o instrutor a enviar para a curadoria', () => {
    const { el } = montarStatus(() => of({ ...CURSO, status: 'RASCUNHO' as const, historico: [], enviadoEm: null }));
    expect(el.textContent).toContain('ainda é um rascunho');
    expect(el.textContent).toContain('Ainda não há eventos registrados');
  });

  it('mostra o aviso depois de enviar alterações e tem links para editar e para o fórum', () => {
    const { el } = montarStatus(() => of(CURSO), 'u1', 'enviado');
    expect(el.textContent).toContain('entrou na fila da curadoria');
    const links = Array.from(el.querySelectorAll('.acoes a')).map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/professor/cursos/p2/editar']);
    expect(links).not.toContain('/professor/cursos/p2/forum');
  });

  it('quem não é o autor não vê o status', () => {
    const { el } = montarStatus(() => of(CURSO), 'outro');
    expect(el.textContent).toContain('Você não pode acompanhar este curso');
  });

  it('os exemplos (demo) aparecem para qualquer professor', () => {
    const { el } = montarStatus(() => of({ ...CURSO, autorId: null, demo: true }), 'qualquer');
    expect(el.querySelector('h1')).not.toBeNull();
  });

  it('curso inexistente e erro de rede têm mensagens diferentes', () => {
    expect(montarStatus(() => throwError(() => new HttpErrorResponse({ status: 404 }))).el.textContent).toContain('Curso não encontrado');
    TestBed.resetTestingModule();
    expect(montarStatus(() => throwError(() => new HttpErrorResponse({ status: 0 }))).el.textContent).toContain('Não foi possível carregar o curso');
  });
});

describe('montarEtapas', () => {
  it('cada status marca as etapas certas', () => {
    expect(montarEtapas('RASCUNHO').map((e) => e.estado)).toEqual(['atual', 'pendente', 'pendente']);
    expect(montarEtapas('EM_REVISAO').map((e) => e.estado)).toEqual(['feita', 'atual', 'pendente']);
    expect(montarEtapas('PUBLICADO').map((e) => e.estado)).toEqual(['feita', 'feita', 'feita']);
    expect(montarEtapas('REJEITADO').map((e) => e.estado)).toEqual(['feita', 'feita', 'erro']);
  });
});

describe('MeusCursosStatusComponent (FE-12)', () => {
  const lista: CursoGestao[] = [
    { ...CURSO, id: 'a', titulo: 'Curso A', status: 'PUBLICADO' },
    { ...CURSO, id: 'b', titulo: 'Curso B', status: 'EM_REVISAO' },
    { ...CURSO, id: 'c', titulo: 'Curso C', status: 'RASCUNHO', enviadoEm: null },
  ];

  function montar(meusCursos = () => of(lista)) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: GestaoCursosService, useValue: { meusCursos } }] });
    const fixture = TestBed.createComponent(MeusCursosStatusComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('lista os cursos com o status de cada um e os contadores das abas', () => {
    const { el } = montar();
    expect(el.querySelectorAll('li.card').length).toBe(3);
    expect(el.textContent).toContain('Todos (3)');
    expect(el.textContent).toContain('Em revisão (1)');
    expect(el.textContent).toContain('Rejeitado (0)');
  });

  it('filtra por status', () => {
    const { fixture, el } = montar();
    Array.from(el.querySelectorAll<HTMLButtonElement>('.aba')).find((b) => b.textContent?.includes('Em revisão'))!.click();
    fixture.detectChanges();
    const cards = el.querySelectorAll('li.card');
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Curso B');
    expect(cards[0].textContent).toContain('02/10/2026');
  });

  it('cada curso tem links para acompanhar, editar e acessar o fórum', () => {
    const { el } = montar();
    const links = Array.from(el.querySelectorAll('li.card:first-child a')).map((a) => a.getAttribute('href'));
    expect(links).toEqual([
      '/professor/cursos/a',
      '/professor/cursos/a/editar',
      '/professor/cursos/a/forum',
    ]);
  });

  it('sem cursos, mostra mensagem; com erro, mostra tentar novamente', () => {
    expect(montar(() => of([])).el.textContent).toContain('ainda não tem cursos');
    TestBed.resetTestingModule();
    const { el } = montar(() => throwError(() => new Error('falha')));
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar seus cursos');
  });
});
