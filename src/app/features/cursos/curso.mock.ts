import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

import { CURSOS_MOCK } from '../catalogo/catalogo.mock';
import { CursoApi } from '../catalogo/catalogo.models';
import { CursoDoProfessor, StatusCurso } from '../home/home.models';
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
    videoUrl: i === 0 ? null : '/videos/aula-demo.webm',
    duracaoMin: 10 + i * 5,
    modulo: i < 2 ? '01 · Introdução' : '02 · Na prática',
    resumo: `Nesta aula: ${titulo}. Acompanhe o conteúdo e consulte os materiais de apoio. Este é um conteúdo de demonstração; os vídeos reais serão fornecidos pelo instrutor.`,
  }));
  const materiais: Material[] = [
    {
      id: `${id}-m1`,
      nome: 'Guia do curso',
      tipo: 'LINK',
      url: '/materiais/guia-demo.txt',
      aulaId: null,
    },
  ];
  if (aulas[1]) {
    materiais.push({
      id: `${id}-m2`,
      nome: `Exercícios — ${aulas[1].titulo}`,
      tipo: 'LINK',
      url: '/materiais/exercicios-demo.txt',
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

/** Usuária de teste professor@bbdemy.com (ver core/mock/mock-auth.api.ts). */
const ID_PROFESSOR_DEMO = '2';
const ALUNOS_INSCRITOS: Record<string, number> = { p1: 412 };

/**
 * Os cursos da Home usam outros ids (c1 no aluno, p1 no instrutor), então eles
 * também entram aqui para os links "Continuar" e "Editar" não caírem no vazio.
 */
const CURSOS_INICIAIS: CursoDetalheApi[] = [
  ...CURSOS_MOCK.map((c) => detalhar(c, c.id as string, 'PUBLICADO')),
  detalhar(porId('m1'), 'c1', 'PUBLICADO'),
  detalhar(porId('m2'), 'c2', 'PUBLICADO'),
  detalhar(porId('m3'), 'c3', 'PUBLICADO'),
  { ...detalhar(porId('m1'), 'p1', 'PUBLICADO'), autorId: ID_PROFESSOR_DEMO },
  { ...detalhar(porId('m7'), 'p2', 'EM_REVISAO'), autorId: ID_PROFESSOR_DEMO },
  { ...detalhar(porId('m8'), 'p3', 'RASCUNHO'), autorId: ID_PROFESSOR_DEMO, avaliacaoMedia: null },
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
  private readonly chaveSalvos = 'bbdemy.mock.cursos';
  private readonly noNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  private salvos = this.ler<CursoDetalheApi[]>(this.chaveSalvos) ?? [];
  private readonly iniciados = new Set(
    this.ler<string[]>(this.chaveIniciados) ?? INICIADOS_INICIAIS,
  );

  /** Os cursos salvos pelo instrutor substituem os iniciais de mesmo id. */
  private get cursos(): CursoDetalheApi[] {
    const idsSalvos = new Set(this.salvos.map((c) => c.id));
    return [...CURSOS_INICIAIS.filter((c) => !idsSalvos.has(c.id)), ...this.salvos];
  }

  listar(): CursoDetalheApi[] {
    return this.cursos
      .filter((c) => c.status === 'PUBLICADO')
      .map((c) => ({ ...c, iniciado: this.iniciados.has(c.id as string) }));
  }

  /** Cursos publicados e em revisão: contra eles um curso é comparado (FE-19). */
  paraComparacao(): CursoDetalheApi[] {
    return this.cursos.filter((c) => c.status === 'PUBLICADO' || c.status === 'EM_REVISAO');
  }

  buscar(id: string): CursoDetalheApi | null {
    const curso = this.cursos.find((c) => c.id === id);
    return curso ? { ...curso, iniciado: this.iniciados.has(id) } : null;
  }

  iniciar(id: string): void {
    this.iniciados.add(id);
    this.gravar(this.chaveIniciados, [...this.iniciados]);
  }

  salvar(curso: CursoDetalheApi): CursoDetalheApi {
    const salvo = { ...curso, id: curso.id || `n${Date.now()}` };
    this.salvos = [...this.salvos.filter((c) => c.id !== salvo.id), salvo];
    this.gravar(this.chaveSalvos, this.salvos);
    return salvo;
  }

  /** Cursos do instrutor, no formato que a Home dele usa. */
  doInstrutor(autorId: string): CursoDoProfessor[] {
    return this.cursos
      .filter((c) => c.autorId === autorId)
      .map((c) => ({
        id: c.id as string,
        titulo: c.titulo || 'Curso sem título',
        status: c.status ?? 'RASCUNHO',
        alunosInscritos: ALUNOS_INSCRITOS[c.id as string] ?? 0,
        avaliacaoMedia: c.avaliacaoMedia ?? null,
      }));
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
