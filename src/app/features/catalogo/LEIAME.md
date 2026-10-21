# Catálogo de cursos (FE-5) e Pesquisa/filtros (FE-6)

| Arquivo | Task | O que faz |
|---|---|---|
| `catalogo.component.*` | FE-5 | Página `/aluno/catalogo`: carrega, mostra cards e estados (carregando/erro/vazio) |
| `catalogo-data.service.ts` | FE-5 | `GET /cursos` (ou mock se `USE_MOCK_API = true`) e limpeza dos campos nulos |
| `catalogo.models.ts` / `catalogo.mock.ts` | FE-5 | Tipos e cursos de exemplo |
| `filtros/catalogo-filtros.ts` | FE-6 | Regras de busca, categoria, nota e ordenação (funções puras) + URL |
| `filtros/filtros-catalogo.component.*` | FE-6 | Barra de busca e filtros |

Único arquivo da dupla alterado: `src/app/app.routes.ts` (a rota `aluno/catalogo` passou a abrir o `CatalogoComponent`).
