import { TestBed } from '@angular/core/testing';

import { Aula, Material } from '../../curso.models';
import { problemasDeEnvio } from '../curso-form.regras';
import { EstruturaCursoComponent } from './estrutura-curso.component';
import { moverItem, removerAulaDaEstrutura, resumirEstrutura } from './estrutura-curso.regras';

const AULAS: Aula[] = [
  { id: 'a1', titulo: 'Primeira', tipo: 'TEXTO', videoUrl: null, duracaoMin: 10 },
  { id: 'a2', titulo: 'Segunda', tipo: 'VIDEO', videoUrl: 'https://example.com/v', duracaoMin: 15 },
];
const MATERIAIS: Material[] = [
  { id: 'm1', nome: 'Guia', tipo: 'PDF', url: 'https://example.com/g.pdf', aulaId: null },
  { id: 'm2', nome: 'Exercícios', tipo: 'PLANILHA', url: 'https://example.com/e.xlsx', aulaId: 'a2' },
];

function montar(aulas: Aula[] = AULAS, materiais: Material[] = MATERIAIS, editavel = true) {
  const fixture = TestBed.createComponent(EstruturaCursoComponent);
  fixture.componentRef.setInput('aulas', aulas);
  fixture.componentRef.setInput('materiais', materiais);
  fixture.componentRef.setInput('editavel', editavel);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const componente = fixture.componentInstance;
  const clicar = (rotulo: string) => {
    const botao =
      el.querySelector<HTMLButtonElement>(`[aria-label="${rotulo}"]`) ??
      [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(rotulo));
    botao!.click();
    fixture.detectChanges();
  };
  const preencher = (seletor: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement>(seletor)!;
    campo.value = valor;
    campo.dispatchEvent(new Event(campo.tagName === 'SELECT' ? 'change' : 'input'));
    fixture.detectChanges();
  };
  const previa = () => [...el.querySelectorAll('.arvore > li > strong')].map((n) => n.textContent);
  return { fixture, el, componente, clicar, preencher, previa };
}

describe('EstruturaCursoComponent (FE-9)', () => {
  it('adiciona uma aula, informa o vídeo e ela aparece na estrutura', () => {
    const { el, componente, clicar, preencher, previa } = montar([], []);
    preencher('#nova-aula', 'Aula nova');
    clicar('Adicionar aula');
    expect(previa()).toEqual(['Aula nova']);
    expect(el.querySelector('.previa')?.textContent).toContain('Vincule um vídeo válido');

    const id = componente.aulas()[0].id;
    preencher(`[id="video-${id}"]`, 'https://example.com/novo');
    preencher(`[id="duracao-${id}"]`, '20');
    expect(componente.aulas()[0].videoUrl).toBe('https://example.com/novo');
    expect(componente.aulas()[0].duracaoMin).toBe(20);
    expect(el.querySelector('.previa')?.textContent).not.toContain('Vincule um vídeo válido');
    expect(el.querySelector('.resumo')?.textContent).toContain('20 min');
  });

  it('reordena as aulas e a estrutura acompanha', () => {
    const { el, clicar, previa } = montar();
    expect(el.querySelector<HTMLButtonElement>('[aria-label="Subir a aula Primeira"]')?.disabled).toBe(true);
    clicar('Descer a aula Primeira');
    expect(previa()).toEqual(['Segunda', 'Primeira']);
  });

  it('trocar a aula para texto esconde e limpa o link do vídeo', () => {
    const { el, componente, preencher } = montar();
    preencher('[id="tipo-a2"]', 'TEXTO');
    expect(componente.aulas()[1].videoUrl).toBeNull();
    expect(el.querySelector('[id="video-a2"]')).toBeNull();
  });

  it('adiciona um material de vídeo e vincula à aula de texto', () => {
    const aulaTexto = AULAS[0];
    const { el, componente, clicar, preencher } = montar([aulaTexto], []);
    expect(el.querySelector('.previa')?.textContent).toContain('Vincule um vídeo válido');

    preencher('[aria-label="Nome do material"]', 'Vídeo complementar');
    preencher('[aria-label="Link do material"]', 'https://example.com/video.mp4');
    clicar('Adicionar material');

    const material = componente.materiais()[0];
    preencher(`[id="tipo-${material.id}"]`, 'VIDEO');
    preencher(`[id="aula-${material.id}"]`, aulaTexto.id);

    expect(componente.materiais()[0]).toMatchObject({ tipo: 'VIDEO', aulaId: aulaTexto.id });
    expect(el.querySelector('.resumo')?.textContent).toContain('1 vídeo');
    expect(el.querySelector('.previa')?.textContent).not.toContain('Vincule um vídeo válido');
    expect(el.querySelector(`[id="tipo-${material.id}"]`)?.textContent).toContain('Vídeo');
  });

  it('adiciona material comum e vincula a uma aula', () => {
    const { el, componente, clicar, preencher } = montar();
    preencher('[aria-label="Nome do material"]', 'Slides');
    preencher('[aria-label="Link do material"]', 'https://example.com/s.pptx');
    clicar('Adicionar material');
    const novo = componente.materiais()[2];
    expect(novo.aulaId).toBeNull();
    expect(el.querySelector('.gerais')?.textContent).toContain('Slides');

    preencher(`[id="aula-${novo.id}"]`, 'a1');
    expect(componente.materiais()[2].aulaId).toBe('a1');
    expect(el.querySelector('.arvore')?.textContent).toContain('Slides');
    expect(el.querySelector('.gerais')?.textContent).not.toContain('Slides');
  });

  it('remover uma aula mantém os materiais dela como gerais', () => {
    const { el, componente, clicar } = montar();
    clicar('Remover a aula Segunda');
    expect(componente.aulas().map((a) => a.id)).toEqual(['a1']);
    expect(componente.materiais()[1].aulaId).toBeNull();
    expect(el.querySelector('.gerais')?.textContent).toContain('Exercícios');
  });

  it('somente leitura mostra a estrutura, sem os controles de edição', () => {
    const { el, previa } = montar(AULAS, MATERIAIS, false);
    expect(previa()).toEqual(['Primeira', 'Segunda']);
    expect(el.querySelector('#nova-aula')).toBeNull();
    expect(el.querySelector('button')).toBeNull();
  });
});

