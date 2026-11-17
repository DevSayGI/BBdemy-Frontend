# Sala de aula (FE-13), progresso (FE-14), histórico (FE-15) e recomendações (FE-16)

| Arquivo | Task | O que faz |
|---|---|---|
| `player.component.*` | FE-13 | Sala de aula em `/aluno/cursos/:id/aulas`: vídeo (arquivo, YouTube ou Vimeo), módulos, resumo, materiais, anterior/próxima e "Marcar como concluída" |
| `progresso.component.ts` | FE-14 | Percentual, aulas concluídas e restantes, módulo atual e próxima aula |
| `acompanhamento.component.*` | FE-15 | `/aluno/meus-cursos` e `/aluno/acompanhamento`: cursos com progresso, filtros e "continuar de onde parei" |
| `recomendacoes.component.ts` | FE-16 | Cursos recomendados, com o motivo, na Home e no acompanhamento |
| `aprendizado.service.ts` | todas | Progresso, histórico e recomendações (mock ou API) |

## Como testar

1. Entre como `aluno@bbdemy.com` (senha na tela de login, modo demonstração).
2. No catálogo, abra um curso e clique em **Iniciar curso**.
3. Na sala de aula, troque de aula, veja resumo e materiais e marque aulas como concluídas.
4. Abra **Meus cursos** ou **Meu progresso** para ver o histórico e retomar o curso.

Com `USE_MOCK_API = true` o progresso fica salvo no `localStorage`, separado por usuário. O vídeo e os materiais de exemplo ficam em `public/videos` e `public/materiais`.

Abrir a aula só registra o acesso; a aula só conta como concluída quando o aluno clica em "Marcar como concluída".

## Back-end (TODO(BACK))

O back-end ainda não tem inscrição, progresso, histórico nem recomendações. Contratos esperados (o usuário vem do token):

- `GET /alunos/me/cursos`: lista `{ id, titulo, categoria, progresso }`, incluindo concluídos, do último acesso para o mais antigo.
- `GET /alunos/me/cursos/:id/progresso`: um `ProgressoCurso` (ver `aprendizado.models.ts`).
- `PUT /alunos/me/cursos/:id/progresso`: corpo `{ aulaId, concluida }`, devolve o `ProgressoCurso` atualizado. `concluida: false` só registra o acesso; concluir de novo não duplica.
- `GET /alunos/me/recomendacoes`: lista `{ id, titulo, categoria, motivo }`.
- `POST /cursos/:id/inscricoes`: inscrição (também usada pela página do curso). A sala de aula chama esse endpoint quando `GET /cursos/:id` não traz `iniciado: true`, então ele deve aceitar ser chamado de novo para quem já está inscrito.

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
