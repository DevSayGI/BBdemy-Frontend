import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { Topico } from './forum.models';
import { ForumService } from './forum.service';
import { ForumTopicoComponent } from './forum-topico.component';

const TOPICO: Topico = {
  id: 't1', cursoId: 'c1', titulo: 'Como instalo?', texto: 'Preciso instalar algo?', autorId: 'a1', autorNome: 'Marina Duarte',
  autorPerfil: 'ALUNO', em: '2026-10-12T14:20:00.000Z', resolvido: false,
  respostas: [{ id: 'r1', autorId: 'p1', autorNome: 'Instrutor', autorPerfil: 'PROFESSOR', texto: 'Veja a aula 2.', em: '2026-10-12T16:00:00.000Z', oficial: false }],
};

function montar(usuario: { id: string; perfil: string }, extras: Record<string, unknown> = {}, obter: () => unknown = () => of(TOPICO)) {
  const fake = {
    obter,
    responder: vi.fn(() => of({ ...TOPICO, respostas: [...TOPICO.respostas, { ...TOPICO.respostas[0], id: 'r2', texto: 'Obrigada!' }] })),
    alternarResolvido: vi.fn(() => of({ ...TOPICO, resolvido: true })),
    marcarOficial: vi.fn(() => of({ ...TOPICO, resolvido: true, respostas: [{ ...TOPICO.respostas[0], oficial: true }] })),
    removerResposta: vi.fn(() => of({ ...TOPICO, respostas: [] })),
    removerTopico: vi.fn(() => of(undefined)),
    ...extras,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ForumService, useValue: fake },
      { provide: AuthService, useValue: { usuario: signal(usuario) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1', topicoId: 't1' }), data: { area: 'aluno' } } } },
    ],
  });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(ForumTopicoComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const clicar = (texto: string) => {
    Array.from(el.querySelectorAll<HTMLElement>('button')).find((b) => b.textContent?.trim() === texto)!.click();
    fixture.detectChanges();
  };
  const tem = (texto: string) => Array.from(el.querySelectorAll('button')).some((b) => b.textContent?.trim() === texto);
  return { fixture, el, fake, navegar, clicar, tem };
}

const AUTOR = { id: 'a1', perfil: 'ALUNO' };
const OUTRO_ALUNO = { id: 'a2', perfil: 'ALUNO' };
const PROFESSOR = { id: 'p1', perfil: 'PROFESSOR' };

describe('ForumTopicoComponent (FE-12A)', () => {
  it('mostra a pergunta, o selo de instrutor e as respostas', () => {
    const { el } = montar(OUTRO_ALUNO);
    expect(el.querySelector('h1')?.textContent).toContain('Como instalo?');
    expect(el.textContent).toContain('1 resposta');
    expect(el.querySelector('li.resposta .chip')?.textContent).toContain('Instrutor');
  });

  it('outro aluno só responde: não vê resolver, excluir nem resposta oficial', () => {
    const { tem } = montar(OUTRO_ALUNO);
    expect(tem('Marcar como resolvida')).toBe(false);
    expect(tem('Excluir pergunta')).toBe(false);
    expect(tem('Marcar como resposta oficial')).toBe(false);
    expect(tem('Responder')).toBe(true);
  });

  it('o autor da pergunta pode resolver e excluir', () => {
    const { tem, clicar, fake, el } = montar(AUTOR);
    expect(tem('Marcar como resolvida')).toBe(true);
    clicar('Marcar como resolvida');
    expect(fake.alternarResolvido).toHaveBeenCalledWith('c1', 't1');
    expect(el.textContent).toContain('Resolvida');
  });

  it('o instrutor marca a resposta oficial', () => {
    const { clicar, fake, el } = montar(PROFESSOR);
    clicar('Marcar como resposta oficial');
    expect(fake.marcarOficial).toHaveBeenCalledWith('c1', 't1', 'r1');
    expect(el.textContent).toContain('Resposta oficial');
  });

  it('responder exige pelo menos 3 caracteres e limpa o campo depois de enviar', () => {
    const { el, fixture, fake, clicar } = montar(OUTRO_ALUNO);
    clicar('Responder');
    expect(fake.responder).not.toHaveBeenCalled();
    expect(el.textContent).toContain('pelo menos 3 caracteres');

    const campo = el.querySelector<HTMLTextAreaElement>('#resposta')!;
    campo.value = 'Obrigada!';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    clicar('Responder');
    expect(fake.responder).toHaveBeenCalledWith('c1', 't1', 'Obrigada!');
    expect(el.querySelectorAll('li.resposta').length).toBe(2);
    expect(campo.value).toBe('');
  });

  it('excluir pergunta pede confirmação e depois volta para a lista do fórum', () => {
    const { clicar, fake, navegar, el } = montar(AUTOR);
    clicar('Excluir pergunta');
    expect(el.textContent).toContain('Excluir esta pergunta e todas as respostas?');
    expect(fake.removerTopico).not.toHaveBeenCalled();
    clicar('Confirmar exclusão');
    expect(fake.removerTopico).toHaveBeenCalledWith('c1', 't1');
    expect(navegar).toHaveBeenCalledWith(['/aluno/cursos', 'c1', 'forum']);
  });

  it('excluir resposta pede confirmação e cancelar não exclui', () => {
    const { clicar, fake } = montar(PROFESSOR);
    clicar('Excluir resposta');
    clicar('Cancelar');
    expect(fake.removerResposta).not.toHaveBeenCalled();
    clicar('Excluir resposta');
    clicar('Confirmar exclusão');
    expect(fake.removerResposta).toHaveBeenCalledWith('c1', 't1', 'r1');
  });

  it('pergunta inexistente (404) e falha de rede têm mensagens diferentes', () => {
    expect(montar(AUTOR, {}, () => throwError(() => new HttpErrorResponse({ status: 404 }))).el.textContent).toContain('Pergunta não encontrada');
    TestBed.resetTestingModule();
    expect(montar(AUTOR, {}, () => throwError(() => new HttpErrorResponse({ status: 0 }))).el.textContent).toContain('Não foi possível carregar a pergunta');
  });

  it('erro ao responder mostra mensagem', () => {
    const { el, fixture, clicar } = montar(OUTRO_ALUNO, { responder: vi.fn(() => throwError(() => new Error('x'))) });
    const campo = el.querySelector<HTMLTextAreaElement>('#resposta')!;
    campo.value = 'Resposta válida';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    clicar('Responder');
    expect(el.textContent).toContain('Não foi possível enviar a resposta');
  });
});
