
# Frontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.24.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.


# Versão PT-BR:

## Frontend - Angular

# Requisitos

Node.js 18+

Angular CLI

# Instalação

```bash
cd frontend
npm install
```
#Execução

```bash
ng serve

A aplicação estará disponível em http://localhost:4200.
```
#Estrutura

```bash
src/app/service → serviços (ex: curso.service.ts)

src/app/components → componentes (ex: cursos.component.ts)
```
#Configuração

```bash
Arquivo src/environments/environment.ts:

export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080'
};
```
#Comandos úteis

```bash
ng build → gerar build de produção

# Configurar Frontend Angular

Entrar na pasta frontend:

```bash
cd frontend
npm install
ng serve
```

# Configurar src/environments/environment.ts:

```bash
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080'
};

Rodar em http://localhost:4200.
```
# Boas Práticas de Versionamento

Usar Conventional Commits (feat:, fix:, chore:).

Criar branches por feature (feature/nome).

PRs revisados antes de merge.

Nunca versionar credenciais ou .env.

Adicionar .gitignore para backend e frontend.

# Links Úteis

Quarkus Documentation
https://quarkus.io/guides/

MongoDB Documentation
https://www.mongodb.com/pt-br/docs/

Angular Documentation
https://angular.dev/

Node.js Documentation
https://nodejs.org/docs/latest/api/

Com este guia, o time pode preparar o ambiente de desenvolvimento em Windows, macOS ou Linux e iniciar o trabalho no repositório com segurança e boas práticas.


ng lint → verificar estilo de código
```
#Observações

--Proxy opcional para evitar CORS em dev (proxy.conf.json)

# Frontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.24.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
>>>>>>> 3a16a21 (initial commit)
