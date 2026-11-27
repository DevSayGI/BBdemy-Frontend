// =====================================================================
// Gestão de cursos (edição, curadoria, status e fórum) — o que é real e o que é simulado
// =====================================================================
// Cada chave diz se uma parte usa dados simulados (true, guardados no navegador) ou
// o back-end de verdade (false). Para achar tudo o que falta no back:
//   Ctrl+Shift+F e procurar por  TODO(BE)
import { USE_MOCK_API } from '../../core/api.config';

export interface SimulacaoGestao {
  /** Cursos publicados (GET /cursos). O back já tem. Segue a chave geral USE_MOCK_API. */
  cursos: boolean;
  /** Edição, envio para revisão, fila e decisões da curadoria. */
  revisao: boolean;
  /** Fórum do curso. Segue a chave geral USE_MOCK_API (o back tem os endpoints do fórum). */
  forum: boolean;
}

export const SIMULACAO_GESTAO: SimulacaoGestao = {
  cursos: USE_MOCK_API,
  revisao: USE_MOCK_API,
  forum: USE_MOCK_API,
};
