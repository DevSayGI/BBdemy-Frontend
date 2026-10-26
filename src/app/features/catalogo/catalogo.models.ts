// =====================================================================
// FE-5 · Catálogo de cursos — modelos de dados
// =====================================================================

/**
 * Curso EXATAMENTE como o back-end (Quarkus) devolve em GET /cursos.
 * Fonte: BBdemy-Backend / model/Curso.java
 *
 * Repare que quase tudo pode vir nulo: no Java, `Double avaliacaoMedia`,
 * `List<String> aulas`, `String descricao` etc. são objetos (não
 * primitivos), então um curso cadastrado "pela metade" chega com `null`.
 * Por isso aqui os campos são opcionais/anuláveis — e o service
 * converte tudo para o formato "limpo" (CursoCatalogo) logo na entrada.
 */
export interface CursoApi {
  // !! ASSUMIDO: o `id` vem como string (o Quarkus serializa o ObjectId do
  // Mongo como texto). Se vier como objeto {"$oid": "..."} o service
  // também trata (ver `paraCursoCatalogo`). Não consegui rodar o back
  // aqui para confirmar o formato real.
  // TODO(BACK): confirmar o formato do `id` com uma resposta real do GET /cursos.
  // Esperamos texto (o Quarkus costuma serializar o ObjectId do Mongo assim), mas
  // se vier como objeto {"$oid": "..."} o service também trata (ver `paraCursoCatalogo`).
  id?: string | { $oid: string } | null;
  titulo?: string | null;
  descricao?: string | null;
  autorId?: string | null;
  aulas?: string[] | null;
  categoria?: string | null;
  avaliacaoMedia?: number | null;
}

/**
 * Curso já "limpo", pronto para a tela usar sem ficar checando null.
 * É este o tipo que o catálogo e os filtros (FE-6) conhecem.
 */
export interface CursoCatalogo {
  id: string;
  titulo: string;
  descricao: string;
  categoria: string;
  totalAulas: number;
  /** null = curso ainda sem avaliações. */
  avaliacaoMedia: number | null;
}
