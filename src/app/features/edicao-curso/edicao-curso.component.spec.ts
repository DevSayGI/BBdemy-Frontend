import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { CursoGestao } from '../gestao-cursos/gestao.models';
import { GestaoCursosService } from '../gestao-cursos/gestao-cursos.service';
import { EdicaoCursoComponent } from './edicao-curso.component';
import { formatarTamanho, validarArquivos } from './materiais';

const CURSO: CursoGestao = {
  id: 'c1', titulo: 'Python', descricao: 'desc', categoria: 'Tecnologia', autorId: 'u1', aulas: [],
  materiais: ['guia.pdf'], status: 'PUBLICADO', instrutor: 'Carla', matriculaInstrutor: 'F1', unidade: 'X',
  enviadoEm: null, historico: [],
};

function montar(obter = () => of(CURSO), enviarAlteracoes = vi.fn(() => of(CURSO)), usuarioId = 'u1') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: GestaoCursosService, useValue: { obter, enviarAlteracoes } },
      { provide: AuthService, useValue: { usuario: signal({ id: usuarioId }) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1' }) } } },
    ],
  });
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(EdicaoCursoComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const digitar = (seletor: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement>(seletor)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  return { fixture, el, enviarAlteracoes, navegar, digitar };
}

describe('EdicaoCursoComponent (FE-10)', () => {
  it('carrega os dados do curso nos campos e lista os materiais', () => {
    const { el } = montar();
    expect(el.querySelector<HTMLInputElement>('#e-titulo')!.value).toBe('Python');
    expect(el.querySelector<HTMLSelectElement>('#e-categoria')!.value).toBe('Tecnologia');
    expect(el.querySelector('.lista')?.textContent).toContain('guia.pdf');
  });

  it('quem não é o autor não consegue editar', () => {
    const { el } = montar(() => of(CURSO), undefined, 'outro');
    expect(el.textContent).toContain('Você não pode editar este curso');
    expect(el.querySelector('form')).toBeNull();
  });

  it('os cursos de exemplo (demo) podem ser editados por qualquer professor', () => {
    const { el } = montar(() => of({ ...CURSO, autorId: null, demo: true }), undefined, 'qualquer');
    expect(el.querySelector('form')).not.toBeNull();
  });

  it('curso inexistente mostra "não encontrado"', () => {
    const { el } = montar(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(el.textContent).toContain('Curso não encontrado');
  });

  it('sem título não envia e mostra o erro do campo', () => {
    const { el, enviarAlteracoes, digitar, fixture } = montar();
    digitar('#e-titulo', '   ');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(enviarAlteracoes).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Informe o título do curso.');
  });

  it('envia as alterações e vai para a tela de status com aviso', () => {
    const { el, enviarAlteracoes, navegar, digitar } = montar();
    digitar('#e-titulo', '  Python 2  ');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(enviarAlteracoes).toHaveBeenCalledWith('c1', {
      titulo: 'Python 2', descricao: 'desc', categoria: 'Tecnologia', materiais: ['guia.pdf'],
    });
    expect(navegar).toHaveBeenCalledWith(['/professor/cursos', 'c1'], { queryParams: { aviso: 'enviado' } });
  });

  it('remover material tira o arquivo da lista, e "Desfazer" traz tudo de volta', () => {
    const { el, fixture, digitar } = montar();
    digitar('#e-titulo', 'Outro');
    el.querySelector<HTMLButtonElement>('.lista button')!.click();
    fixture.detectChanges();
    expect(el.querySelector('.lista')).toBeNull();

    el.querySelector<HTMLButtonElement>('.botoes button')!.click(); // primeiro botão = Desfazer
    fixture.detectChanges();
    expect(el.querySelector<HTMLInputElement>('#e-titulo')!.value).toBe('Python');
    expect(el.querySelector('.lista')?.textContent).toContain('guia.pdf');
  });

  it('avisa quando o curso já está em revisão', () => {
    const { el } = montar(() => of({ ...CURSO, status: 'EM_REVISAO' as const }));
    expect(el.textContent).toContain('já está na fila da curadoria');
  });

  it('mostra erro de conexão quando o envio falha por falta de rede', () => {
    const { el, fixture } = montar(() => of(CURSO), vi.fn(() => throwError(() => new HttpErrorResponse({ status: 0 }))));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Sem conexão com o servidor');
  });
});

describe('materiais de apoio', () => {
  const arquivo = (nome: string, tamanho = 100) => ({ name: nome, size: tamanho }) as File;

  it('formata o tamanho', () => {
    expect(formatarTamanho(512)).toBe('512 B');
    expect(formatarTamanho(1536)).toBe('1,5 KB');
    expect(formatarTamanho(5 * 1024 * 1024)).toBe('5,0 MB');
  });

  it('aceita tipos permitidos, recusa os outros e os repetidos', () => {
    const { aceitos, erros } = validarArquivos(
      [arquivo('Aula.PDF'), arquivo('virus.exe'), arquivo('aula.pdf')],
      [],
    );
    expect(aceitos.map((a) => a.nome)).toEqual(['Aula.PDF']);
    expect(erros.length).toBe(2);
  });

  it('recusa arquivo acima de 20 MB e respeita o máximo de 10', () => {
    expect(validarArquivos([arquivo('g.zip', 21 * 1024 * 1024)], []).erros[0]).toContain('20 MB');
    const atuais = Array.from({ length: 10 }, (_, i) => ({ nome: `${i}.pdf` }));
    expect(validarArquivos([arquivo('x.pdf')], atuais).erros[0]).toContain('10 arquivos');
  });
});
