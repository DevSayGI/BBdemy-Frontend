// =====================================================================
// FE-9 · Regras da estrutura do curso (funções puras)
// =====================================================================

import { Aula, Material } from '../../curso.models';
import { aulaPossuiVideo } from '../curso-form.regras';

/** Devolve uma nova lista com o item movido; fora dos limites, nada muda. */
export function moverItem<T>(lista: T[], indice: number, delta: number): T[] {
  const destino = indice + delta;
  if (indice < 0 || indice >= lista.length || destino < 0 || destino >= lista.length) return lista;
  const nova = [...lista];
  [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
  return nova;
}

/** Remove a aula sem perder os materiais dela: eles passam a ser do curso todo. */
export function removerAulaDaEstrutura(
  aulas: Aula[],
  materiais: Material[],
  aulaId: string,
): { aulas: Aula[]; materiais: Material[] } {
  return {
    aulas: aulas.filter((a) => a.id !== aulaId),
    materiais: materiais.map((m) => (m.aulaId === aulaId ? { ...m, aulaId: null } : m)),
  };
}

export function resumirEstrutura(aulas: Aula[], materiais: Material[]) {
  return {
    aulas: aulas.length,
    videos: aulas.filter((aula) => aulaPossuiVideo(aula, materiais)).length,
    minutos: aulas.reduce((total, a) => total + (a.duracaoMin ?? 0), 0),
    materiais: materiais.length,
  };
}
