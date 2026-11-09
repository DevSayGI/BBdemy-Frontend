import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

import { CURSOS_MOCK } from '../catalogo/catalogo.mock';
import { CursoApi } from '../catalogo/catalogo.models';
import { StatusCurso } from '../home/home.models';
import { Aula, CursoDetalheApi, Material } from './curso.models';

const INSTRUTORES: Record<string, string> = {
  a1: 'Carla Lima',
  a2: 'Carlos Lima',
  a3: 'Marina Duarte',
  a4: 'Paulo Reis',
  a5: 'Beatriz Nunes',
};

/** Transforma um curso do catálogo (aulas só com título) em curso completo. */
function detalhar(curso: CursoApi, id: string, status: StatusCurso): CursoDetalheApi {
  const aulas: Aula[] = (curso.aulas ?? []).map((titulo, i) => ({
    id: `${id}-a${i + 1}`,
    titulo,
    // A primeira aula é a apresentação em texto; as demais são vídeos.
    tipo: i === 0 ? 'TEXTO' : 'VIDEO',
    videoUrl: i === 0 ? null : `https://example.com/videos/${id}-${i + 1}`,
    duracaoMin: 10 + i * 5,
  }));
  const materiais: Material[] = [
    {
      id: `${id}-m1`,
      nome: 'Guia do curso',
      tipo: 'PDF',
      url: `https://example.com/materiais/${id}-guia.pdf`,
      aulaId: null,
    },
  ];
  if (aulas[1]) {
    materiais.push({
      id: `${id}-m2`,
      nome: `Exercícios — ${aulas[1].titulo}`,
      tipo: 'PLANILHA',
      url: `https://example.com/materiais/${id}-exercicios.xlsx`,
      aulaId: aulas[1].id,
    });
  }
  return {
    ...curso,
    id,
    status,
    aulas,
    materiais,
    instrutor: INSTRUTORES[curso.autorId ?? ''] ?? null,
  };
}

const porId = (id: string): CursoApi => CURSOS_MOCK.find((c) => c.id === id)!;

/**
 * Os cursos da Home usam outros ids (c1 no aluno, p1 no instrutor), então eles
 * também entram aqui para os links "Continuar" e "Editar" não caírem no vazio.
 */
const CURSOS_INICIAIS: CursoDetalheApi[] = [
  ...CURSOS_MOCK.map((c) => detalhar(c, c.id as string, 'PUBLICADO')),
  detalhar(porId('m1'), 'c1', 'PUBLICADO'),
  detalhar(porId('m2'), 'c2', 'PUBLICADO'),
  detalhar(porId('m3'), 'c3', 'PUBLICADO'),
];

/** Cursos que o aluno de teste já tem em andamento na Home. */
const INICIADOS_INICIAIS = ['c1', 'c2', 'c3'];

/**
 * "Banco" simulado, usado SÓ quando USE_MOCK_API = true. Guarda no localStorage
 * o que muda, para os dados sobreviverem ao F5 durante a demonstração.
 */
@Injectable({ providedIn: 'root' })
export class MockCursosStore {
  private readonly chaveIniciados = 'bbdemy.mock.iniciados';
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly cursos = CURSOS_INICIAIS;
  private readonly iniciados = new Set(this.ler<string[]>(this.chaveIniciados) ?? INICIADOS_INICIAIS);

  buscar(id: string): CursoDetalheApi | null {
    const curso = this.cursos.find((c) => c.id === id);
    return curso ? { ...curso, iniciado: this.iniciados.has(id) } : null;
  }

  iniciar(id: string): void {
    this.iniciados.add(id);
    this.gravar(this.chaveIniciados, [...this.iniciados]);
  }

  private ler<T>(chave: string): T | null {
    if (!this.noNavegador) return null;
    try {
      const bruto = localStorage.getItem(chave);
      return bruto ? (JSON.parse(bruto) as T) : null;
    } catch {
      return null;
    }
  }

  private gravar(chave: string, valor: unknown): void {
    if (!this.noNavegador) return;
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* storage indisponível: os dados continuam apenas em memória */
    }
  }
}
