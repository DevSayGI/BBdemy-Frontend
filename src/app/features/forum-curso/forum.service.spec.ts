import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { ForumService } from './forum.service';

const aluno = { id: 'a1', nome: 'Luan Souza', perfil: 'ALUNO' };
const professor = { id: 'p1', nome: 'Carla Lima', perfil: 'PROFESSOR' };
const usuario = signal<unknown>(aluno);

describe('ForumService', () => {
  let forum: ForumService;

  beforeEach(() => {
    localStorage.clear();
    usuario.set(aluno);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), { provide: AuthService, useValue: { usuario } }] });
    forum = TestBed.inject(ForumService);
  });

  it('na primeira vez o curso já tem perguntas de exemplo; cada curso tem as suas', async () => {
    const lista = await firstValueFrom(forum.listar('c1'));
    expect(lista.length).toBe(2);
    await firstValueFrom(forum.criar('c1', { titulo: 'Pergunta nova', texto: 'Texto da pergunta' }));
    expect((await firstValueFrom(forum.listar('c1'))).length).toBe(3);
    expect((await firstValueFrom(forum.listar('c2'))).length).toBe(2);
  });

  it('criar guarda o autor logado e a pergunta nasce sem resposta e não resolvida', async () => {
    const t = await firstValueFrom(forum.criar('c1', { titulo: '  Dúvida  ', texto: '  Como faço?  ' }));
    expect(t).toMatchObject({ titulo: 'Dúvida', texto: 'Como faço?', autorId: 'a1', autorNome: 'Luan Souza', autorPerfil: 'ALUNO', resolvido: false, respostas: [] });
  });

  it('responder acrescenta a resposta e a pergunta com atividade mais recente sobe na lista', async () => {
    const antes = await firstValueFrom(forum.listar('c1'));
    const ultima = antes[antes.length - 1];
    const t = await firstValueFrom(forum.responder('c1', ultima.id, '  Obrigado!  '));
    expect(t.respostas.at(-1)).toMatchObject({ texto: 'Obrigado!', autorNome: 'Luan Souza', oficial: false });
    expect((await firstValueFrom(forum.listar('c1')))[0].id).toBe(ultima.id);
  });

  it('o autor resolve a própria pergunta; outro aluno não pode', async () => {
    const t = await firstValueFrom(forum.criar('c1', { titulo: 'Minha dúvida', texto: 'Texto da dúvida' }));
    expect((await firstValueFrom(forum.alternarResolvido('c1', t.id))).resolvido).toBe(true);
    usuario.set({ id: 'a2', nome: 'Outro Aluno', perfil: 'ALUNO' });
    await expect(firstValueFrom(forum.alternarResolvido('c1', t.id))).rejects.toThrow(/permissão/);
  });

  it('só o instrutor marca resposta oficial, e isso resolve a pergunta', async () => {
    const aberta = (await firstValueFrom(forum.listar('c1'))).find((t) => !t.resolvido)!;
    const comResposta = await firstValueFrom(forum.responder('c1', aberta.id, 'Veja a aula 3.'));
    const respostaId = comResposta.respostas[0].id;

    await expect(firstValueFrom(forum.marcarOficial('c1', aberta.id, respostaId))).rejects.toThrow(/permissão/);

    usuario.set(professor);
    const t = await firstValueFrom(forum.marcarOficial('c1', aberta.id, respostaId));
    expect(t.respostas[0].oficial).toBe(true);
    expect(t.resolvido).toBe(true);
  });

  it('excluir: o autor apaga o que escreveu, o instrutor apaga qualquer item', async () => {
    const t = await firstValueFrom(forum.criar('c1', { titulo: 'Para apagar', texto: 'Texto da pergunta' }));
    usuario.set({ id: 'a2', nome: 'Outro Aluno', perfil: 'ALUNO' });
    await expect(firstValueFrom(forum.removerTopico('c1', t.id))).rejects.toThrow(/permissão/);

    usuario.set(professor);
    await firstValueFrom(forum.removerTopico('c1', t.id));
    expect((await firstValueFrom(forum.listar('c1'))).some((x) => x.id === t.id)).toBe(false);
  });

  it('pergunta inexistente dá erro 404', async () => {
    await expect(firstValueFrom(forum.obter('c1', 'nao-existe'))).rejects.toMatchObject({ status: 404 });
  });

  it('sem usuário logado não dá para perguntar', async () => {
    usuario.set(null);
    await expect(firstValueFrom(forum.criar('c1', { titulo: 'Titulo', texto: 'Texto longo' }))).rejects.toThrow(/Sessão/);
  });
});
