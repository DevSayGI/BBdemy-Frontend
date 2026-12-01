# Sala de aula (FE-13), progresso (FE-14), histórico (FE-15), recomendações (FE-16), feedback (FE-17) e fallback (FE-18)

| Arquivo | Task | O que faz |
|---|---|---|
| `player.component.*` | FE-13 | Sala de aula em `/aluno/cursos/:id/aulas`: vídeo (arquivo, YouTube ou Vimeo), módulos, resumo, materiais, anterior/próxima, conclusão das aulas e avaliação do curso ao atingir 100% ou depois, pelo botão **Avaliar curso** |
| `progresso.component.ts` | FE-14 | Percentual, aulas concluídas e restantes, módulo atual e próxima aula |
| `acompanhamento.component.*` | FE-15 | `/aluno/meus-cursos` e `/aluno/acompanhamento`: cursos com progresso, filtros e "continuar de onde parei" |
| `recomendacoes.component.ts` | FE-16/17/18 | Cursos recomendados com o motivo, botões **Foi útil / Não ajudou** em cada card (FE-17) e aviso + cursos em destaque quando não há dados ou a IA/servidor está fora (FE-18). Aparece na Home e no acompanhamento do aluno |
| `aprendizado.service.ts` | todas | Progresso, histórico e recomendações (mock ou API) |

## Como testar

1. Entre como `aluno@bbdemy.com` (senha na tela de login, modo demonstração).
2. No catálogo, abra um curso e clique em **Iniciar curso**.
3. Na sala de aula, troque de aula, veja resumo e materiais e marque aulas como concluídas.
4. Ao concluir a última aula, avalie o curso de 1 a 5 estrelas ou escolha "Agora não". Para avaliar depois, abra o curso concluído em **Meus cursos** e use **Avaliar curso** na sala de aula. No modo real, a nota é enviada para `POST /cursos/:id/avaliacoes`.
5. Abra **Meus cursos** ou **Meu progresso** para ver o histórico e retomar o curso. O botão de avaliação deixa de aparecer depois que a nota é enviada.

Com `USE_MOCK_API = true` o progresso fica salvo no `localStorage`, separado por usuário. O vídeo e os materiais de exemplo ficam em `public/videos` e `public/materiais`.

Abrir a aula só registra o acesso; a aula só conta como concluída quando o aluno clica em "Marcar como concluída".

## Back-end (TODO(BACK))

O back-end ainda não tem inscrição, progresso, histórico nem recomendações. Contratos esperados (o usuário vem do token):

- `GET /alunos/me/cursos`: lista `{ id, titulo, categoria, progresso }`, incluindo concluídos, do último acesso para o mais antigo.
- `GET /alunos/me/cursos/:id/progresso`: um `ProgressoCurso` (ver `aprendizado.models.ts`).
- `PUT /alunos/me/cursos/:id/progresso`: corpo `{ aulaId, concluida }`, devolve o `ProgressoCurso` atualizado. `concluida: false` só registra o acesso; concluir de novo não duplica.
- `GET /alunos/me/recomendacoes`: lista `{ id, titulo, categoria, motivo }`.
- `POST /cursos/:id/inscricoes`: inscrição (também usada pela página do curso). A sala de aula chama esse endpoint quando `GET /cursos/:id` não traz `iniciado: true`, então ele deve aceitar ser chamado de novo para quem já está inscrito.
- `GET /cursos/:id/avaliacoes/minha`: retorna `{ "avaliado": true|false }` para o usuário autenticado. O player consulta essa rota ao abrir um curso concluído para mostrar **Avaliar curso** apenas quando ainda não existe uma avaliação.

Exemplo de `ProgressoCurso`:

```json
{
  "cursoId": "curso1",
  "percentual": 50,
  "aulasConcluidas": ["a1"],
  "totalAulas": 2,
  "aulasRestantes": 1,
  "moduloAtual": "Na prática",
  "proximaAulaId": "a2",
  "proximaAulaTitulo": "Projeto final",
  "ultimaAulaId": "a2",
  "atualizadoEm": "2026-11-16T12:00:00Z"
}
```

Em `GET /cursos/:id`, as aulas aceitam os campos opcionais `modulo` e `resumo` (ou `conteudos[].resumo`). Sem módulo, as aulas ficam em "Conteúdo do curso". Os materiais seguem `materiais: [{ id, nome, tipo, url, aulaId }]`, com `aulaId: null` para material do curso todo.

## FE-17, FE-18 e FE-19 (back-end já implementado)

- `POST /alunos/me/recomendacoes/:cursoId/feedback` com `{ util: true|false, origem }`. Votar de novo troca o voto. `GET /alunos/me/recomendacoes` devolve `origem` (`IA` | `FALLBACK`) e `util` (voto do usuário ou `null`).
- A busca de semelhantes para instrutores lê `GET /cursos/:id` e envia `POST /cursos/semelhantes` com `{ cursoId, titulo, descricao, categoria }`. Na revisão administrativa, usa a rota dedicada `GET /cursos/:id/semelhantes`, restrita a ADMIN. O backend devolve `[{ id, titulo, categoria, status, autorId, instrutor, similaridade (0-1), criteriosEmComum }]`; o frontend converte `similaridade` para percentual e exibe somente o nome do instrutor e os critérios. O alerta (`features/cursos/semelhantes`) aparece no formulário, no status do curso e na revisão.

### Demonstrar o fallback com `USE_MOCK_API = true`

No console do navegador, `localStorage.setItem('bbdemy.mock.ia-indisponivel', '1')` e recarregue a Home do aluno: a chamada falha e aparece o aviso com os cursos em destaque. `localStorage.removeItem('bbdemy.mock.ia-indisponivel')` volta ao normal. Com o back real, o fallback aparece sozinho para aluno sem inscrições ou com a IA desligada (`bbdemy.ia.habilitada=false`).
