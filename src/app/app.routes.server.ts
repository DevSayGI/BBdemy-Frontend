import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * - /login é pré-renderizado (página pública).
 * - Demais rotas dependem da sessão guardada no navegador, então são renderizadas no cliente.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'login', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