describe('regras da estrutura (FE-9)', () => {
  it('moverItem não sai dos limites nem altera a lista original', () => {
    const lista = ['a', 'b', 'c'];
    expect(moverItem(lista, 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moverItem(lista, 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moverItem(lista, 0, -1)).toBe(lista);
    expect(moverItem(lista, 2, 1)).toBe(lista);
    expect(lista).toEqual(['a', 'b', 'c']);
  });

  it('removerAulaDaEstrutura só desvincula os materiais da aula removida', () => {
    const { materiais } = removerAulaDaEstrutura(AULAS, MATERIAIS, 'a1');
    expect(materiais[1].aulaId).toBe('a2');
  });

  it('resumirEstrutura soma aulas, vídeos, minutos e materiais', () => {
    expect(resumirEstrutura(AULAS, MATERIAIS)).toEqual({ aulas: 2, videos: 1, minutos: 25, materiais: 2 });
  });

  it('conta material VIDEO vinculado como vídeo da aula', () => {
    const materialVideo: Material = {
      id: 'm3',
      nome: 'Vídeo',
      tipo: 'VIDEO',
      url: 'https://example.com/video.mp4',
      aulaId: 'a1',
    };

    expect(resumirEstrutura(AULAS, [...MATERIAIS, materialVideo])).toEqual({
      aulas: 2,
      videos: 2,
      minutos: 25,
      materiais: 3,
    });
  });

  it('envio barra aula sem título ou vídeo válido e material com link inválido', () => {
    const problemas = problemasDeEnvio({
      titulo: 'T',
      descricao: 'D',
      categoria: 'Dados',
      aulas: [
        { id: 'a', titulo: ' ', tipo: 'TEXTO', videoUrl: null, duracaoMin: null },
        { id: 'b', titulo: 'Vídeo', tipo: 'VIDEO', videoUrl: 'javascript:alert(1)', duracaoMin: null },
      ],
      materiais: [{ id: 'm', nome: 'Guia', tipo: 'LINK', url: 'ftp://x', aulaId: null }],
    });
    expect(problemas).toEqual([
      'A aula 1 está sem título.',
      'A aula 1 precisa ter um vídeo válido na aula, no conteúdo ou em um material vinculado.',
      'A aula 2 precisa ter um vídeo válido na aula, no conteúdo ou em um material vinculado.',
      'O material "Guia" precisa de um link válido.',
    ]);
  });
});
