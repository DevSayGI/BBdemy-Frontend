import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { AprendizadoService, calcularProgresso } from './aprendizado.service';
import { paraCursoDetalhe } from '../cursos/curso-data.service';
import { urlEmbed, urlSegura } from './player.component';

const curso = paraCursoDetalhe({
  id: 'm1',
  titulo: 'Teste',
  aulas: [
    { id: 'a1', titulo: 'Um', modulo: 'Introdução' },
    { id: 'a2', titulo: 'Dois', modulo: 'Prática' },
  ],
});
describe('Progresso do aprendizado', () => {
  it('calcula percentual, restante e próximo módulo sem duplicar aulas', () => {
    const inicial = calcularProgresso(curso);
    const p = calcularProgresso(curso, { ...inicial, aulasConcluidas: ['a1', 'a1', 'removida'] });
    expect(p.percentual).toBe(50);
    expect(p.aulasConcluidas).toEqual(['a1']);
    expect(p.aulasRestantes).toBe(1);
    expect(p.moduloAtual).toBe('Prática');
    expect(p.proximaAulaId).toBe('a2');
  });
  it('representa curso finalizado e curso vazio sem próxima aula', () => {
    const inicial = calcularProgresso(curso);
    const p = calcularProgresso(curso, { ...inicial, aulasConcluidas: ['a1', 'a2'] });
    expect(p.percentual).toBe(100);
    expect(p.proximaAulaId).toBeNull();
    expect(p.aulasRestantes).toBe(0);
    expect(calcularProgresso({ ...curso, aulas: [] }).percentual).toBe(0);
  });
});
describe('Mídia do player', () => {
  it('converte apenas provedores permitidos para iframe', () => {
    expect(urlEmbed('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    expect(urlEmbed('https://vimeo.com/12345')).toBe('https://player.vimeo.com/video/12345');
    expect(urlEmbed('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(urlEmbed('javascript:alert(1)')).toBeNull();
    expect(urlSegura('javascript:alert(1)')).toBeNull();
  });
});
describe('Persistência e retomada em demonstração', () => {
  let usuarioId = 'teste-fe-13';
  beforeEach(() => {
    localStorage.clear();
    usuarioId = 'teste-fe-13';
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: AuthService, useValue: { usuario: () => ({ id: usuarioId }) } },
      ],
    });
  });
  it('concluir duas vezes não duplica progresso e navegar não conclui aulas', async () => {
    const dados = TestBed.inject(AprendizadoService);
    await firstValueFrom(dados.registrar(curso, 'a1', true));
    await firstValueFrom(dados.registrar(curso, 'a1', true));
    const p = await firstValueFrom(dados.registrar(curso, 'a2'));
    expect(p.percentual).toBe(50);
    expect(p.ultimaAulaId).toBe('a2');
    expect(p.aulasConcluidas).toEqual(['a1']);
    const historico = await firstValueFrom(dados.historico());
    expect(historico.find((c) => c.id === curso.id)?.progresso.ultimaAulaId).toBe('a2');
    expect(localStorage.getItem('bbdemy.aprendizado.v1.teste-fe-13')).toContain('a2');
    usuarioId = 'outro-aluno';
    expect((await firstValueFrom(dados.historico())).find((c) => c.id === curso.id)).toBeUndefined();
  });
});
