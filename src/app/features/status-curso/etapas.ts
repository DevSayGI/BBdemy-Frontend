import { StatusCurso } from '../gestao-cursos/gestao.models';

export type EstadoEtapa = 'feita' | 'atual' | 'pendente' | 'erro';

export interface Etapa {
  rotulo: string;
  estado: EstadoEtapa;
}

/** Monta as 3 etapas da barra de progresso (Rascunho > Em revisão > Publicado) conforme o status. */
export function montarEtapas(status: StatusCurso): Etapa[] {
  switch (status) {
    case 'RASCUNHO':
      return [
        { rotulo: 'Rascunho', estado: 'atual' },
        { rotulo: 'Em revisão', estado: 'pendente' },
        { rotulo: 'Publicado', estado: 'pendente' },
      ];
    case 'EM_REVISAO':
      return [
        { rotulo: 'Rascunho', estado: 'feita' },
        { rotulo: 'Em revisão', estado: 'atual' },
        { rotulo: 'Publicado', estado: 'pendente' },
      ];
    case 'PUBLICADO':
      return [
        { rotulo: 'Rascunho', estado: 'feita' },
        { rotulo: 'Em revisão', estado: 'feita' },
        { rotulo: 'Publicado', estado: 'feita' },
      ];
    case 'REJEITADO':
      return [
        { rotulo: 'Rascunho', estado: 'feita' },
        { rotulo: 'Em revisão', estado: 'feita' },
        { rotulo: 'Rejeitado', estado: 'erro' },
      ];
  }
}

export const ROTULO_EVENTO = {
  CRIADO: 'Curso criado',
  ENVIADO: 'Enviado para a curadoria',
  APROVADO: 'Aprovado pela curadoria',
  REJEITADO: 'Rejeitado pela curadoria',
} as const;
