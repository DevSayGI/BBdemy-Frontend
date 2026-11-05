# Gestão de cursos: edição, curadoria, status e fórum

| Pasta | Task | Rotas | O que faz |
|---|---|---|---|
| `edicao-curso/` | FE-10 | `/professor/cursos/:id/editar` | O instrutor edita título, descrição, categoria e materiais e envia para a curadoria |
| `curadoria/` | FE-11 | `/admin/moderacao` e `/admin/moderacao/:id` | O curador vê a fila, visualiza o curso, aprova ou rejeita (com motivo) |
| `status-curso/` | FE-12 | `/professor/cursos` e `/professor/cursos/:id` | O instrutor acompanha o status de cada curso, a linha do tempo e o motivo de uma rejeição |
| `forum-curso/` | FE-12A | `/aluno/cursos/:id/forum` e `/professor/cursos/:id/forum` (e `.../forum/:topicoId`) | Perguntas e respostas dentro do curso |
| `gestao-cursos/` (esta pasta) | todas | | Dados compartilhados: modelos, configuração e o serviço único de cursos |

As telas de edição, curadoria e status só falam com `gestao-cursos.service.ts`. O fórum fala com `forum-curso/forum.service.ts`.
Quando o back entregar uma rota, a troca acontece nesses dois arquivos.

## Como o fluxo funciona (de ponta a ponta)

1. Instrutor abre **Editar curso** (FE-10) e clica em "Enviar alterações". O curso passa a **Em revisão**.
2. O curso aparece na **fila de curadoria** (FE-11). O curador visualiza e aprova (vira **Publicado**) ou rejeita com motivo (vira **Rejeitado**).
3. O instrutor vê o resultado na tela de **status** (FE-12), com a linha do tempo e, se foi rejeitado, o motivo, e pode editar e reenviar.
4. Aluno e instrutor conversam no **fórum** do curso (FE-12A).

## Ligação com o back-end

Para achar todos os pontos pendentes no código: `Ctrl+Shift+F` e procurar `TODO(BE)`.
As chaves de simulação ficam em `gestao.config.ts`.

| O quê | Back tem? | Hoje | Onde mudar quando o back entregar |
|---|---|---|---|
| Cursos publicados (`GET /cursos`, 12 por página, até 100) | Sim | Real (pede `size=100`). Simulado se `USE_MOCK_API = true` | Nada |
| Curso por id (`GET /cursos/{id}`) | Não | Procura na lista de publicados | `gestao-cursos.service.ts`, método `obter` |
| Editar curso e enviar para revisão | Não | Simulado no navegador | `gestao-cursos.service.ts`, método `enviarAlteracoes`, e `gestao.config.ts` (`revisao = false`) |
| Listar cursos por status (fila de curadoria e "meus cursos" com rascunhos) | Não | Simulado | `filaDeRevisao`, `avaliados` e `meusCursos` |
| Aprovar e rejeitar (com motivo) | Não | Simulado | `aprovar` e `rejeitar` |
| Histórico do curso (quem fez o quê e quando) | Não | Simulado | `CursoGestao.historico` (`gestao.models.ts`) |
| Nome, matrícula e unidade do instrutor | Não (o curso só traz `autorId`) | Vêm do usuário logado ou dos exemplos | `doBackParaGestao` e `enviarAlteracoes` |
| Upload de materiais | Não | Só o nome do arquivo é guardado | `edicao-curso.component.ts`, método `enviar` |
| Categorias válidas | Não | Lista fixa | `gestao.models.ts`, constante `CATEGORIAS` |
| Permissões (só o autor edita, só admin avalia) | Não | Checagem só nas telas | O back precisa validar pelo token |
| Fórum (tópicos, respostas, resposta oficial, moderação) | Não | Simulado no navegador | `forum-curso/forum.service.ts` (rotas sugeridas no topo do arquivo) |

## Dados de exemplo
Para as telas nunca ficarem vazias, existem 4 cursos de exemplo (`gestao.exemplos.ts`): `p1`, `p2`, `p3` (do painel do instrutor)
e `r1` (da fila do admin). Os ids são os mesmos que a Home já usa, então os links das Homes abrem estas telas.
Os exemplos `p1` a `p3` valem para qualquer professor; o `r1` pertence a outro instrutor.

O que o usuário faz nas telas fica no navegador (`localStorage`, chaves `bbdemy.gestao-cursos` e `bbdemy.forum`).
Para voltar ao estado inicial: DevTools > Application > Local Storage > apagar essas duas chaves.
