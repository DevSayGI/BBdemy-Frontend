import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';
import { Topico } from './forum.models';
import { ForumService } from './forum.service';
import { ForumListaComponent, normalizar } from './forum-lista.component';

const topico = (p: Partial<Topico>): Topico => ({
  id: 't', cursoId: 'c1', titulo: 'T', texto: 'texto', autorId: 'a', autorNome: 'Marina Duarte', autorPerfil: 'ALUNO',
  em: '2026-10-12T14:20:00.000Z', resolvido: false, respostas: [], ...p,
});
const TOPICOS: Topico[] = [
  topico({ id: 't1', titulo: 'Instalação do ambiente', resolvido: true, respostas: [{ id: 'r', autorId: 'p', autorNome: 'Instrutor', autorPerfil: 'PROFESSOR', texto: 'ok', em: '2026-10-12T16:00:00.000Z', oficial: true }] }),
  topico({ id: 't2', titulo: 'Prazo do exercício final', texto: 'posso entregar depois?' }),
];

function montar(area: 'aluno' | 'professor' = 'aluno', extras: Record<string, unknown> = {}) {
  const fake = {
    listar: vi.fn(() => of(TOPICOS)),
    criar: vi.fn(() => of(topico({ id: 'novo' }))),
    ...extras,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ForumService, useValue: fake },
      { provide: GestaoCursosService, useValue: { obter: () => of({ titulo: 'Python para Automação' }) } },
      { provide: AuthService, useValue: { usuario: signal({ id: 'u' }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1' }), data: { area } } } },
    ],
  });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(ForumListaComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const digitar = (seletor: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement>(seletor)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const clicar = (texto: string) => {
    Array.from(el.querySelectorAll<HTMLElement>('button')).find((b) => b.textContent?.trim().startsWith(texto))!.click();
    fixture.detectChanges();
  };
  return { fixture, el, fake, navegar, digitar, clicar };
}

describe('ForumListaComponent (FE-12A)', () => {
  it('mostra o título do curso e as perguntas com autor, estado e contagem de respostas', () => {
    const { el } = montar();
    expect(el.querySelector('.curso')?.textContent).toContain('Python para Automação');
    const itens = el.querySelectorAll('li.card');
    expect(itens.length).toBe(2);
    expect(itens[0].textContent).toContain('Resolvida');
    expect(itens[0].textContent).toContain('1 resposta');
    expect(itens[1].textContent).toContain('Sem resposta');
  });

  it('os links levam à pergunta dentro da área certa (aluno ou professor)', () => {
    expect(montar('aluno').el.querySelector('li.card a')?.getAttribute('href')).toBe('/aluno/cursos/c1/forum/t1');
    TestBed.resetTestingModule();
    const prof = montar('professor');
    expect(prof.el.querySelector('li.card a')?.getAttribute('href')).toBe('/professor/cursos/c1/forum/t1');
    expect(prof.el.querySelector('a.voltar')?.getAttribute('href')).toBe('/professor/cursos/c1');
  });

  it('o botão voltar do aluno leva ao catálogo', () => {
    expect(montar('aluno').el.querySelector('a.voltar')?.getAttribute('href')).toBe('/aluno/catalogo');
  });

  it('a busca ignora acentos e maiúsculas', () => {
    const { el, digitar } = montar();
    digitar('#f-busca', 'INSTALACAO');
    expect(el.querySelectorAll('li.card').length).toBe(1);
    digitar('#f-busca', 'inexistente');
    expect(el.textContent).toContain('Nenhuma pergunta encontrada');
    expect(normalizar('Instalação')).toBe('instalacao');
  });

  it('filtra por "Sem resposta" e "Resolvidas"', () => {
    const { el, clicar } = montar();
    clicar('Sem resposta');
    expect(el.querySelectorAll('li.card').length).toBe(1);
    expect(el.querySelector('li.card')?.textContent).toContain('Prazo do exercício final');
    clicar('Resolvidas');
    expect(el.querySelector('li.card')?.textContent).toContain('Instalação do ambiente');
  });

  it('nova pergunta exige título e texto mínimos e depois abre a pergunta criada', () => {
    const { el, fake, navegar, digitar, clicar, fixture } = montar();
    clicar('Fazer uma pergunta');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fake.criar).not.toHaveBeenCalled();
    expect(el.textContent).toContain('pelo menos 5 caracteres');

    digitar('#f-titulo', 'Como entrego?');
    digitar('#f-texto', 'Onde envio o exercício final?');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(fake.criar).toHaveBeenCalledWith('c1', { titulo: 'Como entrego?', texto: 'Onde envio o exercício final?' });
    expect(navegar).toHaveBeenCalledWith(['/aluno/cursos', 'c1', 'forum', 'novo']);
  });

  it('erro ao carregar mostra "tentar novamente"; fórum sem perguntas mostra convite', () => {
    expect(montar('aluno', { listar: vi.fn(() => throwError(() => new Error('x'))) }).el.textContent).toContain('Não foi possível carregar o fórum');
    TestBed.resetTestingModule();
    expect(montar('aluno', { listar: vi.fn(() => of([])) }).el.textContent).toContain('Ninguém perguntou nada ainda');
  });

  it('o fórum abre mesmo quando o título do curso não é encontrado', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ForumService, useValue: { listar: () => of(TOPICOS) } },
        { provide: GestaoCursosService, useValue: { obter: () => throwError(() => new Error('404')) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c9' }), data: { area: 'aluno' } } } },
      ],
    });
    const fixture = TestBed.createComponent(ForumListaComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.curso')).toBeNull();
    expect(el.querySelectorAll('li.card').length).toBe(2);
  });
});
