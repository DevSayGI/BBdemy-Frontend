// =====================================================================
// FE-8 · Regras da tela de criação de curso (funções puras)
// =====================================================================

import { StatusCurso } from '../../home/home.models';
import { Aula, CursoEdicao, Material } from '../curso.models';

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
  try {
    const parsed = new URL(url.trim());
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname !== '';
  } catch (error: unknown) {
    if (error instanceof TypeError) return false;
    throw error;
  }
}

export function aulaPossuiVideo(aula: Aula, materiais: Material[]): boolean {
  const videoNaAula = aula.tipo === 'VIDEO' && urlValida(aula.videoUrl ?? '');
  const videoNoConteudo =
    aula.conteudos?.some(
      (conteudo) =>
        conteudo.tipo === 'VIDEO' && urlValida(conteudo.urlMaterial ?? aula.videoUrl ?? ''),
    ) ?? false;
  const videoNoMaterial = materiais.some(
    (material) =>
      material.tipo === 'VIDEO' &&
      material.aulaId === aula.id &&
      urlValida(material.url),
  );
  return videoNaAula || videoNoConteudo || videoNoMaterial;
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
    if (!aulaPossuiVideo(aula, curso.materiais)) {
      problemas.push(`A aula ${i + 1} precisa ter um vídeo válido na aula, no conteúdo ou em um material vinculado.`);
    }
  });
  curso.materiais.forEach((material, i) => {
    if (!material.nome.trim()) problemas.push(`O material ${i + 1} está sem nome.`);
    if (!urlValida(material.url)) {
      problemas.push(`O material "${material.nome.trim() || i + 1}" precisa de um link válido.`);
    }
    if (
      material.tipo === 'VIDEO' &&
      material.aulaId !== null &&
      !curso.aulas.some((aula) => aula.id === material.aulaId)
    ) {
      problemas.push(`O vídeo "${material.nome.trim() || i + 1}" deve estar vinculado a uma aula existente.`);
    }
  });
  return problemas;
}
