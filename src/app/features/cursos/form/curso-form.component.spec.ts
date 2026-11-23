import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { CursoDataService } from '../curso-data.service';
import { CursoDetalhe, CursoEdicao } from '../curso.models';
import { CursoFormComponent } from './curso-form.component';
import { StatusCurso } from '../../home/home.models';
import { GestaoCursosService } from '../../gestao-cursos/gestao-cursos.service';
import { problemasDeEnvio } from './curso-form.regras';

const RASCUNHO: CursoDetalhe = {
  id: 'p3',
  titulo: 'Excel Avançado',
  descricao: 'Tabelas dinâmicas.',
  categoria: 'Dados',
  autorId: '2',
  instrutor: null,
  avaliacaoMedia: null,
  status: 'RASCUNHO',
  iniciado: false,
  aulas: [{ id: 'a1', titulo: 'Tabelas', tipo: 'TEXTO', videoUrl: null, duracaoMin: null }],
  materiais: [
    { id: 'm1', nome: 'Vídeo da aula', tipo: 'VIDEO', url: 'https://example.com/video.mp4', aulaId: 'a1' },
  ],
};

type Salvar = (d: CursoEdicao, s: StatusCurso, id: string | null) => Observable<CursoDetalhe>;

function montar(opcoes: { id?: string; obter?: () => Observable<CursoDetalhe>; salvar?: Salvar } = {}) {
  const salvar = vi.fn<Salvar>(
    opcoes.salvar ?? ((d, status, id) => of({ ...RASCUNHO, ...d, status, id: id ?? 'novo' })),
  );
  const registrarEnvio = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: CursoDataService,
        useValue: { obter: opcoes.obter ?? (() => of(RASCUNHO)), salvar },
      },
      { provide: GestaoCursosService, useValue: { registrarEnvio } },
    ],
  });
  const fixture = TestBed.createComponent(CursoFormComponent);
  if (opcoes.id) fixture.componentRef.setInput('id', opcoes.id);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;

  const preencher = (seletor: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement>(seletor)!;
    campo.value = valor;
    campo.dispatchEvent(new Event(campo.tagName === 'SELECT' ? 'change' : 'input'));
    fixture.detectChanges();
  };
  const clicar = (texto: string) => {
    const botao = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texto));
    botao!.click();
    fixture.detectChanges();
  };
  return { fixture, el, salvar, registrarEnvio, preencher, clicar };
}

