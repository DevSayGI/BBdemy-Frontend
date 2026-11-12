// =====================================================================
// FE-8 · Regras da tela de criação de curso (funções puras)
// =====================================================================

import { StatusCurso } from '../../home/home.models';
import { CursoEdicao } from '../curso.models';

// !! ASSUMIDO: mesmas categorias dos cursos de exemplo; o back-end não tem uma lista oficial.
export const CATEGORIAS = [
  'Compliance',
  'Dados',
  'Gestão',
  'Marketing',
  'Negócios',
  'Tecnologia',
] as const;

/** Publicado ou em revisão não muda sem passar de novo pela curadoria. */
export function podeEditar(status: StatusCurso | null): boolean {
  return status === null || status === 'RASCUNHO' || status === 'REJEITADO';
}

/** Só aceita http(s), para o link poder ser aberto com segurança pelo aluno. */
export function urlValida(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(url.trim());
}

/**
 * O rascunho aceita curso incompleto (só o título é obrigatório); para enviar
 * à aprovação o curso precisa estar completo. Devolve o que falta, em texto.
 */
export function problemasDeEnvio(curso: CursoEdicao): string[] {
  const problemas: string[] = [];
  if (!curso.titulo.trim()) problemas.push('Informe o título do curso.');
  if (!curso.descricao.trim()) problemas.push('Informe a descrição do curso.');
  if (!curso.categoria) problemas.push('Escolha uma categoria.');
  if (curso.aulas.length === 0) problemas.push('Adicione pelo menos uma aula.');
  curso.aulas.forEach((aula, i) => {
    if (!aula.titulo.trim()) problemas.push(`A aula ${i + 1} está sem título.`);
    if (aula.tipo === 'VIDEO' && !urlValida(aula.videoUrl ?? '')) {
      problemas.push(`A aula ${i + 1} precisa de um link de vídeo válido.`);
    }
  });
  curso.materiais.forEach((material, i) => {
    if (!material.nome.trim()) problemas.push(`O material ${i + 1} está sem nome.`);
    if (!urlValida(material.url)) {
      problemas.push(`O material "${material.nome.trim() || i + 1}" precisa de um link válido.`);
    }
  });
  return problemas;
}
