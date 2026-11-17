# BBdemy — FE-13 a FE-16

Implementação no Angular existente, mantendo tokens, cores, botões, cards, layout e autenticação do projeto. O Figma fornecido não pôde ser inspecionado nesta sessão por uma falha da ferramenta de navegador; a referência visual usada foi o código existente, que já cita o style guide BBdemmy.

## Executar

Requer Node compatível com Angular 21 (20.19+, 22.12+ ou 24+).

```sh
npm ci
npm start
```

Abra http://localhost:4200. Usuário demonstrativo já existente: aluno@bbdemy.com / bbdemy123.

1. Abra o catálogo e escolha um curso.
2. Clique em Iniciar curso. O player abre em `/aluno/cursos/:id/aulas`.
3. Alterne aulas, resumo e materiais; marque aulas como concluídas.
4. Abra Meus cursos ou Meu progresso. O histórico permite retomar a última aula acessada.

Rotas: `/aluno/meus-cursos`, `/aluno/acompanhamento` e `/aluno/cursos/:id/aulas`. Recomendações aparecem na home e no acompanhamento. A seleção de uma aula nos detalhes é preservada pelo parâmetro `?aula=ID`.

## Entregas

- FE-13: vídeo HTML5 e embeds de YouTube/Vimeo, módulos expansíveis, seleção de aulas, resumo, materiais, conclusão explícita e anterior/próxima. Há tratamento para vídeo indisponível. Não se marca aula como concluída apenas por abri-la.
- FE-14: percentual, concluídas, restantes, módulo e próxima aula. Em modo real, os valores são os retornados pela API, inclusive após salvar. Falhas não produzem um progresso fictício.
- FE-15: cards, filtros de andamento/concluídos, último acesso e retomada. A home usa a mesma fonte de progresso.
- FE-16: categoria, título, motivo e acesso ao curso. No mock, a prioridade considera categorias acessadas; no modo real, o motivo vem do servidor.

## Limite de integração

`USE_MOCK_API` continua `true`, como recebido. O backend fornecido NÃO implementa inscrição, progresso, histórico nem recomendações. Portanto, o aceite integrado com a API depende desses endpoints. Os mocks persistem por usuário no localStorage e têm identificação de demonstração nas telas. O histórico começa vazio e passa a refletir aulas realmente abertas neste navegador; os percentuais fixos antigos da home foram removidos.

Os vídeos e materiais do mock são demonstrativos. O vídeo é uma amostra local de oito segundos, gerada apenas para demonstrar o player sem dependência externa. Os materiais de exemplo estão em `public/materiais`. O conteúdo definitivo deve ser cadastrado pelo instrutor.

### Contratos propostos (a implementar/confirmar no backend)

Autenticação pelo interceptor já existente. O servidor deve obter o usuário do token, validar inscrição e acesso ao curso, e validar que a aula pertence ao curso.

- `GET /alunos/me/cursos`: array `{ id, titulo, categoria, progresso }`, incluindo cursos concluídos, ordenado por último acesso.
- `GET /alunos/me/cursos/:id/progresso`: objeto `ProgressoCurso`.
- `PUT /alunos/me/cursos/:id/progresso`: corpo `{ aulaId, concluida }`; resposta com o objeto atualizado. `concluida: false` registra acesso sem desfazer conclusões. Concluir deve ser idempotente.
- `GET /alunos/me/recomendacoes`: array `{ id, titulo, categoria, motivo }` somente com cursos disponíveis ao aluno.
- `POST /cursos/:id/inscricoes`: inscrição usada pela tela de detalhes existente.

Exemplo de progresso:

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

O detalhe existente `GET /cursos/:id` já fornece vídeo e resumos dentro de `aulas[].conteudos[]`. O frontend preserva esses resumos. Campos opcionais `aulas[].modulo` e `aulas[].resumo` são aceitos; sem módulo, as aulas ficam agrupadas em "Conteúdo do curso". A API enviada não expõe materiais no detalhe; para materiais reais, deverá fornecer `materiais: [{ id, nome, tipo, url, aulaId }]`, contrato já usado no frontend. `aulaId: null` indica material geral.

## Verificação

```sh
npm run build
npm test -- --watch=false --ts-config=tsconfig.aprendizado.spec.json --include='src/app/features/aprendizado/*.spec.ts' --include='src/app/features/cursos/curso-data.service.spec.ts'
```

A configuração dedicada permite rodar os testes desta entrega sem o erro TypeScript preexistente em `src/app/auth-guard.spec.ts`, que importa `authGuard` quando o arquivo exporta `AuthGuard`. Esse teste legado não foi alterado.

Foram adicionados testes para cálculo e deduplicação de conclusões, curso vazio/concluído, separação por usuário, retomada, provedores de mídia permitidos e contratos HTTP reais (percentual devolvido pela API, gravação e falhas sem fallback).

O build permite explicitamente os hosts locais `localhost` e `127.0.0.1`: a lista vazia original impedia abrir páginas no servidor Angular SSR local. Hosts de produção devem ser configurados conforme o ambiente de implantação.

Resultado nesta sessão: build de produção aprovado e 10 testes focados aprovados. Fluxo no Chromium validado em 1440 px e 390 px: login, início, conclusão, avanço, reload, retomada, materiais e histórico consistente, sem overflow horizontal e sem erros JavaScript. Capturas fornecidas junto à entrega.