describe('CursoFormComponent (FE-8)', () => {
  it('mostra os campos pedidos e as duas ações', () => {
    const { el } = montar();
    for (const campo of ['#titulo', '#descricao', '#categoria', '#nova-aula']) {
      expect(el.querySelector(campo)).not.toBeNull();
    }
    expect(el.textContent).toContain('Materiais');
    expect(el.textContent).toContain('Salvar rascunho');
    expect(el.textContent).toContain('Enviar para aprovação');
  });

  it('instrutor preenche os dados e salva como rascunho', () => {
    const { el, salvar, preencher, clicar } = montar();
    preencher('#titulo', '  Curso novo ');
    preencher('#descricao', 'Descrição');
    preencher('#categoria', 'Dados');
    preencher('#nova-aula', 'Primeira aula');
    clicar('Adicionar aula');
    clicar('Salvar rascunho');

    const [dados, status, id] = salvar.mock.calls[0];
    expect(status).toBe('RASCUNHO');
    expect(id).toBeNull();
    expect(dados.titulo).toBe('Curso novo');
    expect(dados.categoria).toBe('Dados');
    expect(dados.aulas.map((a) => a.titulo)).toEqual(['Primeira aula']);
    expect(el.querySelector('.alerta-sucesso')?.textContent).toContain('Rascunho salvo');
  });

  it('rascunho exige só o título', () => {
    const { el, salvar, preencher, clicar } = montar();
    clicar('Salvar rascunho');
    expect(salvar).not.toHaveBeenCalled();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('título');

    preencher('#titulo', 'Só o título');
    clicar('Salvar rascunho');
    expect(salvar).toHaveBeenCalledOnce();
  });

  it('salvar de novo atualiza o mesmo curso em vez de criar outro', () => {
    const { salvar, preencher, clicar } = montar();
    preencher('#titulo', 'Curso');
    clicar('Salvar rascunho');
    clicar('Salvar rascunho');
    expect(salvar.mock.calls[1][2]).toBe('novo');
  });

  it('enviar para aprovação exige o curso completo', () => {
    const { el, salvar, preencher, clicar } = montar();
    preencher('#titulo', 'Curso');
    clicar('Enviar para aprovação');
    expect(salvar).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Informe a descrição');
    expect(el.textContent).toContain('Adicione pelo menos uma aula');
  });

  it('a lista de problemas some quando o instrutor corrige algo', () => {
    const { el, preencher, clicar } = montar();
    clicar('Enviar para aprovação');
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    preencher('#titulo', 'Curso');
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('curso completo vai para revisão e deixa de ser editável', () => {
    const { el, salvar, registrarEnvio, clicar } = montar({ id: 'p3' });
    clicar('Enviar para aprovação');
    expect(salvar.mock.calls[0][1]).toBe('EM_REVISAO');
    expect(salvar.mock.calls[0][2]).toBe('p3');
    expect(registrarEnvio).toHaveBeenCalledWith(expect.objectContaining({ id: 'p3', status: 'EM_REVISAO' }));
    expect(el.textContent).toContain('enviado para aprovação');
    expect(el.textContent).not.toContain('Salvar rascunho');
    expect(el.querySelector<HTMLInputElement>('#titulo')?.disabled).toBe(true);
  });

  it('abre um rascunho existente com os dados preenchidos', () => {
    const { el } = montar({ id: 'p3' });
    expect(el.querySelector<HTMLInputElement>('#titulo')?.value).toBe('Excel Avançado');
    expect(el.querySelector<HTMLSelectElement>('#categoria')?.value).toBe('Dados');
    expect(el.textContent).toContain('Tabelas');
  });

  it('curso publicado abre só para leitura', () => {
    const { el } = montar({ id: 'p1', obter: () => of({ ...RASCUNHO, status: 'PUBLICADO' }) });
    expect(el.textContent).toContain('não pode ser editado');
    expect(el.textContent).not.toContain('Salvar rascunho');
  });

  it('falha ao salvar avisa e mantém o que foi digitado', () => {
    const { el, preencher, clicar } = montar({ salvar: () => throwError(() => new Error('x')) });
    preencher('#titulo', 'Curso');
    clicar('Salvar rascunho');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível salvar');
    expect(el.querySelector<HTMLInputElement>('#titulo')?.value).toBe('Curso');
  });

  it('material sem link válido não entra na lista', () => {
    const { el, clicar } = montar();
    (el.querySelector('[aria-label="Nome do material"]') as HTMLInputElement).value = 'Guia';
    (el.querySelector('[aria-label="Link do material"]') as HTMLInputElement).value = 'javascript:alert(1)';
    clicar('Adicionar material');
    expect(el.textContent).toContain('Nenhum material adicionado');
    expect(el.textContent).toContain('http:// ou https://');
  });
});

describe('problemasDeEnvio (FE-8)', () => {
  it('aceita aula de texto com material VIDEO vinculado', () => {
    expect(
      problemasDeEnvio({
        titulo: 'T',
        descricao: 'D',
        categoria: 'Dados',
        aulas: RASCUNHO.aulas,
        materiais: RASCUNHO.materiais,
      }),
    ).toEqual([]);
  });

  it('não conta material VIDEO geral como vídeo da aula', () => {
    const problemas = problemasDeEnvio({
      titulo: 'T',
      descricao: 'D',
      categoria: 'Dados',
      aulas: RASCUNHO.aulas,
      materiais: [{ ...RASCUNHO.materiais[0], aulaId: null }],
    });

    expect(problemas).toContain(
      'A aula 1 precisa ter um vídeo válido na aula, no conteúdo ou em um material vinculado.',
    );
  });

  it('aceita vídeo em conteúdo quando a URL do conteúdo é exposta como videoUrl da aula', () => {
    expect(
      problemasDeEnvio({
        titulo: 'T',
        descricao: 'D',
        categoria: 'Dados',
        aulas: [{
          id: 'a1',
          titulo: 'Texto com vídeo',
          tipo: 'TEXTO',
          videoUrl: 'https://example.com/video.mp4',
          duracaoMin: null,
          conteudos: [{ tipo: 'VIDEO' }],
        }],
        materiais: [],
      }),
    ).toEqual([]);
  });
});
