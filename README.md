[![Playwright Tests](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml)

# Entrega 2 — Testes Funcionais Automatizados

Este repositório contém o ExpenseFlow, um sistema de controle financeiro com versão web e API REST. Esta documentação reúne as instruções e os artefatos dos testes funcionais automatizados da entrega.

## Sistema sob teste

A aplicação web, a API e a documentação interativa são servidas pelo mesmo processo.

- Aplicação: <http://127.0.0.1:8080/>
- Documentação da API (Swagger): <http://127.0.0.1:8080/docs>
- Contrato da API (OpenAPI): <http://127.0.0.1:8080/openapi.yaml>

### Pré-requisitos do sistema

- JDK 17 ou 21 instalado e disponível no `PATH` ou configurado em `JAVA_HOME`.
- Acesso à internet na primeira execução, para baixar o Gradle e as dependências.

### Iniciar a aplicação

Na raiz do repositório, execute o comando correspondente ao seu sistema. Mantenha o processo ativo durante os testes, a menos que a suíte inicie o servidor automaticamente.

**Windows (PowerShell)**

```powershell
.\gradlew.bat -PwebOnly :backend:run
```

**Linux/macOS**

```bash
./gradlew -PwebOnly :backend:run
```

A URL base padrão é `http://127.0.0.1:8080`.

## Testes automatizados

Os testes de interface e de API estão implementados.

### Interface (UI)

- Ferramenta: **Playwright Test 1.65.2** (`@playwright/test`).
- Pré-requisitos adicionais: **Node.js e npm**.
- Instalação das dependências, na raiz do repositório: `npm ci`.
- Instalação dos navegadores: `npx playwright install` (Windows PowerShell: `npx.cmd playwright install`).
- Execução de toda a suíte: `npx playwright test` (Windows PowerShell: `npx.cmd playwright test`).
- Execução de um arquivo específico: `npx playwright test tests/ui/01-income.spec.js` (no PowerShell, use `npx.cmd`).

O Playwright inicia um servidor estático Node.js na porta 8080. A API é simulada em [`tests/ui/mock-api.js`](tests/ui/mock-api.js), com dados independentes para cada teste. A suíte roda em Chromium, Firefox e WebKit sem iniciar o backend ou usar SQLite. A configuração está em [`playwright.config.js`](playwright.config.js).

| Teste | Arquivo | Fluxo |
| :--- | :--- | :--- |
| UI-01 / CT01 | [`01-income.spec.js`](tests/ui/01-income.spec.js) | Cadastrar receita e conferir saldo. |
| UI-02 / CT02 | [`02-expense.spec.js`](tests/ui/02-expense.spec.js) | Cadastrar despesa e conferir listagem. |
| UI-03 / CT03 | [`03-delete.spec.js`](tests/ui/03-delete.spec.js) | Excluir despesa e restaurar saldo da conta. |
| UI-04 / CT04 | [`04-invalid-amount.spec.js`](tests/ui/04-invalid-amount.spec.js) | Bloquear valor vazio e zero em casos separados. |
| UI-05 / CT12a | [`05-category-filter.spec.js`](tests/ui/05-category-filter.spec.js) | Mostrar apenas categorias de receita para `INCOME`. |
| UI-06 / CT12b | [`06-missing-links.spec.js`](tests/ui/06-missing-links.spec.js) | Bloquear transação sem conta e categoria. |

O relatório HTML é gerado em `tests/reports/ui/index.html`; capturas de falhas ficam em `test-results/`. A suíte de UI verifica a interface com respostas simuladas; a persistência real pertence aos testes do backend.

### API

A suíte cobre sete operações mapeadas na matriz de rastreabilidade, verificando status HTTP, headers, contratos de corpo de resposta e cenários negativos.

- Ferramenta e versão: **Postman (Coleção v2.1.0) executada via Newman CLI v6.2.3**
- Pré-requisitos adicionais: **Node.js e npm** (o projeto compartilha os mesmos pré-requisitos da suíte UI)
- Instalação das dependências: `npm install` (instala localmente o `newman` e o `newman-reporter-htmlextra`)
- Comando de execução, a partir da raiz do repositório:

```text
npm run test:api
```

*(Opcional: o comando `npm run test:api:cli` executa os testes e exibe apenas os resultados no terminal).*

- Operações e identificadores dos testes: **CT05 a CT11** (API-01 a API-07), cobrindo as operações de POST e GET para `/transactions` e `/accounts`, além de DELETE para exclusão de conta e cenários de validação negativa (HTTP 400 e 409). A suíte engloba 17 requisições com 41 asserções.
- Relatório ou evidência gerada em: `tests/reports/api/` — **report.html** (HTML dinâmico contendo dados trafegados e os resultados das asserções).

### Resultados da execução

Após executar cada suíte conforme estas instruções, registre a data, o comando e o resumo dos resultados. Inclua nos diretórios indicados os relatórios ou capturas que mostrem o resultado de cada teste.

| Suíte | Data        | Resultado (aprovados/falhos/ignorados) | Evidência                       |
| :---- | :---------- | :------------------------------------- | :------------------------------ |
| UI    | 09/12/2026 | 21 aprovados / 0 falhos / 0 ignorados | `tests/reports/ui/index.html` |
| API   | 09/12/2026  | 17 aprovados / 0 falhos / 0 ignorados  | `tests/reports/api/report.html` |

## Organização dos arquivos

| Caminho                                                          | Conteúdo                                                                     |
| :--------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| `tests/ui/`                                                      | Código dos testes da interface.                                              |
| `tests/api/`                                                     | Código dos testes da API.                                                    |
| [`tests/docs/rastreabilidade.md`](tests/docs/rastreabilidade.md) | Relação entre testes automatizados, casos manuais da Entrega 1 e requisitos. |
| `tests/reports/ui/`                                              | Relatórios ou evidências dos testes de interface.                            |
| `tests/reports/api/`                                             | Relatórios ou evidências dos testes de API.                                  |

A tabela de rastreabilidade lista os 13 cenários e resultados esperados. Os arquivos das suítes estão em `tests/ui/` e `tests/api/`; confira os identificadores e a cobertura ao revisar futuras alterações.

## Itens extras

- Mocks/stubs — [API simulada usada nos testes de UI](tests/ui/mock-api.js)
- Pipeline de CI/CD
- Relatório de qualidade — [relatorio-qualidade.md](tests/docs/relatorio-qualidade.md)
- Evidência exigida: GitHub Actions ou similar executando as suítes a cada push ou PR, com badge de status no README
- Localização das evidências:
  - Arquivo de configuração de pipeline sobre testes de UI: [`.github\workflows\playwright.yml`](.github\workflows\playwright.yml)
  - Badge de status correspondente: [![Playwright Tests](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/Pedrov-b/desana_expense_flow/actions/workflows/playwright.yml)

## Entrega

- Repositório Git acessível ao professor, por link público ou convite.
- Suítes de UI e API executáveis seguindo as instruções deste arquivo, sem etapas manuais não documentadas.
- Tabela de rastreabilidade e evidências de execução incluídas no repositório.
- Mocks/stubs **(Extra)**
- Pipeline de CI/CD **(Extra)**
- Relatório de Qualidade **(Extra)**
